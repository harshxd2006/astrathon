import pg from 'pg';

const { Pool } = pg;

const VALID_STATUSES = new Set(['new', 'read', 'replied', 'archived']);
const DUPLICATE_WINDOW_MINUTES = 10;

export function createDatabaseClient(env = process.env, customPool = null) {
  let pool = customPool;
  let schemaReady = false;

  const hasPg = Boolean(customPool || env.DATABASE_URL);
  const hasSupabaseRest = Boolean(env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY);

  function getPool() {
    if (pool) return pool;
    if (!env.DATABASE_URL) return null;

    const useSsl =
      env.DATABASE_SSL === 'true' ||
      env.DATABASE_URL.includes('supabase.co') ||
      env.DATABASE_URL.includes('sslmode=require');

    pool = new Pool({
      connectionString: env.DATABASE_URL,
      max: 5,
      idleTimeoutMillis: 15000,
      connectionTimeoutMillis: 6000,
      ssl: useSsl ? { rejectUnauthorized: false } : false
    });
    return pool;
  }

  function isConfigured() {
    return hasPg || hasSupabaseRest;
  }

  async function ensureSchema() {
    if (schemaReady) return;
    const db = getPool();
    if (!db) return;

    await db.query(`
      CREATE EXTENSION IF NOT EXISTS pgcrypto;
      CREATE TABLE IF NOT EXISTS public.contact_submissions (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        full_name TEXT NOT NULL CHECK (char_length(full_name) BETWEEN 2 AND 120),
        email TEXT NOT NULL CHECK (char_length(email) BETWEEN 5 AND 254),
        subject TEXT NOT NULL CHECK (char_length(subject) BETWEEN 3 AND 160),
        message TEXT NOT NULL CHECK (char_length(message) BETWEEN 10 AND 3000),
        phone TEXT CHECK (phone IS NULL OR char_length(phone) <= 30),
        inquiry_type TEXT NOT NULL DEFAULT 'contact' CHECK (inquiry_type IN ('contact', 'registration')),
        submission_hash TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'read', 'replied', 'archived')),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      CREATE INDEX IF NOT EXISTS idx_contact_submissions_created_at ON public.contact_submissions (created_at DESC);
      CREATE INDEX IF NOT EXISTS idx_contact_submissions_hash_recent ON public.contact_submissions (submission_hash, created_at DESC);
    `);
    schemaReady = true;
  }

  async function supabaseRequest(path, options = {}) {
    const baseUrl = env.SUPABASE_URL.replace(/\/+$/, '');
    const key = env.SUPABASE_SERVICE_ROLE_KEY;
    const response = await fetch(`${baseUrl}/rest/v1/${path}`, {
      ...options,
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/json',
        ...(options.headers || {})
      }
    });

    if (!response.ok) {
      const err = new Error('Database storage error');
      err.statusCode = response.status;
      throw err;
    }

    if (response.status === 204) return null;
    const text = await response.text();
    return text ? JSON.parse(text) : null;
  }

  async function findRecentDuplicate(submissionHash) {
    const db = getPool();
    if (db) {
      await ensureSchema();
      const result = await db.query(
        `SELECT id, created_at
         FROM public.contact_submissions
         WHERE submission_hash = $1
           AND created_at >= NOW() - ($2 * INTERVAL '1 minute')
         ORDER BY created_at DESC
         LIMIT 1`,
        [submissionHash, DUPLICATE_WINDOW_MINUTES]
      );
      return result.rows[0] || null;
    }

    if (hasSupabaseRest) {
      const sinceIso = new Date(Date.now() - DUPLICATE_WINDOW_MINUTES * 60 * 1000).toISOString();
      const rows = await supabaseRequest(
        `contact_submissions?select=id,created_at&submission_hash=eq.${encodeURIComponent(submissionHash)}&created_at=gte.${encodeURIComponent(sinceIso)}&limit=1`
      );
      return Array.isArray(rows) && rows[0] ? rows[0] : null;
    }

    throw new Error('DATABASE_UNCONFIGURED');
  }

  async function insertSubmission(payload) {
    const db = getPool();
    if (db) {
      await ensureSchema();
      const result = await db.query(
        `INSERT INTO public.contact_submissions
          (full_name, email, subject, message, phone, inquiry_type, submission_hash)
         VALUES ($1, $2, $3, $4, $5, $6, $7)
         RETURNING id, status, created_at`,
        [
          payload.fullName,
          payload.email,
          payload.subject,
          payload.message,
          payload.phone,
          payload.inquiryType,
          payload.submissionHash
        ]
      );
      return result.rows[0];
    }

    if (hasSupabaseRest) {
      const rows = await supabaseRequest('contact_submissions', {
        method: 'POST',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({
          full_name: payload.fullName,
          email: payload.email,
          subject: payload.subject,
          message: payload.message,
          phone: payload.phone,
          inquiry_type: payload.inquiryType,
          submission_hash: payload.submissionHash
        })
      });
      return Array.isArray(rows) ? rows[0] : rows;
    }

    throw new Error('DATABASE_UNCONFIGURED');
  }

  async function listSubmissions({ status = '', limit = 50, offset = 0 } = {}) {
    const safeLimit = Math.max(1, Math.min(200, Number(limit) || 50));
    const safeOffset = Math.max(0, Number(offset) || 0);
    const filterStatus = VALID_STATUSES.has(status) ? status : '';

    const db = getPool();
    if (db) {
      await ensureSchema();
      if (filterStatus) {
        const res = await db.query(
          `SELECT id, full_name, email, subject, message, phone, inquiry_type, status, created_at, updated_at
           FROM public.contact_submissions
           WHERE status = $1
           ORDER BY created_at DESC
           LIMIT $2 OFFSET $3`,
          [filterStatus, safeLimit, safeOffset]
        );
        return res.rows;
      }
      const res = await db.query(
        `SELECT id, full_name, email, subject, message, phone, inquiry_type, status, created_at, updated_at
         FROM public.contact_submissions
         ORDER BY created_at DESC
         LIMIT $1 OFFSET $2`,
        [safeLimit, safeOffset]
      );
      return res.rows;
    }

    if (hasSupabaseRest) {
      const statusClause = filterStatus ? `&status=eq.${encodeURIComponent(filterStatus)}` : '';
      return await supabaseRequest(
        `contact_submissions?select=id,full_name,email,subject,message,phone,inquiry_type,status,created_at,updated_at&order=created_at.desc&limit=${safeLimit}&offset=${safeOffset}${statusClause}`
      );
    }

    throw new Error('DATABASE_UNCONFIGURED');
  }

  async function updateSubmissionStatus(id, status) {
    if (!VALID_STATUSES.has(status)) {
      const err = new Error('INVALID_STATUS');
      err.code = 'INVALID_STATUS';
      throw err;
    }

    const db = getPool();
    if (db) {
      await ensureSchema();
      const res = await db.query(
        `UPDATE public.contact_submissions
         SET status = $1
         WHERE id = $2
         RETURNING id, status, updated_at`,
        [status, id]
      );
      return res.rows[0] || null;
    }

    if (hasSupabaseRest) {
      const rows = await supabaseRequest(`contact_submissions?id=eq.${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers: { Prefer: 'return=representation' },
        body: JSON.stringify({ status })
      });
      return Array.isArray(rows) && rows[0] ? rows[0] : null;
    }

    throw new Error('DATABASE_UNCONFIGURED');
  }

  async function healthCheck() {
    if (!isConfigured()) return { configured: false, ok: false };
    try {
      const db = getPool();
      if (db) {
        await db.query('SELECT 1');
        return { configured: true, ok: true, driver: 'postgres' };
      }
      await supabaseRequest('contact_submissions?select=id&limit=1');
      return { configured: true, ok: true, driver: 'supabase-rest' };
    } catch {
      return { configured: true, ok: false };
    }
  }

  async function close() {
    if (pool && typeof pool.end === 'function') {
      await pool.end();
    }
  }

  return {
    isConfigured,
    ensureSchema,
    findRecentDuplicate,
    insertSubmission,
    listSubmissions,
    updateSubmissionStatus,
    healthCheck,
    close
  };
}
