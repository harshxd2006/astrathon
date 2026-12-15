export class SlidingWindowRateLimiter {
  constructor(options = {}) {
    this.windowMs = Number(options.windowMs || process.env.RATE_LIMIT_WINDOW_MS || 15 * 60 * 1000);
    this.maxRequests = Number(options.maxRequests || process.env.RATE_LIMIT_MAX || 5);
    this.hits = new Map();
  }

  getClientIp(req) {
    const forwarded = req.headers?.['x-forwarded-for'];
    if (typeof forwarded === 'string' && forwarded.trim()) {
      return forwarded.split(',')[0].trim();
    }
    return req.ip || req.socket?.remoteAddress || 'unknown';
  }

  check(req) {
    const ip = this.getClientIp(req);
    const now = Date.now();
    const cutoff = now - this.windowMs;
    const recent = (this.hits.get(ip) || []).filter((ts) => ts > cutoff);

    if (recent.length >= this.maxRequests) {
      const oldest = recent[0];
      const retryAfterSec = Math.max(1, Math.ceil((oldest + this.windowMs - now) / 1000));
      this.hits.set(ip, recent);
      return { allowed: false, retryAfterSec };
    }

    recent.push(now);
    this.hits.set(ip, recent);

    if (this.hits.size > 2000) {
      for (const [key, timestamps] of this.hits.entries()) {
        if (!timestamps.some((ts) => ts > cutoff)) {
          this.hits.delete(key);
        }
      }
    }

    return { allowed: true, retryAfterSec: 0 };
  }

  reset() {
    this.hits.clear();
  }
}
