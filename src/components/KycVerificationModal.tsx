import React, { useState } from 'react';
import {
  AlertTriangle,
  BadgeCheck,
  CheckCircle2,
  CreditCard,
  FileCheck2,
  Loader2,
  Lock,
  ShieldCheck,
  Truck,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import { ALGERIA_WILAYAS } from '../data/wilayas';
import {
  KycVerificationResponse,
  UserPublicProfile,
  UserRole,
} from '../types/marketplace';
import {
  doesRoleRequireCarteGrise,
  KYC_ALLOWED_MIME_TYPES,
  KYC_MAX_IMAGE_BYTES,
} from '../utils/kyc';

interface KycVerificationModalProps {
  profile: UserPublicProfile;
  autoKycEnabled: boolean;
  onClose: () => void;
  onCompleteAutoKyc: (payload: {
    displayName: string;
    role: UserRole;
    currentWilayaCode: string;
    truckPlatePrefix: string;
    result: KycVerificationResponse;
  }) => Promise<{ ok: boolean; error?: string }>;
  onEscalateManualReview: (payload: {
    displayName: string;
    role: UserRole;
    currentWilayaCode: string;
    truckPlatePrefix: string;
    maskedReference: string;
  }) => Promise<{ ok: boolean; error?: string }>;
}

interface SelectedDocFile {
  name: string;
  mimeType: string;
  base64Data: string;
  previewUrl: string;
  sizeKb: number;
}

function readImageAsBase64(file: File): Promise<SelectedDocFile> {
  return new Promise((resolve, reject) => {
    if (!(KYC_ALLOWED_MIME_TYPES as readonly string[]).includes(file.type.toLowerCase())) {
      reject(new Error('يرجى اختيار صورة بصيغة JPG أو PNG أو WebP.'));
      return;
    }
    if (file.size > KYC_MAX_IMAGE_BYTES) {
      reject(new Error('حجم الصورة يتجاوز 5 ميغابايت. يرجى اختيار صورة أصغر.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const base64Data = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      resolve({
        name: file.name,
        mimeType: file.type.toLowerCase(),
        base64Data,
        previewUrl: dataUrl,
        sizeKb: Math.max(1, Math.round(file.size / 1024)),
      });
    };
    reader.onerror = () => reject(new Error('تعذر قراءة الصورة المختارة.'));
    reader.readAsDataURL(file);
  });
}

export function KycVerificationModal({
  profile,
  autoKycEnabled,
  onClose,
  onCompleteAutoKyc,
  onEscalateManualReview,
}: KycVerificationModalProps) {
  const [role, setRole] = useState<UserRole>(profile.role);
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [wilayaCode, setWilayaCode] = useState(profile.currentWilayaCode);
  const [truckPlatePrefix, setTruckPlatePrefix] = useState(profile.truckPlatePrefix || profile.currentWilayaCode);

  const [cniFile, setCniFile] = useState<SelectedDocFile | null>(null);
  const [carteGriseFile, setCarteGriseFile] = useState<SelectedDocFile | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<KycVerificationResponse | null>(null);

  const requiresCarteGrise = doesRoleRequireCarteGrise(role);

  async function handleFileSelect(
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'cni' | 'carteGrise'
  ) {
    setFileError(null);
    setResult(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = await readImageAsBase64(file);
      if (target === 'cni') setCniFile(parsed);
      else setCarteGriseFile(parsed);
    } catch (err) {
      setFileError(err instanceof Error ? err.message : 'تعذر تحميل الصورة.');
    }
  }

  async function handleRunAutoVerify(e: React.FormEvent) {
    e.preventDefault();
    setFileError(null);
    setResult(null);

    if (!cniFile) {
      setFileError('يرجى رفع صورة بطاقة التعريف الوطنية (CNI) أولاً.');
      return;
    }
    if (requiresCarteGrise && !carteGriseFile) {
      setFileError('لأصحاب الشاحنات، يجب رفع صورة البطاقة الرمادية (الكارت غريز) مع بطاقة التعريف.');
      return;
    }

    if (!autoKycEnabled) {
      setSubmitting(true);
      try {
        await onEscalateManualReview({
          displayName,
          role,
          currentWilayaCode: wilayaCode,
          truckPlatePrefix,
          maskedReference: requiresCarteGrise ? 'CNI+CG-PENDING' : 'CNI-PENDING',
        });
        onClose();
      } finally {
        setSubmitting(false);
      }
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/kyc/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role,
          displayName: displayName.trim(),
          wilayaCode,
          truckPlatePrefix: truckPlatePrefix.trim(),
          cniImage: {
            mimeType: cniFile.mimeType,
            base64Data: cniFile.base64Data,
          },
          carteGriseImage:
            requiresCarteGrise && carteGriseFile
              ? {
                  mimeType: carteGriseFile.mimeType,
                  base64Data: carteGriseFile.base64Data,
                }
              : null,
        }),
      });

      const data = (await response.json()) as KycVerificationResponse & { error?: string };
      if (!response.ok) {
        setFileError(data.error || 'تعذر إكمال التحقق التلقائي حالياً.');
        return;
      }

      setResult(data);

      if (data.status === 'verified') {
        await onCompleteAutoKyc({
          displayName: displayName.trim(),
          role,
          currentWilayaCode: wilayaCode,
          truckPlatePrefix: data.carteGriseCheck?.detectedWilaya || truckPlatePrefix.trim(),
          result: data,
        });
      }
    } catch {
      setFileError('تعذر الاتصال بخدمة التحقق التلقائي. تأكد من الاتصال وحاول مجدداً.');
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSendManualFallback() {
    setSubmitting(true);
    try {
      await onEscalateManualReview({
        displayName: displayName.trim(),
        role,
        currentWilayaCode: wilayaCode,
        truckPlatePrefix: truckPlatePrefix.trim(),
        maskedReference: result?.maskedReference || (requiresCarteGrise ? 'CNI+CG-REVIEW' : 'CNI-REVIEW'),
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="kyc-modal-title"
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4 overflow-y-auto"
    >
      <div className="bg-white w-full sm:max-w-2xl rounded-t-2xl sm:rounded-2xl border border-slate-200 shadow-xl overflow-hidden max-h-[94vh] flex flex-col">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5">
            <BadgeCheck className="w-5 h-5 text-[#0B6E4F] shrink-0" />
            <div>
              <h2 id="kyc-modal-title" className="font-display text-lg font-bold text-slate-900">
                توثيق الحساب التلقائي بالوثائق
              </h2>
              <p className="text-xs text-slate-500">
                تحقق فوري عبر بطاقة التعريف الوطنية (والكارت غريز لأصحاب الشاحنات)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة التوثيق التلقائي"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={(e) => void handleRunAutoVerify(e)} className="p-5 sm:p-6 space-y-5 overflow-y-auto">
          {/* Role & Account Details */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <span className="block text-xs font-semibold text-slate-700 mb-2">
                نوع حسابك في Transport Dz
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(
                  [
                    { id: 'carrier', label: 'صاحب شاحنة / سائق', sub: 'بطاقة تعريف + كارت غريز' },
                    { id: 'both', label: 'ناقل وتاجر معاً', sub: 'بطاقة تعريف + كارت غريز' },
                    { id: 'shipper', label: 'صاحب بضاعة / تاجر', sub: 'بطاقة التعريف فقط' },
                  ] as const
                ).map((opt) => {
                  const active = role === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setRole(opt.id);
                        setResult(null);
                      }}
                      className={`p-3 rounded-xl border text-right transition-colors ${
                        active
                          ? 'border-[#0B6E4F] bg-emerald-50/60 text-slate-900'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <div className="text-xs font-bold">{opt.label}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5">{opt.sub}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label htmlFor="kyc-name" className="block text-xs font-semibold text-slate-700 mb-1">
                الاسم الكامل المطابق لبطاقة التعريف
              </label>
              <input
                id="kyc-name"
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="مثال: كريم منصور"
                className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0B6E4F]"
              />
            </div>

            <div>
              <label htmlFor="kyc-wilaya" className="block text-xs font-semibold text-slate-700 mb-1">
                ولاية الإقامة / النشاط
              </label>
              <select
                id="kyc-wilaya"
                value={wilayaCode}
                onChange={(e) => setWilayaCode(e.target.value)}
                className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-[#0B6E4F]"
              >
                {ALGERIA_WILAYAS.map((w) => (
                  <option key={w.code} value={w.code}>
                    {w.code} - {w.nameAr}
                  </option>
                ))}
              </select>
            </div>

            {requiresCarteGrise && (
              <div className="sm:col-span-2">
                <label htmlFor="kyc-plate" className="block text-xs font-semibold text-slate-700 mb-1">
                  رقم ترقيم الشاحنة أو الولاية (كما يظهر في الكارت غريز)
                </label>
                <input
                  id="kyc-plate"
                  type="text"
                  maxLength={24}
                  value={truckPlatePrefix}
                  onChange={(e) => setTruckPlatePrefix(e.target.value)}
                  placeholder="مثال: 004821-119-28"
                  className="w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 text-sm font-mono text-slate-900 focus:outline-none focus:border-[#0B6E4F]"
                />
              </div>
            )}
          </div>

          {/* Document Upload Zones */}
          <div className={`grid grid-cols-1 ${requiresCarteGrise ? 'sm:grid-cols-2' : ''} gap-4`}>
            {/* 1. National ID Card (CNI) */}
            <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/60">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                  <CreditCard className="w-4 h-4 text-[#0B6E4F]" />
                  <span>1. بطاقة التعريف الوطنية (CNI)</span>
                </div>
                <span className="text-[11px] font-semibold text-red-700">إجباري</span>
              </div>

              {cniFile ? (
                <div className="space-y-2">
                  <div className="relative rounded-lg overflow-hidden border border-slate-200 bg-white h-36">
                    <img
                      src={cniFile.previewUrl}
                      alt="معاينة بطاقة التعريف الوطنية"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-600">
                    <span className="truncate max-w-[160px]">{cniFile.name}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setCniFile(null);
                        setResult(null);
                      }}
                      className="text-red-700 font-semibold hover:underline"
                    >
                      تغيير الصورة
                    </button>
                  </div>
                </div>
              ) : (
                <label
                  htmlFor="kyc-cni-upload"
                  className="flex flex-col items-center justify-center gap-2 h-36 rounded-lg border-2 border-dashed border-slate-300 bg-white hover:border-[#0B6E4F] cursor-pointer px-4 text-center transition-colors"
                >
                  <Upload className="w-6 h-6 text-[#0B6E4F]" />
                  <span className="text-xs font-semibold text-slate-800">
                    اضغط لرفع أو تصوير بطاقة التعريف
                  </span>
                  <span className="text-[11px] text-slate-500">JPG / PNG / WebP · حتى 5 ميغابايت</span>
                  <input
                    id="kyc-cni-upload"
                    data-testid="kyc-cni-input"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => void handleFileSelect(e, 'cni')}
                    className="sr-only"
                  />
                </label>
              )}
            </div>

            {/* 2. Vehicle Registration Card (Carte Grise) — Drivers Only */}
            {requiresCarteGrise && (
              <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/60">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                    <Truck className="w-4 h-4 text-[#0B6E4F]" />
                    <span>2. البطاقة الرمادية (الكارت غريز)</span>
                  </div>
                  <span className="text-[11px] font-semibold text-red-700">إجباري للسائقين</span>
                </div>

                {carteGriseFile ? (
                  <div className="space-y-2">
                    <div className="relative rounded-lg overflow-hidden border border-slate-200 bg-white h-36">
                      <img
                        src={carteGriseFile.previewUrl}
                        alt="معاينة البطاقة الرمادية للشاحنة"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-600">
                      <span className="truncate max-w-[160px]">{carteGriseFile.name}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setCarteGriseFile(null);
                          setResult(null);
                        }}
                        className="text-red-700 font-semibold hover:underline"
                      >
                        تغيير الصورة
                      </button>
                    </div>
                  </div>
                ) : (
                  <label
                    htmlFor="kyc-cg-upload"
                    className="flex flex-col items-center justify-center gap-2 h-36 rounded-lg border-2 border-dashed border-slate-300 bg-white hover:border-[#0B6E4F] cursor-pointer px-4 text-center transition-colors"
                  >
                    <Upload className="w-6 h-6 text-[#0B6E4F]" />
                    <span className="text-xs font-semibold text-slate-800">
                      اضغط لرفع أو تصوير الكارت غريز
                    </span>
                    <span className="text-[11px] text-slate-500">بطاقة ترقيم الشاحنة واضحة بدون قص</span>
                    <input
                      id="kyc-cg-upload"
                      data-testid="kyc-cg-input"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => void handleFileSelect(e, 'carteGrise')}
                      className="sr-only"
                    />
                  </label>
                )}
              </div>
            )}
          </div>

          {/* Privacy Guarantee (Law 18-07) */}
          <div className="px-3.5 py-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-start gap-2 text-[11px] text-slate-600 leading-relaxed">
            <Lock className="w-4 h-4 text-[#0B6E4F] shrink-0 mt-0.5" />
            <span>
              <strong>حماية عالية للبيانات (القانون 18-07):</strong> يتم فحص صور الوثائق تلقائياً
              في الذاكرة المؤقتة دون تخزينها على الخوادم أو إظهارها لأي مستخدم آخر، ويُحفظ فقط
              مرجع مخفي الأرقام بعد التأكد.
            </span>
          </div>

          {/* Automatic Verification Result Card */}
          {result && (
            <div
              data-testid="kyc-result-card"
              className={`rounded-xl border p-4 space-y-3 ${
                result.status === 'verified'
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-950'
                  : result.status === 'needs_review'
                  ? 'bg-amber-50 border-amber-200 text-amber-950'
                  : 'bg-red-50 border-red-200 text-red-950'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2 font-bold text-sm">
                  {result.status === 'verified' ? (
                    <CheckCircle2 className="w-5 h-5 text-[#0B6E4F] shrink-0" />
                  ) : result.status === 'needs_review' ? (
                    <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-600 shrink-0" />
                  )}
                  <span>
                    {result.status === 'verified'
                      ? 'تم التحقق التلقائي بنجاح وتفعيل شارة «حساب موثّق»'
                      : result.status === 'needs_review'
                      ? 'الوثائق تحتاج تأكيداً إضافياً للوضوح'
                      : 'لم ينجح التحقق التلقائي من الوثائق'}
                  </span>
                </div>
                <span className="font-mono tabular-nums text-xs font-bold shrink-0">
                  درجة المطابقة: {result.score}%
                </span>
              </div>

              <p className="text-xs leading-relaxed">{result.summaryAr}</p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 text-xs">
                <div className="bg-white/80 rounded-lg p-2.5 border border-black/5 space-y-0.5">
                  <div className="font-semibold flex items-center gap-1.5">
                    <FileCheck2 className="w-3.5 h-3.5 text-[#0B6E4F]" />
                    <span>بطاقة التعريف الوطنية: {result.cniCheck.valid ? 'صحيحة' : 'غير مؤكدة'}</span>
                  </div>
                  <p className="text-[11px] opacity-80">{result.cniCheck.reasonAr}</p>
                </div>

                {result.carteGriseCheck && (
                  <div className="bg-white/80 rounded-lg p-2.5 border border-black/5 space-y-0.5">
                    <div className="font-semibold flex items-center gap-1.5">
                      <Truck className="w-3.5 h-3.5 text-[#0B6E4F]" />
                      <span>
                        الكارت غريز: {result.carteGriseCheck.valid ? 'صحيحة' : 'غير مؤكدة'}
                      </span>
                    </div>
                    <p className="text-[11px] opacity-80">{result.carteGriseCheck.reasonAr}</p>
                  </div>
                )}
              </div>

              {result.status === 'verified' && (
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-emerald-200/70 text-[11px]">
                  <span className="font-mono" dir="ltr">
                    {result.maskedReference}
                  </span>
                  <button
                    type="button"
                    onClick={onClose}
                    className="min-h-[36px] px-4 py-1.5 rounded-lg bg-[#0B6E4F] text-white font-semibold hover:bg-[#09583F]"
                  >
                    العودة إلى التطبيق
                  </button>
                </div>
              )}

              {result.status !== 'verified' && (
                <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => void handleSendManualFallback()}
                    disabled={submitting}
                    className="min-h-[36px] px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50"
                  >
                    إرسال للمراجعة اليدوية من الإدارة
                  </button>
                </div>
              )}
            </div>
          )}

          {fileError && (
            <div
              role="alert"
              className="text-xs font-medium text-red-800 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5 flex items-center justify-between gap-3"
            >
              <span>{fileError}</span>
              {cniFile && (
                <button
                  type="button"
                  onClick={() => void handleSendManualFallback()}
                  className="underline whitespace-nowrap font-semibold"
                >
                  إرسال للمراجعة
                </button>
              )}
            </div>
          )}

          {/* Action Footer */}
          {result?.status !== 'verified' && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                لاحقاً
              </button>
              <button
                type="submit"
                disabled={submitting || !cniFile || (requiresCarteGrise && !carteGriseFile)}
                className="min-h-[44px] px-6 py-2.5 rounded-lg bg-[#0B6E4F] text-white text-sm font-semibold hover:bg-[#09583F] disabled:opacity-45 inline-flex items-center gap-2 transition-colors"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>جاري التحقق التلقائي من الوثائق...</span>
                  </>
                ) : (
                  <>
                    <ShieldCheck className="w-4 h-4" />
                    <span>تحقق تلقائي فوري الآن</span>
                  </>
                )}
              </button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
