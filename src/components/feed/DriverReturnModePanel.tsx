/**
 * Driver-Only Smart «وضع الروتور فارغ» Panel (`DriverReturnModePanel.tsx`)
 *
 * Solves the Algerian freight market problem where shippers/companies abuse public
 * Empty Return sections to undercut carrier rates:
 * - Only drivers (`driver` / `both`) can activate Return Mode.
 * - Matches open shipper freight requests (`kind === 'freight'`) lying along the
 *   driver's return corridor privately so the driver keeps pricing leverage and
 *   picks the best load along their way back.
 */
import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Compass,
  Lock,
  Navigation,
  Package,
  ShieldCheck,
  Star,
  Truck,
} from 'lucide-react';
import { ALGERIA_WILAYAS, formatWilayaLabel } from '../../data/wilayas';
import {
  Listing,
  TRUCK_TYPES,
  TRUCK_TYPE_MAP,
  TruckType,
  UserRole,
} from '../../types/marketplace';
import { formatArabicCount, formatArabicTons } from '../../utils/arabicGrammar';
import {
  canUserPostEmptyReturn,
  findFreightAlongReturnRoute,
  ListingWithDistance,
} from '../../utils/logistics';
import { formatDzd } from '../../utils/logistics';

interface DriverReturnModePanelProps {
  userRole: UserRole;
  currentWilayaCode: string;
  allListings: Listing[];
  onSelectListing: (listing: ListingWithDistance) => void;
  onOpenFreightPost: () => void;
  onOpenEmptyReturnPost: () => void;
  onOpenProfile: () => void;
}

const DETOUR_OPTIONS = [50, 100, 150];

