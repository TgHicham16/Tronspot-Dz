import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Calendar,
  CheckCircle2,
  Flag,
  Lock,
  ShieldCheck,
  Star,
  Truck,
  X,
} from 'lucide-react';
import { formatWilayaLabel } from '../data/wilayas';
import { Conversation, RatingRecord, TRUCK_TYPE_MAP } from '../types/marketplace';
import {
  formatDzd,
  formatRelativeArabicTime,
  ListingWithDistance,
} from '../utils/logistics';
import { formatArabicCount, formatArabicTons } from '../utils/arabicGrammar';
import { VehicleBrandStamp } from './brand/BrandLogo';

interface ListingDetailModalProps {
  listing: ListingWithDistance;
  isOwnListing: boolean;
  pendingRatingConv: Conversation | null;
  publisherRatings: RatingRecord[];
  listingDisclaimer?: string;
  onClose: () => void;
  onSubmitOffer: (
    listing: ListingWithDistance,
    priceDzd: number,
    note: string
  ) => Promise<{ ok: boolean; error?: string; conversationId?: string }>;
  onOpenReport: (listing: ListingWithDistance) => void;
  onOpenRating: (conv: Conversation) => void;
}

export function ListingDetailModal({
  listing,
  isOwnListing,
  pendingRatingConv,
  publisherRatings,
  listingDisclaimer,
  onClose,
  onSubmitOffer,
  onOpenReport,
  onOpenRating,
}: ListingDetailModalProps) {
  const [price, setPrice] = useState(
    listing.suggestedPriceDzd ? String(listing.suggestedPriceDzd) : ''
  );
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  const truckInfo = TRUCK_TYPE_MAP[listing.truckType];
  const isEmptyReturn = listing.kind === 'empty_return';

  async function handleOffer(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await onSubmitOffer(listing, Number(price), note);
      if (!res.ok) {
        setError(res.error || 'تعذر إرسال العرض.');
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
      aria-labelledby="detail-listing-title"
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="bg-white w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border border-slate-200 shadow-xl">
        <div className="sticky top-0 bg-white border-b border-slate-200 px-5 py-4 flex items-center justify-between gap-4 z-10">
          <div className="text-xs text-slate-500 flex items-center gap-2">
            <span className={isEmptyReturn ? 'text-amber-700 font-semibold' : 'text-[#0B6E4F] font-semibold'}>
              {isEmptyReturn ? 'رحلة روتور فارغ' : 'طلب نقل بضاعة'}
            </span>
            <span aria-hidden="true">·</span>
            <span>{formatRelativeArabicTime(listing.createdAt)}</span>
          </div>
          <div className="flex items-center gap-2">
            {!isOwnListing && (
              <button
                type="button"
                onClick={() => onOpenReport(listing)}
                className="min-h-[36px] px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 hover:bg-red-50 hover:text-red-700 inline-flex items-center gap-1 transition-colors"
              >
                <Flag className="w-3.5 h-3.5" />
                <span>تبليغ</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق تفاصيل الإعلان"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {/* Branded Vehicle Visual Header */}
          <div className="relative h-44 sm:h-52 rounded-xl overflow-hidden bg-slate-900 border border-slate-200">
            {truckInfo.image && !imgFailed ? (
              <img
                src={truckInfo.image}
                alt={truckInfo.labelAr}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-slate-300">
                <Truck className="w-10 h-10 mb-2 opacity-80" />
                <span className="text-xs font-semibold">{truckInfo.labelAr}</span>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />
            <VehicleBrandStamp className="absolute top-3 left-3" />
            <div className="absolute bottom-3 right-3 left-3 flex items-center justify-between text-xs text-white">
              <span className="font-semibold">{truckInfo.labelAr}</span>
              <span className="font-mono tabular-nums text-emerald-200">{truckInfo.capacityHint}</span>
            </div>
          </div>

          {/* Route Strip */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-base font-bold text-slate-900">
              <span>{formatWilayaLabel(listing.originWilayaCode)}</span>
              <ArrowLeft className="w-4 h-4 text-[#0B6E4F]" />
              <span>{formatWilayaLabel(listing.destinationWilayaCode)}</span>
            </div>
            <div className="text-xs text-slate-600 flex items-center gap-2 tabular-nums">
              {listing.routeDistanceKm !== null && (
                <span>المسافة التقريبية: {listing.routeDistanceKm} كم</span>
              )}
              {listing.distanceFromUserKm !== null && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[#0B6E4F]">
                    {listing.distanceFromUserKm === 0
                      ? 'في ولايتك الحالية'
                      : `يبعد عنك ${listing.distanceFromUserKm} كم`}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <h2 id="detail-listing-title" className="font-display text-xl font-bold text-slate-900">
              {listing.title}
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed">{listing.description}</p>
          </div>

          {/* Structured Specs */}
          <dl className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-slate-100 text-sm">
            <div>
              <dt className="text-xs text-slate-500">نوع الشاحنة</dt>
              <dd className="font-semibold text-slate-900 mt-0.5 flex items-center gap-1">
                <Truck className="w-3.5 h-3.5 text-slate-400" />
                {truckInfo.shortAr}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">الوزن / الحمولة</dt>
              <dd className="font-semibold text-slate-900 mt-0.5 tabular-nums">
                {formatArabicTons(listing.weightTons)}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">تاريخ الانطلاق</dt>
              <dd className="font-semibold text-slate-900 mt-0.5 tabular-nums flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                {listing.departureDate}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">الحمّالون</dt>
              <dd className="font-semibold text-slate-900 mt-0.5">
                {listing.needsLoaders ? 'مطلوب عمال شحن' : 'بدون حمّالين'}
              </dd>
            </div>
          </dl>

          {/* Publisher Info + Phone Privacy */}
          <div className="p-4 rounded-xl border border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <span>{listing.ownerName}</span>
                {listing.ownerVerified && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-[#0B6E4F]">
                    <BadgeCheck className="w-4 h-4" />
                    حساب موثّق
                  </span>
                )}
              </div>
              <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                <span className="inline-flex items-center gap-0.5 text-amber-700 font-semibold tabular-nums">
                  <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                  {listing.ownerRating.toFixed(1)}
                </span>
                <span aria-hidden="true">·</span>
                <span>{formatArabicCount(listing.offersCount, 'offer')}</span>
              </div>
            </div>
            <div className="text-left">
              <div className="text-xs text-slate-500">السعر الاسترشادي</div>
              <div className="font-mono text-base font-bold text-slate-900 tabular-nums">
                {formatDzd(listing.suggestedPriceDzd)}
              </div>
            </div>
          </div>

          {/* Verified Publisher Reviews Section */}
          <div
            data-testid="publisher-reviews-section"
            className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                <span>تقييمات سابقة للمتعامل ({publisherRatings.length})</span>
              </h3>
              <span className="text-[11px] text-slate-500">تقييمات مؤكدة بعد إتمام الرحلات</span>
            </div>
            {publisherRatings.length === 0 ? (
              <p className="text-xs text-slate-500">
                لا توجد تعليقات مكتوبة بعد لهذا الحساب — يتم تسجيل التقييم إجبارياً بعد كل عملية نقل مؤكدة.
              </p>
            ) : (
              <div className="space-y-2.5">
                {publisherRatings.slice(0, 3).map((rev) => (
                  <div
                    key={rev.id}
                    className="bg-white rounded-lg border border-slate-200/80 p-3 space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-900">{rev.fromUserName}</span>
                      <div className="flex items-center gap-2">
                        {rev.punctualityOk && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-[#0B6E4F] font-medium">
                            <CheckCircle2 className="w-3 h-3" />
                            التزام بالموعد
                          </span>
                        )}
                        <span className="inline-flex items-center gap-0.5 text-amber-700 font-bold tabular-nums">
                          <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                          {rev.stars}.0
                        </span>
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 leading-relaxed">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Private Offer Form */}
          {isOwnListing ? (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-700">
              هذا إعلانك الخاص. يمكنك متابعة العروض الواردة وتأكيد الاتفاق من قسم{' '}
              <strong>المحادثات</strong>.
            </div>
          ) : pendingRatingConv ? (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-amber-900">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                <span>تقديم العروض موقوف مؤقتاً حتى تقييم عمليتك السابقة</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenRating(pendingRatingConv);
                }}
                className="min-h-[42px] px-4 py-2 rounded-lg bg-[#0B6E4F] text-white text-sm font-semibold hover:bg-[#09583F]"
              >
                قيّم العملية السابقة الآن
              </button>
            </div>
          ) : (
            <form onSubmit={handleOffer} className="space-y-4 pt-2 border-t border-slate-200">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-display text-base font-bold text-slate-900">
                  تقديم عرض خاص (بدل التعليقات العشوائية)
                </h3>
                <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                  <Lock className="w-3.5 h-3.5 text-[#0B6E4F]" />
                  دردشة داخلية أولاً
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="offer-price"
                    className="block text-sm font-semibold text-slate-800 mb-1"
                  >
                    سعرك المقترح (دج)
                  </label>
                  <input
                    id="offer-price"
                    type="number"
                    required
                    min="500"
                    step="500"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    placeholder="مثال: 35000"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm tabular-nums text-slate-900 focus:outline-none focus:border-[#0B6E4F]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="offer-note"
                    className="block text-sm font-semibold text-slate-800 mb-1"
                  >
                    وقت التوفر وتفاصيل الشاحنة
                  </label>
                  <input
                    id="offer-note"
                    type="text"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="مثال: متوفر غداً صباحاً بالمسيلة، شاحنة مغطاة"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0B6E4F]"
                  />
                </div>
              </div>

              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-start gap-2 text-xs text-slate-600">
                <ShieldCheck className="w-4 h-4 text-[#0B6E4F] shrink-0 mt-0.5" />
                <span>
                  إخلاء مسؤولية:{' '}
                  {listingDisclaimer ||
                    'نحن في Transport Dz نعمل كمنصة وساطة تقنية فقط؛ لا نتدخل في التسعير أو الدفع ولا نضمن البضاعة. يمكنك مشاركة رقم الهاتف داخل المحادثة بعد التفاهم المبدئي.'}
                </span>
              </div>

              {error && (
                <p role="alert" className="text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full min-h-[46px] px-5 py-2.5 rounded-lg bg-[#0B6E4F] text-white text-sm font-semibold hover:bg-[#09583F] disabled:opacity-60 transition-colors"
              >
                {submitting ? 'جاري إرسال العرض...' : 'إرسال العرض الخاص وفتح الدردشة الآمنة'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
