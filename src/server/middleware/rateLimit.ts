/**
 * Reusable Bounded In-Memory Sliding-Window Rate Limiter Middleware for Express Routes.
 * Evicts stale client entries and caps memory usage to prevent memory-exhaustion DoS,
 * while reporting rate-limit anomalies to Scanner TG.
 */
import type { Request, Response, NextFunction } from 'express';
import { maskClientIp, recordScannerEvent } from '../scannerTg';

const MAX_TRACKED_KEYS = 5000;

export interface RateLimitOptions {
  windowMs: number;
  maxRequests: number;
  errorMessageAr: string;
}

export function createRateLimiter({ windowMs, maxRequests, errorMessageAr }: RateLimitOptions) {
  const buckets = new Map<string, number[]>();

  function pruneStale(now: number) {
    if (buckets.size < MAX_TRACKED_KEYS) return;
    for (const [key, timestamps] of buckets.entries()) {
      const fresh = timestamps.filter((ts) => now - ts < windowMs);
      if (fresh.length === 0) {
        buckets.delete(key);
      } else {
        buckets.set(key, fresh);
      }
    }
    if (buckets.size >= MAX_TRACKED_KEYS) {
      const oldestKey = buckets.keys().next().value;
      if (oldestKey) buckets.delete(oldestKey);
    }
  }

  return function rateLimitMiddleware(req: Request, res: Response, next: NextFunction): void {
    const clientKey = req.ip || 'unknown';
    const now = Date.now();
    pruneStale(now);

    const recent = (buckets.get(clientKey) || []).filter((ts) => now - ts < windowMs);

    if (recent.length >= maxRequests) {
      buckets.set(clientKey, recent);
      recordScannerEvent({
        severity: 'medium',
        category: 'rate_limit',
        clientIpMasked: maskClientIp(clientKey),
        path: req.path.slice(0, 80),
        summaryAr: `تم تقييد طلبات متكررة بكثافة على ${req.path} لحماية الخادم.`,
      });
      res.status(429).json({ error: errorMessageAr });
      return;
    }

    recent.push(now);
    buckets.set(clientKey, recent);
    next();
  };
}