export function DriverReturnModePanel({
  userRole,
  currentWilayaCode,
  allListings,
  onSelectListing,
  onOpenFreightPost,
  onOpenEmptyReturnPost,
  onOpenProfile,
}: DriverReturnModePanelProps) {
  const isDriver = canUserPostEmptyReturn(userRole);
  const [returnModeActive, setReturnModeActive] = useState(true);
  const [originCode, setOriginCode] = useState(currentWilayaCode || '28');
  const [destCode, setDestCode] = useState(
    currentWilayaCode === '16' ? '28' : '16'
  );
  const [maxDetourKm, setMaxDetourKm] = useState<number>(100);
  const [truckType, setTruckType] = useState<TruckType | 'all'>('all');

  const corridorMatches = useMemo(() => {
    if (!isDriver || !returnModeActive) return [];
    return findFreightAlongReturnRoute(allListings, {
      driverOriginWilayaCode: originCode,
      driverDestinationWilayaCode: destCode,
      maxDetourKm,
      truckType,
    });
  }, [isDriver, returnModeActive, allListings, originCode, destCode, maxDetourKm, truckType]);

  // Shippers / Companies cannot activate or post in Empty Return
  if (!isDriver) {
    return (
      <section
        data-testid="shipper-return-notice"
        className="bg-amber-50/70 border border-amber-200 rounded-2xl p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
      >
        <div className="space-y-1.5 max-w-2xl">
          <div className="flex items-center gap-2 text-amber-900 font-bold text-sm">
            <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0" />
            <span>ميزة «وضع الروتور فارغ» مخصّصة حصرياً للسائقين</span>
          </div>
          <p className="text-xs sm:text-sm text-amber-900/90 leading-relaxed">
            نمنع نشر طلبات الشركات والتجار داخل قسم «الروتور فارغ» حمايةً لعدالة أسعار النقل. انشر
            طلب نقل بضاعتك في قسم <strong>«البضائع»</strong> وسيظهر تلقائياً للسائقين العائدين على
            نفس مسارك لتصلك عروضهم المباشرة.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenFreightPost}
            className="min-h-[42px] px-4 py-2 rounded-lg bg-[#0B6E4F] text-white text-xs sm:text-sm font-semibold hover:bg-[#09583F] transition-colors whitespace-nowrap"
          >
            نشر طلب نقل بضاعة
          </button>
          <button
            type="button"
            onClick={onOpenProfile}
            className="min-h-[42px] px-3.5 py-2 rounded-lg border border-amber-300 bg-white text-amber-900 text-xs font-semibold hover:bg-amber-50 transition-colors whitespace-nowrap"
          >
            تبديل دوري إلى سائق
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      data-testid="driver-return-mode-panel"
      className="bg-white border border-emerald-200 rounded-2xl overflow-hidden shadow-xs"
    >
      {/* Panel Header + Activation Switch */}
      <div className="p-5 sm:p-6 bg-emerald-50/50 border-b border-emerald-100 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0B6E4F]">
            <Navigation className="w-4 h-4 shrink-0" />
            <span>رادار الروتور الذكي للسائقين — تفاوض سري دون كشف أنك فارغ</span>
          </div>
          <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900">
            وضع «الروتور فارغ» على طريق عودتك
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            فعّل مسار عودتك لنبحث لك تلقائياً في طلبات البضائع المفتوحة الواقعة على طريقك؛ تختار
            الشحنة المناسبة بنفسك وتحافظ على تسعيرتك دون أن تضغط الشركات على السعر.
          </p>
        </div>

        <button
          type="button"
          role="switch"
          aria-checked={returnModeActive}
          data-testid="driver-return-mode-toggle"
          onClick={() => setReturnModeActive((prev) => !prev)}
          className={`min-h-[44px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold inline-flex items-center gap-2.5 border transition-colors whitespace-nowrap ${
            returnModeActive
              ? 'bg-[#0B6E4F] border-[#0B6E4F] text-white hover:bg-[#09583F]'
              : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <span
            className={`w-2.5 h-2.5 rounded-full ${
              returnModeActive ? 'bg-emerald-300' : 'bg-slate-400'
            }`}
          />
          <span>{returnModeActive ? 'وضع الروتور مُفعّل الآن' : 'تفعيل وضع الروتور فارغ'}</span>
        </button>
      </div>

      {/* Route Selector Controls */}
      {returnModeActive && (
        <div className="p-5 sm:p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label
                htmlFor="return-origin"
                className="block text-xs font-bold text-slate-700 mb-1"
              >
                انطلاقك الحالي (من أين تعود؟)
              </label>
              <select
                id="return-origin"
                data-testid="return-origin-select"
                value={originCode}
                onChange={(e) => setOriginCode(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-[#0B6E4F]"
              >
                {ALGERIA_WILAYAS.map((w) => (
                  <option key={w.code} value={w.code}>
                    {w.code} - {w.nameAr}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="return-dest"
                className="block text-xs font-bold text-slate-700 mb-1"
              >
                وجهة عودتك (إلى أي ولاية؟)
              </label>
              <select
                id="return-dest"
                data-testid="return-dest-select"
                value={destCode}
                onChange={(e) => setDestCode(e.target.value)}
                className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-[#0B6E4F]"
              >
                {ALGERIA_WILAYAS.map((w) => (
                  <option key={w.code} value={w.code}>
                    {w.code} - {w.nameAr}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="return-truck"
                className="block text-xs font-bold text-slate-700 mb-1"
              >
                نوع شاحنتك
              </label>
              <select
                id="return-truck"
                value={truckType}
                onChange={(e) => setTruckType(e.target.value as TruckType | 'all')}
                className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-[#0B6E4F]"
              >
                <option value="all">كل أنواع الشاحنات</option>
                {TRUCK_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.shortAr}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <span className="block text-xs font-bold text-slate-700 mb-1">
                أقصى انحراف عن المسار
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {DETOUR_OPTIONS.map((km) => (
                  <button
                    key={km}
                    type="button"
                    onClick={() => setMaxDetourKm(km)}
                    className={`min-h-[42px] rounded-lg text-xs font-bold border transition-colors tabular-nums ${
                      maxDetourKm === km
                        ? 'bg-[#0B6E4F] border-[#0B6E4F] text-white'
                        : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {km} كم
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Matched Freight Loads Along Return Corridor */}
          <div className="space-y-3 pt-2 border-t border-slate-100" data-testid="driver-return-matches">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Compass className="w-4 h-4 text-[#0B6E4F]" />
                <span>
                  شحنات مفتوحة على مسارك ({formatWilayaLabel(originCode)} ←{' '}
                  {formatWilayaLabel(destCode)})
                </span>
              </div>
              <span className="text-xs font-semibold text-[#0B6E4F] tabular-nums">
                {corridorMatches.length === 0
                  ? 'لا توجد شحنات مطابقة حالياً'
                  : corridorMatches.length === 1
                    ? 'إعلان واحد مطابق لطريق عودتك'
                    : corridorMatches.length === 2
                      ? 'إعلانان مطابقان لطريق عودتك'
                      : `${formatArabicCount(corridorMatches.length, 'listing')} مطابقة لطريق عودتك`}
              </span>
            </div>

            {originCode === destCode ? (
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 text-center">
                يرجى اختيار ولاية وجهة مختلفة عن ولاية الانطلاق ليعمل رادار مطابقة مسار العودة.
              </div>
            ) : corridorMatches.length === 0 ? (
              <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <p className="text-sm font-bold text-slate-900">
                    لا توجد شحنات مطابقة حالياً ضمن انحراف {maxDetourKm} كم على هذا المسار
                  </p>
                  <p className="text-xs text-slate-600">
                    يمكنك توسيع الانحراف المقبول إلى 150 كم أو الإعلان عن رحلة الروتور فارغ الخاصة
                    بك ليصلك إشعار فور نشر أي بضاعة على طريقك.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {maxDetourKm < 150 && (
                    <button
                      type="button"
                      onClick={() => setMaxDetourKm(150)}
                      className="min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-100"
                    >
                      توسيع إلى 150 كم
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={onOpenEmptyReturnPost}
                    className="min-h-[40px] px-3.5 py-2 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700"
                  >
                    أعلن عن روتور فارغ
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {corridorMatches.map((match) => (
                  <article
                    key={match.id}
                    className="p-4 rounded-xl border border-slate-200 hover:border-[#0B6E4F]/50 bg-white transition-colors flex flex-col gap-2.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-bold text-[#0B6E4F]">
                        <Package className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {match.matchQuality === 'exact'
                            ? 'مطابق تماماً لطريق عودتك'
                            : `على طريقك · انحراف +${match.detourKm} كم`}
                        </span>
                      </span>
                      <span className="font-mono font-bold text-slate-900 tabular-nums">
                        {formatDzd(match.suggestedPriceDzd)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                      <span>{formatWilayaLabel(match.originWilayaCode)}</span>
                      <ArrowLeft className="w-3.5 h-3.5 text-[#0B6E4F] shrink-0" />
                      <span>{formatWilayaLabel(match.destinationWilayaCode)}</span>
                      <span className="text-slate-300">·</span>
                      <span className="inline-flex items-center gap-1 text-slate-600">
                        <Truck className="w-3.5 h-3.5 text-slate-400" />
                        {TRUCK_TYPE_MAP[match.truckType].shortAr} ({formatArabicTons(match.weightTons)})
                      </span>
                    </div>

                    <h3 className="font-display text-sm font-bold text-slate-900 line-clamp-1">
                      {match.title}
                    </h3>

                    <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs text-slate-600 min-w-0">
                        <span className="font-semibold text-slate-800 truncate">
                          {match.ownerName}
                        </span>
                        {match.ownerVerified && (
                          <BadgeCheck className="w-3.5 h-3.5 text-[#0B6E4F] shrink-0" />
                        )}
                        <span className="inline-flex items-center gap-0.5 text-amber-700 font-semibold tabular-nums">
                          <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                          {match.ownerRating.toFixed(1)}
                        </span>
                        <span className="hidden sm:inline-flex items-center gap-1 text-slate-400">
                          <Lock className="w-3 h-3" />
                          <span>محمي</span>
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectListing(match)}
                        className="min-h-[36px] px-3 py-1.5 rounded-lg bg-[#0B6E4F] text-white text-xs font-semibold hover:bg-[#09583F] transition-colors whitespace-nowrap"
                      >
                        تقديم عرض سري
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
