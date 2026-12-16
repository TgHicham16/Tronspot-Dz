import React, { useState } from 'react';
import { AlertTriangle, Lock, X } from 'lucide-react';
import { ALGERIA_WILAYAS } from '../data/wilayas';
import {
  Conversation,
  ListingKind,
  TRUCK_TYPES,
  TruckType,
  UserRole,
} from '../types/marketplace';
import { canUserPostEmptyReturn, ListingDraftInput } from '../utils/logistics';

interface PostListingModalProps {
  defaultKind: ListingKind;
  defaultOriginWilaya: string;
  userRole: UserRole;
  pendingRatingConv: Conversation | null;
  listingDisclaimer?: string;
  onClose: () => void;
  onSubmit: (draft: ListingDraftInput) => Promise<{ ok: boolean; error?: string }>;
  onOpenRating: (conv: Conversation) => void;
}

export function PostListingModal({
  defaultKind,
  defaultOriginWilaya,
  userRole,
  pendingRatingConv,
  listingDisclaimer,
  onClose,
  onSubmit,
  onOpenRating,
}: PostListingModalProps) {
  const canPostReturn = canUserPostEmptyReturn(userRole);
  const [kind, setKind] = useState<ListingKind>(
    defaultKind === 'empty_return' && !canPostReturn ? 'freight' : defaultKind
  );
  const [driverOnlyNotice, setDriverOnlyNotice] = useState(
    defaultKind === 'empty_return' && !canPostReturn
  );
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [originWilayaCode, setOriginWilayaCode] = useState(defaultOriginWilaya || '28');
  const [originCommune, setOriginCommune] = useState('');
  const [destinationWilayaCode, setDestinationWilayaCode] = useState(
    defaultOriginWilaya === '16' ? '28' : '16'
  );
  const [destinationCommune, setDestinationCommune] = useState('');
  const [truckType, setTruckType] = useState<TruckType>('camion_2_5t');
  const [weightTons, setWeightTons] = useState('5');
  const [needsLoaders, setNeedsLoaders] = useState(false);
  const [suggestedPriceDzd, setSuggestedPriceDzd] = useState('');
  const [departureDate, setDepartureDate] = useState('2026-12-18');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await onSubmit({
        kind,
        title,
        description,
        originWilayaCode,
        originCommune,
        destinationWilayaCode,
        destinationCommune,
        truckType,
        weightTons: Number(weightTons),
        needsLoaders,
        suggestedPriceDzd: suggestedPriceDzd ? Number(suggestedPriceDzd) : undefined,
        departureDate,
      });
      if (!res.ok) {
        setError(res.error || 'يرجى التحقق من جميع الحقول.');
      } else {
        onClose();
      }
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="post-listing-title"
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="bg-white w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border border-slate-200 shadow-xl">
        <div className="sticky top-0 bg-white border-b border-slate-200 px-5 py-4 flex items-center justify-between gap-4 z-10">
          <h2 id="post-listing-title" className="font-display text-lg font-bold text-slate-900">
            نشر إعلان جديد في Transport Dz
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة النشر"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mandatory Rating Gate Blocker */}
        {pendingRatingConv ? (
          <div className="p-6 space-y-5">
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
              <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
                <AlertTriangle className="w-5 h-5 shrink-0 text-amber-600" />
                <span>تقييم إجباري مطلوب قبل النشر الجديد</span>
              </div>
              <p className="text-sm text-amber-900/90 leading-relaxed">
                للحفاظ على مصداقية المنصة للجميع، لديك اتفاق مؤكد بخصوص{' '}
                <strong>{pendingRatingConv.listingTitle}</strong> لم يتم تقييمه بعد. لا يمكن نشر
                إعلان جديد أو تقديم عروض قبل تقييم الطرف الآخر (أو توثيق سبب الإلغاء).
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-end gap-3">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50"
              >
                لاحقاً
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenRating(pendingRatingConv);
                }}
                className="min-h-[44px] px-5 py-2 rounded-lg bg-[#0B6E4F] text-white text-sm font-semibold hover:bg-[#09583F]"
              >
                قيّم العملية السابقة الآن
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-5">
            {/* Kind Segmented Switch */}
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setKind('freight');
                    setDriverOnlyNotice(false);
                  }}
                  className={`min-h-[42px] rounded-lg text-sm font-semibold transition-colors ${
                    kind === 'freight'
                      ? 'bg-white text-[#0B6E4F] shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  طلب نقل بضاعة (تاجر / شركة)
                </button>
                <button
                  type="button"
                  data-testid="post-kind-empty-return-btn"
                  onClick={() => {
                    if (!canPostReturn) {
                      setDriverOnlyNotice(true);
                      return;
                    }
                    setDriverOnlyNotice(false);
                    setKind('empty_return');
                  }}
                  className={`min-h-[42px] rounded-lg text-sm font-semibold transition-colors ${
                    kind === 'empty_return'
                      ? 'bg-white text-amber-700 shadow-xs'
                      : canPostReturn
                        ? 'text-slate-600 hover:text-slate-900'
                        : 'text-slate-400 cursor-not-allowed'
                  }`}
                >
                  روتور فارغ (للسائقين فقط)
                </button>
              </div>

              {driverOnlyNotice && !canPostReturn && (
                <div
                  data-testid="shipper-empty-return-blocked"
                  className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed"
                >
                  ميزة «الروتور فارغ» مخصّصة حصرياً لحسابات السائقين لمنع استغلالها في بخس أسعار
                  النقل. يمكنك نشر طلبك كـ <strong>«طلب نقل بضاعة»</strong> وسيظهر تلقائياً للسائقين
                  العائدين على نفس مسارك.
                </div>
              )}
            </div>

            <div>
              <label htmlFor="post-title" className="block text-sm font-semibold text-slate-800 mb-1.5">
                {kind === 'freight' ? 'عنوان البضاعة المطلوب نقلها' : 'عنوان رحلة الرجوع الفارغ'}
              </label>
              <input
                id="post-title"
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={
                  kind === 'freight'
                    ? 'مثال: نقل 10 باليط مواد غذائية من المسيلة إلى الجزائر'
                    : 'مثال: شاحنة 10 طن راجعة فارغة من وهران إلى المسيلة غداً'
                }
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0B6E4F] focus:ring-2 focus:ring-[#0B6E4F]/15"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="post-origin"
                  className="block text-sm font-semibold text-slate-800 mb-1.5"
                >
                  ولاية الانطلاق (سيُشعر القريبون منها)
                </label>
                <select
                  id="post-origin"
                  value={originWilayaCode}
                  onChange={(e) => setOriginWilayaCode(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-[#0B6E4F]"
                >
                  {ALGERIA_WILAYAS.map((w) => (
                    <option key={w.code} value={w.code}>
                      {w.code} - {w.nameAr}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  aria-label="بلدية أو دائرة الانطلاق"
                  value={originCommune}
                  onChange={(e) => setOriginCommune(e.target.value)}
                  placeholder="البلدية / المنطقة الصناعية (اختياري)"
                  className="mt-2 w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#0B6E4F]"
                />
              </div>

              <div>
                <label
                  htmlFor="post-dest"
                  className="block text-sm font-semibold text-slate-800 mb-1.5"
                >
                  ولاية الوصول
                </label>
                <select
                  id="post-dest"
                  value={destinationWilayaCode}
                  onChange={(e) => setDestinationWilayaCode(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-[#0B6E4F]"
                >
                  {ALGERIA_WILAYAS.map((w) => (
                    <option key={w.code} value={w.code}>
                      {w.code} - {w.nameAr}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  aria-label="بلدية الوصول"
                  value={destinationCommune}
                  onChange={(e) => setDestinationCommune(e.target.value)}
                  placeholder="البلدية أو السوق (اختياري)"
                  className="mt-2 w-full min-h-[40px] px-3 py-2 rounded-lg border border-slate-200 text-xs text-slate-800 focus:outline-none focus:border-[#0B6E4F]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label
                  htmlFor="post-truck"
                  className="block text-sm font-semibold text-slate-800 mb-1.5"
                >
                  نوع الشاحنة
                </label>
                <select
                  id="post-truck"
                  value={truckType}
                  onChange={(e) => setTruckType(e.target.value as TruckType)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-[#0B6E4F]"
                >
                  {TRUCK_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.labelAr}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="post-weight"
                  className="block text-sm font-semibold text-slate-800 mb-1.5"
                >
                  {kind === 'freight' ? 'الوزن التقريبي (طن)' : 'الحمولة المتاحة (طن)'}
                </label>
                <input
                  id="post-weight"
                  type="number"
                  step="0.5"
                  min="0.5"
                  max="100"
                  required
                  value={weightTons}
                  onChange={(e) => setWeightTons(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm tabular-nums text-slate-900 focus:outline-none focus:border-[#0B6E4F]"
                />
              </div>

              <div>
                <label
                  htmlFor="post-date"
                  className="block text-sm font-semibold text-slate-800 mb-1.5"
                >
                  تاريخ الانطلاق
                </label>
                <input
                  id="post-date"
                  type="date"
                  required
                  value={departureDate}
                  onChange={(e) => setDepartureDate(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm tabular-nums text-slate-900 focus:outline-none focus:border-[#0B6E4F]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
              <div>
                <label
                  htmlFor="post-price"
                  className="block text-sm font-semibold text-slate-800 mb-1.5"
                >
                  السعر المقترح بالدينار (اختياري)
                </label>
                <input
                  id="post-price"
                  type="number"
                  min="0"
                  step="500"
                  value={suggestedPriceDzd}
                  onChange={(e) => setSuggestedPriceDzd(e.target.value)}
                  placeholder="اتركه فارغاً لاستقبال عروض الأسعار"
                  className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 text-sm tabular-nums text-slate-900 focus:outline-none focus:border-[#0B6E4F]"
                />
              </div>

              <label className="flex items-center gap-2.5 pt-5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={needsLoaders}
                  onChange={(e) => setNeedsLoaders(e.target.checked)}
                  className="w-4 h-4 accent-[#0B6E4F] rounded"
                />
                <span className="text-sm font-medium text-slate-800">
                  {kind === 'freight'
                    ? 'أحتاج حمّالين (عمال شحن وتفريغ)'
                    : 'أوفر خدمة عمال الشحن والتفريغ'}
                </span>
              </label>
            </div>

            <div>
              <label
                htmlFor="post-desc"
                className="block text-sm font-semibold text-slate-800 mb-1.5"
              >
                تفاصيل البضاعة أو المسار
              </label>
              <textarea
                id="post-desc"
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="اذكر طبيعة البضاعة، شروط التغليف أو التبريد، وتوقيت التحميل المفضل (لا تكتب رقم هاتفك هنا؛ سيُشارك بأمان داخل الدردشة)."
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0B6E4F] focus:ring-2 focus:ring-[#0B6E4F]/15"
              />
            </div>

            {/* Privacy & Intermediary Reminder */}
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 flex items-start gap-2.5 text-xs text-slate-600 leading-relaxed">
              <Lock className="w-4 h-4 text-[#0B6E4F] shrink-0 mt-0.5" />
              <p>
                نحفظ رقم هاتفك مخفياً <strong>ولا يظهر أبداً في الإعلان العام</strong> لحماية
                خصوصيتك.{' '}
                {listingDisclaimer ||
                  'نحن في Transport Dz نعمل كوسيط تقني للتواصل فقط، ولا نتدخل في السعر أو الدفع أو ضمان البضاعة.'}
              </p>
            </div>

            {error && (
              <p role="alert" className="text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
                {error}
              </p>
            )}

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] px-4 py-2 rounded-lg border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] px-6 py-2 rounded-lg bg-[#0B6E4F] text-white text-sm font-semibold hover:bg-[#09583F] disabled:opacity-60 transition-colors"
              >
                {submitting ? 'جاري النشر...' : 'نشر الإعلان الآن'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
