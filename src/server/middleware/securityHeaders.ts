/**
 * HTTP Security Headers & Live Intrusion Shield Middleware (`securityHeaders.ts`)
 *
 * Applies iframe-safe hardening headers on every response and inspects incoming
 * API requests for path traversal, XSS, or injection probes, reporting real blocks
 * directly to Scanner TG.
 */
import type { NextFunction, Request, Response } from 'express';
import { detectIntrusionProbe, maskClientIp, recordScannerEvent } from '../scannerTg';

export function securityHeadersMiddleware(
  req: Request,
  res: Response,
  next: NextFunction
): void {
  // Iframe-safe hardening headers (never set X-Frame-Options: DENY inside preview iframe)
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(self)');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');

  // Inspect incoming URL & query on API routes for active attack probes
  if (req.path.startsWith('/api/')) {
    const rawTarget = decodeSafe(req.originalUrl || req.url || '');
    const probe = detectIntrusionProbe(rawTarget);
    if (probe.suspicious) {
      recordScannerEvent({
        severity: probe.severity || 'high',
        category: 'intrusion_probe',
        clientIpMasked: maskClientIp(req.ip),
        path: req.path.slice(0, 80),
        summaryAr: `صدّ Scanner TG طلباً مشبوهاً: ${probe.reasonAr}`,
      });
      res.status(400).json({
        error: 'تم رفض الطلب لأسباب أمنية (Scanner TG).',
      });
      return;
    }
  }

  next();
}

function decodeSafe(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
