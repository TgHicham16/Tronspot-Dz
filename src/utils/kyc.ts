import { UserRole } from '../types/marketplace';

export const KYC_ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
] as const;

export const KYC_MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB per document image
export const KYC_AUTO_APPROVE_THRESHOLD = 75;
export const KYC_REVIEW_THRESHOLD = 55;

export interface KycImageInput {
  mimeType: string;
  base64Data: string;
}

export interface KycUploadInput {
  role: UserRole;
  displayName: string;
  wilayaCode: string;
  truckPlatePrefix?: string;
  cniImage?: KycImageInput | null;
  carteGriseImage?: KycImageInput | null;
}

export interface KycAiDocumentAssessment {
  isAuthenticDocument: boolean;
  isReadable: boolean;
  confidence: number;
  holderNameDetected?: string;
  documentNumberDetected?: string;
  wilayaCodeDetected?: string;
  vehicleCategoryDetected?: string;
  reasonAr: string;
}

export interface KycAiRawResult {
  cni: KycAiDocumentAssessment;
  carteGrise?: KycAiDocumentAssessment | null;
  nameConsistencyOk: boolean;
  summaryAr: string;
}

export interface KycDecisionResult {
  status: 'verified' | 'needs_review' | 'rejected';
  score: number;
  verificationMethod: 'auto_cni' | 'auto_cni_cg' | 'none';
  cniCheck: {
    valid: boolean;
    reasonAr: string;
    maskedRef?: string;
  };
  carteGriseCheck: {
    valid: boolean;
    reasonAr: string;
    maskedRef?: string;
    detectedWilaya?: string;
  } | null;
  maskedReference: string;
  summaryAr: string;
}

export function doesRoleRequireCarteGrise(role: UserRole): boolean {
  return role === 'carrier' || role === 'both';
}

export function estimateBase64Bytes(base64Data: string): number {
  const clean = base64Data.replace(/^data:[^;]+;base64,/, '').replace(/\s/g, '');
  if (!clean) return 0;
  const padding = clean.endsWith('==') ? 2 : clean.endsWith('=') ? 1 : 0;
  return Math.max(0, Math.floor((clean.length * 3) / 4) - padding);
}

export function stripDataUrlPrefix(input: string): string {
  return input.replace(/^data:[^;]+;base64,/, '').replace(/\s/g, '');
}

export function maskDocumentNumber(raw: string | undefined, prefix: string): string {
  if (!raw) return `${prefix}-****`;
  const cleaned = raw.replace(/[^a-zA-Z0-9-]/g, '').toUpperCase();
  if (cleaned.length <= 4) return `${prefix}-****`;
  const tail = cleaned.slice(-4);
  return `${prefix}-****${tail}`;
}

export function validateKycUploadPayload(
  input: KycUploadInput
): { valid: boolean; error?: string } {
  const name = (input.displayName || '').trim();
  if (name.length < 2 || name.length > 60) {
    return { valid: false, error: 'يرجى إدخال الاسم الكامل المطابق للوثائق (2 إلى 60 حرفاً).' };
  }
  if (!/^[0-5][0-9]$/.test(input.wilayaCode || '')) {
    return { valid: false, error: 'يرجى اختيار ولاية إقامة صحيحة.' };
  }

  if (!input.cniImage || !input.cniImage.base64Data) {
    return { valid: false, error: 'صورة بطاقة التعريف الوطنية (CNI) مطلوبة للتوثيق التلقائي.' };
  }
  const cniMime = (input.cniImage.mimeType || '').toLowerCase();
  if (!(KYC_ALLOWED_MIME_TYPES as readonly string[]).includes(cniMime)) {
    return { valid: false, error: 'صيغة صورة بطاقة التعريف غير مدعومة (يرجى استخدام JPG أو PNG أو WebP).' };
  }
  const cniBytes = estimateBase64Bytes(input.cniImage.base64Data);
  if (cniBytes < 200 || cniBytes > KYC_MAX_IMAGE_BYTES) {
    return { valid: false, error: 'حجم صورة بطاقة التعريف غير صالح (الحد الأقصى 5 ميغابايت).' };
  }

  const requiresCg = doesRoleRequireCarteGrise(input.role);
  if (requiresCg) {
    if (!input.carteGriseImage || !input.carteGriseImage.base64Data) {
      return {
        valid: false,
        error: 'لأصحاب الشاحنات والناقلين، صورة البطاقة الرمادية (الكارت غريز) إجبارية مع بطاقة التعريف.',
      };
    }
    const cgMime = (input.carteGriseImage.mimeType || '').toLowerCase();
    if (!(KYC_ALLOWED_MIME_TYPES as readonly string[]).includes(cgMime)) {
      return {
        valid: false,
        error: 'صيغة صورة البطاقة الرمادية غير مدعومة (يرجى استخدام JPG أو PNG أو WebP).',
      };
    }
    const cgBytes = estimateBase64Bytes(input.carteGriseImage.base64Data);
    if (cgBytes < 200 || cgBytes > KYC_MAX_IMAGE_BYTES) {
      return { valid: false, error: 'حجم صورة البطاقة الرمادية غير صالح (الحد الأقصى 5 ميغابايت).' };
    }
  }

  return { valid: true };
}

