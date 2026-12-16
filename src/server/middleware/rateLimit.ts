/**
 * Reusable In-Memory Sliding-Window Rate Limiter Middleware for Express Routes.
 */
import type { Request, Response, NextFunction } from 'express';

export interface RateLimitOptions {
  windowMs: number;
  maxRequests: number;
  errorMessageAr: string;
}

export function createRateLimiter({ windowMs, maxRequests, errorMessageAr }: RateLimitOptions) {
  const buckets = new Map<string, number[]>();

  return function rateLimitMiddleware(req: Request, res: Response, next: NextFunction): void {
    const clientKey = req.ip || 'unknown';
    const now = Date.now();
    const recent = (buckets.get(clientKey) || []).filter((ts) => now - ts < windowMs);

    if (recent.length >= maxRequests) {
      buckets.set(clientKey, recent);
      res.status(429).json({ error: errorMessageAr });
      return;
    }

    recent.push(now);
    buckets.set(clientKey, recent);
    next();
  };
}
