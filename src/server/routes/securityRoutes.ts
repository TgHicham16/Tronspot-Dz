/**
 * Server Security & Cryptographic Vault Routes (`src/server/routes/securityRoutes.ts`)
 *
 * Exposes safe, rate-limited endpoints for checking AES-256-GCM vault health
 * and running a live non-persistent encryption + AAD tamper-detection self-test
 * from the Admin Dashboard. Never exposes key material or stores test payloads.
 */
import express from 'express';
import {
  decryptSensitiveField,
  encryptSensitiveField,
  getCryptoVaultStatus,
  redactSensitiveForLogs,
} from '../cryptoVault';
import { createRateLimiter } from '../middleware/rateLimit';

export const securityRouter = express.Router();

const securityLimiter = createRateLimiter({
  windowMs: 60 * 1000,
  maxRequests: 25,
  errorMessageAr: 'تم تجاوز الحد المسموح به لطلبات فحص التشفير. يرجى المحاولة بعد دقيقة.',
});

securityRouter.use(express.json({ limit: '16kb' }));

securityRouter.get('/vault-status', securityLimiter, (_req, res) => {
  res.json(getCryptoVaultStatus());
});

securityRouter.post('/self-test', securityLimiter, (_req, res) => {
  try {
    const sample = '0550 12 34 56 — 28 المسيلة (اختبار تشفير Transport Dz)';
    const aad = 'transport-dz:admin-self-test:v1';
    const envelope = encryptSensitiveField(sample, aad);
    const decrypted = decryptSensitiveField(envelope, aad);

    let tamperBlocked = false;
    try {
      decryptSensitiveField(envelope, 'transport-dz:tampered-context');
    } catch {
      tamperBlocked = true;
    }

    res.json({
      ok: decrypted === sample && tamperBlocked,
      algorithm: envelope.alg,
      ciphertextPreview: `${envelope.ct.slice(0, 24)}…`,
      tamperBlocked,
      redactedLogPreview: redactSensitiveForLogs(sample),
      checkedAt: new Date().toISOString(),
    });
  } catch {
    res.status(500).json({ ok: false, error: 'تعذر إتمام اختبار التشفير حالياً.' });
  }
});
