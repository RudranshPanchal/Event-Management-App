import { HttpError } from '../utils/http.js';

export function rateLimit(max, windowMs) {
  const buckets = new Map();
  let nextSweep = Date.now() + windowMs;
  return (req, res, next) => {
    const now = Date.now();
    if (now >= nextSweep) {
      for (const [key, bucket] of buckets) if (now >= bucket.until) buckets.delete(key);
      nextSweep = now + windowMs;
    }
    let bucket = buckets.get(req.ip);
    if (!bucket || now >= bucket.until) {
      bucket = { until: now + windowMs, count: 0 };
      buckets.set(req.ip, bucket);
    }
    if (++bucket.count > max) {
      res.set('Retry-After', Math.ceil((bucket.until - now) / 1000));
      throw new HttpError(429, 'Too many requests. Try again shortly.');
    }
    next();
  };
}
