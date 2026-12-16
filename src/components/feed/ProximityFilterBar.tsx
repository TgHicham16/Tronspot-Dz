/**
 * Proximity Radar & Marketplace Filter Bar (`ProximityFilterBar`)
 * Allows users to set their last known Algerian wilaya, choose proximity radius,
 * and filter listings by origin, destination, truck type, loaders, or text query.
 */
import { Compass, RotateCcw, Search } from 'lucide-react';
import { ALGERIA_WILAYAS } from '../../data/wilayas';
import { TRUCK_TYPES, TruckType } from '../../types/marketplace';

const RADIUS_OPTIONS: { value: number | null; label: string }[] = [
  { value: null, label: 'كل الجزائر' },
  { value: 50, label: '50 كم' },
  { value: 100, label: '100 كم' },
  { value: 200, label: '200 كم' },
];

interface ProximityFilterBarProps {
  currentWilayaCode: string;
  proximityRadiusKm: number | null;
  originFilter: string;
  destinationFilter: string;
  truckFilter: TruckType | 'all';
  needsLoadersOnly: boolean;
  searchQuery: string;
  hasActiveFilters: boolean;
  onChangeCurrentWilaya: (code: string) => void;
  onChangeProximityRadius: (radius: number | null) => void;
  onChangeOriginFilter: (code: string) => void;
  onChangeDestinationFilter: (code: string) => void;
  onChangeTruckFilter: (type: TruckType | 'all') => void;
  onChangeNeedsLoadersOnly: (val: boolean) => void;
  onChangeSearchQuery: (q: string) => void;
  onResetFilters: () => void;
}

export function ProximityFilterBar({
  currentWilayaCode,
  proximityRadiusKm,
  originFilter,
  destinationFilter,
  truckFilter,
  needsLoadersOnly,
  searchQuery,
  hasActiveFilters,
  onChangeCurrentWilaya,
  onChangeProximityRadius,
  onChangeOriginFilter,
  onChangeDestinationFilter,
  onChangeTruckFilter,
  onChangeNeedsLoadersOnly,
  onChangeSearchQuery,
  onResetFilters,
}: ProximityFilterBarProps) {
  return (
    <section
      aria-label="تصفية حسب القرب الجغرافي والولاية"
      className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4"
    >
      {/* Row 1: Last Known Location + Proximity Radius */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div className="flex flex-wrap items-center gap-3">
          <label
            htmlFor="user-location-wilaya"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-900"
          >
            <Compass className="w-4 h-4 text-[#0B6E4F]" />
            <span>آخر تواجد لك:</span>
          </label>
          <select
            id="user-location-wilaya"
            value={currentWilayaCode}
            onChange={(e) => onChangeCurrentWilaya(e.target.value)}
            className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-sm font-semibold text-slate-900 focus:outline-none focus:border-[#0B6E4F]"
          >
            {ALGERIA_WILAYAS.map((w) => (
              <option key={w.code} value={w.code}>
                {w.code} - {w.nameAr}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
          {RADIUS_OPTIONS.map((opt) => {
            const active = proximityRadiusKm === opt.value;
            return (
              <button
                key={String(opt.value)}
                type="button"
                onClick={() => onChangeProximityRadius(opt.value)}
                className={`min-h-[36px] px-3 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-[#0B6E4F] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Row 2: Search + Origin + Destination + Truck Type + Loaders */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-center">
        <div className="lg:col-span-4 relative">
          <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            aria-label="ابحث في الإعلانات"
            value={searchQuery}
            onChange={(e) => onChangeSearchQuery(e.target.value)}
            placeholder="ابحث عن بضاعة، بلدية، أو سائق (مثلاً: المسيلة، مبردة...)"
            className="w-full min-h-[42px] pr-9 pl-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0B6E4F]"
          />
        </div>

        <div className="lg:col-span-2">
          <select
            aria-label="ولاية الانطلاق"
            value={originFilter}
            onChange={(e) => onChangeOriginFilter(e.target.value)}
            className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-800"
          >
            <option value="">كل ولايات الانطلاق</option>
            {ALGERIA_WILAYAS.map((w) => (
              <option key={w.code} value={w.code}>
                {w.code} - {w.nameAr}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <select
            aria-label="ولاية الوصول"
            value={destinationFilter}
            onChange={(e) => onChangeDestinationFilter(e.target.value)}
            className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-800"
          >
            <option value="">كل ولايات الوصول</option>
            {ALGERIA_WILAYAS.map((w) => (
              <option key={w.code} value={w.code}>
                {w.code} - {w.nameAr}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2">
          <select
            aria-label="نوع الشاحنة"
            value={truckFilter}
            onChange={(e) => onChangeTruckFilter(e.target.value as TruckType | 'all')}
            className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-800"
          >
            <option value="all">كل أنواع الشاحنات</option>
            {TRUCK_TYPES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.shortAr}
              </option>
            ))}
          </select>
        </div>

        <div className="lg:col-span-2 flex items-center justify-between gap-2">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={needsLoadersOnly}
              onChange={(e) => onChangeNeedsLoadersOnly(e.target.checked)}
              className="w-4 h-4 accent-[#0B6E4F]"
            />
            <span>مع حمّالين</span>
          </label>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={onResetFilters}
              className="text-xs font-semibold text-[#0B6E4F] hover:underline inline-flex items-center gap-1 whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              مسح
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
