import { useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Calendar,
  Crown,
  Lock,
  MapPin,
  Star,
  Truck,
} from 'lucide-react';
import { formatWilayaLabel } from '../data/wilayas';
import { TRUCK_TYPE_MAP } from '../types/marketplace';
import {
  formatDzd,
  formatRelativeArabicTime,
  ListingWithDistance,
} from '../utils/logistics';
import { formatArabicTons } from '../utils/arabicGrammar';
import { VehicleBrandStamp } from './brand/BrandLogo';

interface ListingCardProps {
  listing: ListingWithDistance;
  onSelect: (listing: ListingWithDistance) => void;
}

export function ListingCard({ listing, onSelect }: ListingCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const truckInfo = TRUCK_TYPE_MAP[listing.truckType];
  const isEmptyReturn = listing.kind === 'empty_return';

  return (
    <article className="group bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col justify-between transition-all duration-150 hover:border-slate-300 hover:-translate-y-0.5 hover:shadow-md">
      {/* Visual Media Slot (4:3) with Zero-Broken-Image Fallback */}
      <div className="relative aspect-[16/9] bg-slate-100 overflow-hidden border-b border-slate-100">
        {truckInfo.image && !imgFailed ? (
          <img
            src={truckInfo.image}
            alt={truckInfo.labelAr}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-slate-800 to-slate-900 flex flex-col items-center justify-center text-slate-200 p-4">
            <Truck className="w-8 h-8 mb-2 opacity-80" />
            <span className="text-xs font-medium">{truckInfo.shortAr}</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />
        <VehicleBrandStamp compact className="absolute top-2.5 left-2.5" />
        <div className="absolute bottom-3 right-3 left-3 flex items-end justify-between gap-2 text-white">
          <div className="flex items-center gap-1.5 text-sm font-bold leading-snug min-w-0">
            <span className="truncate">{formatWilayaLabel(listing.originWilayaCode)}</span>
            <ArrowLeft className="w-4 h-4 shrink-0 text-emerald-300" />
            <span className="truncate">{formatWilayaLabel(listing.destinationWilayaCode)}</span>
          </div>
          {listing.distanceFromUserKm !== null && (
            <span className="text-xs font-mono tabular-nums text-white/90 whitespace-nowrap shrink-0">
              {listing.distanceFromUserKm === 0
                ? 'في ولايتك'
                : `${listing.distanceFromUserKm} كم`}
            </span>
          )}
        </div>
      </div>

      {/* Card Body */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col gap-3">
        {/* Clean unboxed metadata kicker (Zero-Pill Discipline) */}
        <div className="flex items-center flex-wrap gap-x-2 gap-y-1 text-xs text-slate-500">
          <span className={isEmptyReturn ? 'text-amber-700 font-semibold' : 'text-[#0B6E4F] font-semibold'}>
            {isEmptyReturn ? 'روتور فارغ · إعلان سائق' : 'طلب نقل بضاعة'}
          </span>
          <span aria-hidden="true">·</span>
          <span>{formatRelativeArabicTime(listing.createdAt)}</span>
          {listing.routeDistanceKm !== null && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">المسافة {listing.routeDistanceKm} كم</span>
            </>
          )}
        </div>

        <h3 className="font-display text-base font-bold text-slate-900 leading-snug line-clamp-2">
          {listing.title}
        </h3>

        <p className="text-sm text-slate-600 leading-relaxed line-clamp-2">
          {listing.description}
        </p>

        {/* Specs line — unboxed typographic metadata */}
        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1">
            <Truck className="w-3.5 h-3.5 text-slate-400" />
            <span>{truckInfo.shortAr}</span>
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="tabular-nums font-medium text-slate-800">
            {formatArabicTons(listing.weightTons)}
          </span>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <span className="inline-flex items-center gap-1 tabular-nums">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span>{listing.departureDate}</span>
          </span>
          {listing.needsLoaders && (
            <>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="text-slate-800 font-medium">يحتاج حمّالين</span>
            </>
          )}
          {listing.originCommune && (
            <>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400" />
                <span>{listing.originCommune}</span>
              </span>
            </>
          )}
        </div>

        {/* Owner + Privacy + Price + Action */}
        <div className="mt-auto pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-1 text-xs font-semibold text-slate-900 truncate">
              <span className="truncate">{listing.ownerName}</span>
              {listing.ownerVerified && (
                <BadgeCheck
                  className="w-4 h-4 text-[#0B6E4F] shrink-0"
                  aria-label="حساب موثق"
                />
              )}
              {listing.ownerVip && (
                <span
                  data-testid="listing-vip-badge"
                  title="شريك VIP معتمد من إدارة Transport Dz"
                  className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-800 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded shrink-0"
                >
                  <Crown className="w-3 h-3 text-amber-600" />
                  <span>VIP</span>
                </span>
              )}
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
              <span className="inline-flex items-center gap-0.5 tabular-nums text-amber-700 font-medium">
                <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                {listing.ownerRating.toFixed(1)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-slate-500">
                <Lock className="w-3 h-3" />
                <span>الهاتف محمي</span>
              </span>
            </div>
          </div>

          <div className="flex flex-col items-end gap-1.5 shrink-0">
            <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
              {formatDzd(listing.suggestedPriceDzd)}
            </span>
            <button
              type="button"
              onClick={() => onSelect(listing)}
              className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-[#0B6E4F] transition-colors whitespace-nowrap"
            >
              {isEmptyReturn ? 'حجز الروتور' : 'تقديم عرض'}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}
