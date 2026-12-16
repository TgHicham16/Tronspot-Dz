/**
 * Express Router for Automatic Algerian Document Verification (`/api/kyc/*`)
 *
 * Security & Law 18-07 Privacy Guarantees:
 * - Strictly rate-limited per IP
 * - Validates MIME type, base64 size limits, and role requirements before calling Gemini
 * - Processes uploaded CNI / Carte Grise photos strictly in memory (zero disk/DB retention)
 * - Returns signed receipt + masked document reference only
 */
import express from 'express';
import { KycUploadInput, validateKycUploadPayload } from '../../utils/kyc';
import { verifyAlgerianDocuments } from '../kycVerifier';
import { createRateLimiter } from '../middleware/rateLimit';

export const kycRouter = express.Router();

const kycRateLimit = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  maxRequests: 15,
  errorMessageAr:
    'تم تجاوز عدد محاولات التحقق المسموح بها مؤقتاً. يرجى الانتظار بضع دقائق والمحاولة مجدداً.',
});

kycRouter.post(
  '/verify',
  kycRateLimit,
  express.json({ limit: '15mb' }),
  async (req, res): Promise<void> => {
    const body = req.body as Partial<KycUploadInput> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'بيانات طلب التحقق غير صالحة.' });
      return;
    }

    const payload: KycUploadInput = {
      role:
        body.role === 'shipper' || body.role === 'carrier' || body.role === 'both'
          ? body.role
          : 'both',
      displayName: typeof body.displayName === 'string' ? body.displayName : '',
      wilayaCode: typeof body.wilayaCode === 'string' ? body.wilayaCode : '',
      truckPlatePrefix: typeof body.truckPlatePrefix === 'string' ? body.truckPlatePrefix : '',
      cniImage:
        body.cniImage &&
        typeof body.cniImage.mimeType === 'string' &&
        typeof body.cniImage.base64Data === 'string'
          ? { mimeType: body.cniImage.mimeType, base64Data: body.cniImage.base64Data }
          : null,
      carteGriseImage:
        body.carteGriseImage &&
        typeof body.carteGriseImage.mimeType === 'string' &&
        typeof body.carteGriseImage.base64Data === 'string'
          ? {
              mimeType: body.carteGriseImage.mimeType,
              base64Data: body.carteGriseImage.base64Data,
            }
          : null,
    };

    const validation = validateKycUploadPayload(payload);
    if (!validation.valid) {
      res.status(400).json({ error: validation.error });
      return;
    }

    try {
      const result = await verifyAlgerianDocuments(payload);
      res.status(200).json(result);
    } catch (err) {
      const code = err instanceof Error ? err.message : 'UNKNOWN';
      if (code === 'KYC_SERVICE_UNCONFIGURED') {
        res.status(503).json({
          error:
            'خدمة التحقق التلقائي غير مهيأة حالياً على الخادم. يمكنك إرسال طلبك للمراجعة السريعة من فريق التوثيق.',
        });
        return;
      }
      res.status(502).json({
        error:
          'تعذر إتمام الفحص التلقائي للوثائق في هذه اللحظة. يرجى المحاولة مجدداً بصورة واضحة أو إرسالها لفريق التوثيق.',
      });
    }
  }
);
