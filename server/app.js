import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import { validateContactPayload } from './validation.js';
import { SlidingWindowRateLimiter } from './rate-limit.js';
import { createDatabaseClient } from './db.js';
import { notifyOrganizers } from './notifier.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function timingSafeTokenMatch(provided, expected) {
  if (!provided || !expected) return false;
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(expected, 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function createApp(options = {}) {
  const env = options.env || process.env;
  const db = options.db || createDatabaseClient(env, options.pool || null);
  const limiter =
    options.limiter ||
    new SlidingWindowRateLimiter({
      windowMs: env.RATE_LIMIT_WINDOW_MS,
      maxRequests: env.RATE_LIMIT_MAX
    });

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  // Security headers
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  // Restricted CORS when CORS_ORIGIN is specified
  const allowedOrigins = (env.CORS_ORIGIN || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (!allowedOrigins.length) return callback(null, false);
        return callback(null, allowedOrigins.includes(origin));
      },
      methods: ['GET', 'POST', 'PATCH']
    })
  );

  // Preserve pre-parsed bodies in serverless runtimes (e.g. Vercel @vercel/node)
  app.use((req, res, next) => {
    if (req.body !== undefined && req.readableEnded) {
      req._body = true;
    }
    return next();
  });

  app.use(express.json({ limit: '16kb' }));

  app.get('/api/health', async (req, res) => {
    const dbStatus = await db.healthCheck();
    res.status(dbStatus.ok ? 200 : 503).json({
      ok: dbStatus.ok,
      databaseConfigured: dbStatus.configured
    });
  });

  app.post('/api/contact', async (req, res) => {
    const limitResult = limiter.check(req);
    if (!limitResult.allowed) {
      res.setHeader('Retry-After', String(limitResult.retryAfterSec));
      return res.status(429).json({
        ok: false,
        error: 'Too many requests. Please wait a few minutes before trying again.'
      });
    }

    const validation = validateContactPayload(req.body);
    if (!validation.ok) {
      return res.status(validation.status).json({
        ok: false,
        error: validation.error,
        fields: validation.fields
      });
    }

    if (!db.isConfigured()) {
      return res.status(503).json({
        ok: false,
        error: 'Submission storage is not configured on this server yet.'
      });
    }

    try {
      const duplicate = await db.findRecentDuplicate(validation.data.submissionHash);
      if (duplicate) {
        return res.status(409).json({
          ok: false,
          error: 'This exact message was already received recently. Please avoid duplicate submissions.'
        });
      }

      const saved = await db.insertSubmission(validation.data);

      // Fire optional organizer email notification without blocking database response
      notifyOrganizers(
        {
          id: saved.id,
          full_name: validation.data.fullName,
          email: validation.data.email,
          subject: validation.data.subject,
          message: validation.data.message,
          phone: validation.data.phone,
          inquiry_type: validation.data.inquiryType
        },
        env
      ).catch(() => {});

      return res.status(201).json({
        ok: true,
        id: saved.id,
        status: saved.status,
        createdAt: saved.created_at,
        message: 'Message received. Our Astrathon team will get back to you.'
      });
    } catch {
      return res.status(500).json({
        ok: false,
        error: 'Unable to store your submission right now. Please try again shortly.'
      });
    }
  });

  function requireOrganizerAuth(req, res, next) {
    const expectedToken = env.ORGANIZER_API_TOKEN || '';
    if (!expectedToken) {
      return res.status(503).json({ ok: false, error: 'Organizer access token is not configured.' });
    }
    const authHeader = req.headers.authorization || '';
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    const providedToken = match ? match[1].trim() : '';

    if (!timingSafeTokenMatch(providedToken, expectedToken)) {
      return res.status(401).json({ ok: false, error: 'Unauthorized.' });
    }
    return next();
  }

  app.get('/api/admin/submissions', requireOrganizerAuth, async (req, res) => {
    if (!db.isConfigured()) {
      return res.status(503).json({ ok: false, error: 'Database not configured.' });
    }
    try {
      const rows = await db.listSubmissions({
        status: typeof req.query.status === 'string' ? req.query.status : '',
        limit: req.query.limit,
        offset: req.query.offset
      });
      return res.status(200).json({ ok: true, count: rows.length, submissions: rows });
    } catch {
      return res.status(500).json({ ok: false, error: 'Failed to retrieve submissions.' });
    }
  });

  app.patch('/api/admin/submissions/:id', requireOrganizerAuth, async (req, res) => {
    if (!db.isConfigured()) {
      return res.status(503).json({ ok: false, error: 'Database not configured.' });
    }
    const { id } = req.params;
    if (!UUID_REGEX.test(id)) {
      return res.status(400).json({ ok: false, error: 'Invalid submission identifier.' });
    }
    const status = typeof req.body?.status === 'string' ? req.body.status.trim() : '';
    try {
      const updated = await db.updateSubmissionStatus(id, status);
      if (!updated) {
        return res.status(404).json({ ok: false, error: 'Submission not found.' });
      }
      return res.status(200).json({ ok: true, submission: updated });
    } catch (err) {
      if (err && err.code === 'INVALID_STATUS') {
        return res.status(400).json({ ok: false, error: 'Invalid status value.' });
      }
      return res.status(500).json({ ok: false, error: 'Failed to update submission status.' });
    }
  });

  // Malformed JSON / oversized payload handler
  app.use((err, req, res, next) => {
    if (err && (err.type === 'entity.too.large' || err.status === 413)) {
      return res.status(413).json({ ok: false, error: 'Request payload is too large.' });
    }
    if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
      return res.status(400).json({ ok: false, error: 'Malformed JSON payload.' });
    }
    return next(err);
  });

  if (fs.existsSync(DIST_DIR)) {
    app.use(express.static(DIST_DIR, { maxAge: '1d' }));
    app.get('/{*splat}', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      return res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  }

  app.use('/api', (req, res) => {
    res.status(404).json({ ok: false, error: 'Endpoint not found.' });
  });

  return { app, db, limiter };
}
