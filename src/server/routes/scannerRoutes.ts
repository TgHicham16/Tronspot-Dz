/**
 * Express Router for Scanner TG Security Monitor (`/api/scanner-tg/*`)
 *
 * Exposes live security audit reports and on-demand scans for the Director's Admin Panel.
 */
import express from 'express';
import { createRateLimiter } from '../middleware/rateLimit';
import { getScannerTgReport, triggerManualScannerTgRun } from '../scannerTg';

export const scannerRouter = express.Router();

const scannerReadLimit = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 30,
  errorMessageAr: 'تم تجاوز حد طلبات قراءة تقرير Scanner TG مؤقتاً.',
});

const scannerRunLimit = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 8,
  errorMessageAr: 'يرجى الانتظار قليلاً قبل تشغيل فحص أمني يدوي جديد.',
});

scannerRouter.get('/report', scannerReadLimit, (_req, res) => {
  res.json(getScannerTgReport());
});

scannerRouter.post('/run', scannerRunLimit, (_req, res) => {
  const report = triggerManualScannerTgRun('فحص يدوي من لوحة الإدارة');
  res.json(report);
});