export function evaluateKycDecision(
  aiResult: KycAiRawResult,
  requiresCarteGrise: boolean
): KycDecisionResult {
  const cniConf = Math.max(0, Math.min(100, Math.round(aiResult.cni.confidence || 0)));
  const cniValid =
    Boolean(aiResult.cni.isAuthenticDocument) &&
    Boolean(aiResult.cni.isReadable) &&
    cniConf >= KYC_AUTO_APPROVE_THRESHOLD;

  const cniMasked = maskDocumentNumber(aiResult.cni.documentNumberDetected, 'CNI');

  let cgValid = true;
  let cgConf = 100;
  let carteGriseCheck: KycDecisionResult['carteGriseCheck'] = null;
  let cgMasked = '';

  if (requiresCarteGrise) {
    const cg = aiResult.carteGrise;
    if (!cg) {
      cgValid = false;
      cgConf = 0;
      carteGriseCheck = {
        valid: false,
        reasonAr: 'لم يتم فحص البطاقة الرمادية (الكارت غريز).',
      };
    } else {
      cgConf = Math.max(0, Math.min(100, Math.round(cg.confidence || 0)));
      cgValid =
        Boolean(cg.isAuthenticDocument) &&
        Boolean(cg.isReadable) &&
        cgConf >= KYC_AUTO_APPROVE_THRESHOLD;
      const wPrefix = cg.wilayaCodeDetected && /^[0-5][0-9]$/.test(cg.wilayaCodeDetected)
        ? `CG-${cg.wilayaCodeDetected}`
        : 'CG';
      cgMasked = maskDocumentNumber(cg.documentNumberDetected, wPrefix);
      carteGriseCheck = {
        valid: cgValid,
        reasonAr: cg.reasonAr || (cgValid ? 'بطاقة رمادية جزائرية صالحة وواضحة.' : 'البطاقة الرمادية غير واضحة أو غير مطابقة.'),
        maskedRef: cgMasked,
        detectedWilaya: cg.wilayaCodeDetected,
      };
    }
  }

  const combinedScore = requiresCarteGrise
    ? Math.round((cniConf + cgConf) / 2)
    : cniConf;

  const maskedReference = requiresCarteGrise && cgMasked ? `${cniMasked} · ${cgMasked}` : cniMasked;

  if (cniValid && cgValid && aiResult.nameConsistencyOk && combinedScore >= KYC_AUTO_APPROVE_THRESHOLD) {
    return {
      status: 'verified',
      score: combinedScore,
      verificationMethod: requiresCarteGrise ? 'auto_cni_cg' : 'auto_cni',
      cniCheck: {
        valid: true,
        reasonAr: aiResult.cni.reasonAr || 'تم التحقق من بطاقة التعريف الوطنية بنجاح.',
        maskedRef: cniMasked,
      },
      carteGriseCheck,
      maskedReference,
      summaryAr:
        aiResult.summaryAr ||
        (requiresCarteGrise
          ? 'تم التحقق التلقائي بنجاح من بطاقة التعريف الوطنية والبطاقة الرمادية وتفعيل شارة الحساب الموثّق.'
          : 'تم التحقق التلقائي بنجاح من بطاقة التعريف الوطنية وتفعيل شارة الحساب الموثّق.'),
    };
  }

  const isBorderline =
    combinedScore >= KYC_REVIEW_THRESHOLD &&
    Boolean(aiResult.cni.isAuthenticDocument) &&
    (!requiresCarteGrise || Boolean(aiResult.carteGrise?.isAuthenticDocument));

  if (isBorderline) {
    return {
      status: 'needs_review',
      score: combinedScore,
      verificationMethod: 'none',
      cniCheck: {
        valid: cniValid,
        reasonAr: aiResult.cni.reasonAr || 'بطاقة التعريف تحتاج مراجعة إضافية للوضوح.',
        maskedRef: cniMasked,
      },
      carteGriseCheck,
      maskedReference,
      summaryAr:
        aiResult.summaryAr ||
        'الوثائق تبدو صحيحة لكن جودة الصورة أو تطابق البيانات يحتاج تأكيداً إضافياً. يمكنك إعادة التصوير بوضوح أو إرسالها لفريق التوثيق.',
    };
  }

  return {
    status: 'rejected',
    score: combinedScore,
    verificationMethod: 'none',
    cniCheck: {
      valid: cniValid,
      reasonAr: aiResult.cni.reasonAr || 'الصورة المرفوعة لا تطابق بطاقة تعريف وطنية واضحة.',
      maskedRef: cniMasked,
    },
    carteGriseCheck,
    maskedReference,
    summaryAr:
      aiResult.summaryAr ||
      'لم نتمكن من تأكيد صحة الوثائق تلقائياً. يرجى تصوير بطاقة التعريف الوطنية (والبطاقة الرمادية للسائقين) في إضاءة جيدة بدون قص أو تشويش.',
  };
}
