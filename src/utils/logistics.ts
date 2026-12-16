import { getWilayaByCode } from '../data/wilayas';
import { formatArabicCount } from './arabicGrammar';
import {
  Conversation,
  FIELD_LIMITS,
  Listing,
  ListingKind,
  TruckType,
  UserRole,
} from '../types/marketplace';

export interface ListingFilterOptions {
  kind: ListingKind;
  userWilayaCode: string;
  proximityRadiusKm: number | null; // null = all Algeria
  originWilayaCode: string; // '' = any
  destinationWilayaCode: string; // '' = any
  truckType: TruckType | 'all';
  needsLoadersOnly: boolean;
  searchQuery: string;
  includeClosed?: boolean;
}

export interface ListingWithDistance extends Listing {
  distanceFromUserKm: number | null;
  routeDistanceKm: number | null;
}

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function distanceBetweenWilayasKm(
  codeA: string,
  codeB: string
): number | null {
  const a = getWilayaByCode(codeA);
  const b = getWilayaByCode(codeB);
  if (!a || !b) return null;
  if (codeA === codeB) return 0;
  return haversineDistanceKm(a.lat, a.lng, b.lat, b.lng);
}

export function filterAndSortListings(
  listings: Listing[],
  filters: ListingFilterOptions
): ListingWithDistance[] {
  const q = filters.searchQuery.trim().toLowerCase();

  const enriched: ListingWithDistance[] = listings
    .filter((item) => {
      if (item.kind !== filters.kind) return false;
      if (!filters.includeClosed && item.status !== 'open') return false;
      if (
        filters.originWilayaCode &&
        item.originWilayaCode !== filters.originWilayaCode
      ) {
        return false;
      }
      if (
        filters.destinationWilayaCode &&
        item.destinationWilayaCode !== filters.destinationWilayaCode
      ) {
        return false;
      }
      if (filters.truckType !== 'all' && item.truckType !== filters.truckType) {
        return false;
      }
      if (filters.needsLoadersOnly && !item.needsLoaders) {
        return false;
      }
      if (q) {
        const originW = getWilayaByCode(item.originWilayaCode);
        const destW = getWilayaByCode(item.destinationWilayaCode);
        const haystack = [
          item.title,
          item.description,
          item.ownerName,
          item.originCommune || '',
          item.destinationCommune || '',
          originW?.nameAr || '',
          originW?.nameFr || '',
          destW?.nameAr || '',
          destW?.nameFr || '',
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    })
    .map((item) => ({
      ...item,
      distanceFromUserKm: filters.userWilayaCode
        ? distanceBetweenWilayasKm(filters.userWilayaCode, item.originWilayaCode)
        : null,
      routeDistanceKm: distanceBetweenWilayasKm(
        item.originWilayaCode,
        item.destinationWilayaCode
      ),
    }))
    .filter((item) => {
      if (
        filters.proximityRadiusKm !== null &&
        item.distanceFromUserKm !== null
      ) {
        return item.distanceFromUserKm <= filters.proximityRadiusKm;
      }
      return true;
    });

  return enriched.sort((a, b) => {
    if (filters.proximityRadiusKm !== null) {
      const distA = a.distanceFromUserKm ?? Number.MAX_SAFE_INTEGER;
      const distB = b.distanceFromUserKm ?? Number.MAX_SAFE_INTEGER;
      if (distA !== distB) return distA - distB;
    } else {
      const vipDiff = Number(Boolean(b.ownerVip)) - Number(Boolean(a.ownerVip));
      if (vipDiff !== 0) return vipDiff;
    }
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

/**
 * Only drivers (`carrier`) or dual accounts (`both`) can activate/publish «الروتور فارغ».
 * Shippers/companies are blocked from posting in Empty Return so it is never abused to undercut rates.
 */
export function canUserPostEmptyReturn(role: UserRole): boolean {
  return role === 'carrier' || role === 'both';
}

export interface ReturnRouteSearchOptions {
  driverOriginWilayaCode: string;
  driverDestinationWilayaCode: string;
  maxDetourKm: number;
  truckType: TruckType | 'all';
}

export interface ReturnRouteMatch extends ListingWithDistance {
  detourKm: number;
  matchQuality: 'exact' | 'on_route';
}

/**
 * Computes the extra detour distance (km) a returning driver would incur
 * by picking up a freight load on their way from `driverOriginCode` to `driverDestCode`.
 * Returns `0` for an exact same-corridor match and automatically penalizes opposite-direction loads.
 */
export function computeReturnCorridorDetourKm(
  driverOriginCode: string,
  driverDestCode: string,
  loadOriginCode: string,
  loadDestCode: string
): number | null {
  const directKm = distanceBetweenWilayasKm(driverOriginCode, driverDestCode);
  const toPickupKm = distanceBetweenWilayasKm(driverOriginCode, loadOriginCode);
  const loadTripKm = distanceBetweenWilayasKm(loadOriginCode, loadDestCode);
  const dropToHomeKm = distanceBetweenWilayasKm(loadDestCode, driverDestCode);

  if (
    directKm === null ||
    toPickupKm === null ||
    loadTripKm === null ||
    dropToHomeKm === null
  ) {
    return null;
  }

  return Math.max(0, toPickupKm + loadTripKm + dropToHomeKm - directKm);
}

/**
 * Scans open shipper freight requests (`kind === 'freight'`) and returns those
 * lying along the driver's return corridor within `maxDetourKm`, sorted by least detour.
 */
export function findFreightAlongReturnRoute(
  listings: Listing[],
  options: ReturnRouteSearchOptions
): ReturnRouteMatch[] {
  const { driverOriginWilayaCode, driverDestinationWilayaCode, maxDetourKm, truckType } = options;
  if (
    !driverOriginWilayaCode ||
    !driverDestinationWilayaCode ||
    driverOriginWilayaCode === driverDestinationWilayaCode
  ) {
    return [];
  }

  const matches: ReturnRouteMatch[] = [];
  for (const item of listings) {
    if (item.kind !== 'freight' || item.status !== 'open') continue;
    if (truckType !== 'all' && item.truckType !== truckType) continue;

    const detourKm = computeReturnCorridorDetourKm(
      driverOriginWilayaCode,
      driverDestinationWilayaCode,
      item.originWilayaCode,
      item.destinationWilayaCode
    );
    if (detourKm === null || detourKm > maxDetourKm) continue;

    const distanceFromUserKm = distanceBetweenWilayasKm(
      driverOriginWilayaCode,
      item.originWilayaCode
    );
    const routeDistanceKm = distanceBetweenWilayasKm(
      item.originWilayaCode,
      item.destinationWilayaCode
    );

    matches.push({
      ...item,
      distanceFromUserKm,
      routeDistanceKm,
      detourKm,
      matchQuality: detourKm <= 20 ? 'exact' : 'on_route',
    });
  }

  return matches.sort((a, b) => {
    if (a.detourKm !== b.detourKm) return a.detourKm - b.detourKm;
    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

export function getPendingMandatoryRatings(
  conversations: Conversation[],
  currentUserId: string
): Conversation[] {
  return conversations.filter((conv) => {
    if (conv.dealStatus !== 'confirmed') return false;
    if (conv.ownerId === currentUserId && !conv.ownerRated) return true;
    if (conv.bidderId === currentUserId && !conv.bidderRated) return true;
    return false;
  });
}

export function canUserPostOrBid(
  conversations: Conversation[],
  currentUserId: string
): { allowed: boolean; pendingConversation: Conversation | null } {
  const pending = getPendingMandatoryRatings(conversations, currentUserId);
  if (pending.length > 0) {
    return { allowed: false, pendingConversation: pending[0] };
  }
  return { allowed: true, pendingConversation: null };
}

export function computeUpdatedRating(
  currentAvg: number,
  currentCount: number,
  newStars: number
): { ratingAvg: number; ratingCount: number } {
  const clampedStars = Math.max(1, Math.min(5, Math.round(newStars)));
  const safeCount = Math.max(0, Math.floor(currentCount));
  const safeAvg = safeCount === 0 ? 0 : Math.max(0, Math.min(5, currentAvg));
  const nextCount = safeCount + 1;
  const nextAvg = Number(
    ((safeAvg * safeCount + clampedStars) / nextCount).toFixed(1)
  );
  return { ratingAvg: nextAvg, ratingCount: nextCount };
}

export function maskPhoneNumber(phone: string): string {
  const cleaned = phone.replace(/\s+/g, '');
  if (cleaned.length < 6) return '•••• •• ••';
  const start = cleaned.slice(0, 4);
  const end = cleaned.slice(-2);
  return `${start} •• •• ${end}`;
}

export function formatDzd(amount?: number | null): string {
  if (!amount || amount <= 0) return 'السعر للاتفاق';
  return `${new Intl.NumberFormat('en-US').format(Math.round(amount))} دج`;
}

export interface ListingDraftInput {
  kind: ListingKind;
  title: string;
  description: string;
  originWilayaCode: string;
  originCommune?: string;
  destinationWilayaCode: string;
  destinationCommune?: string;
  truckType: TruckType;
  weightTons: number;
  needsLoaders: boolean;
  suggestedPriceDzd?: number;
  departureDate: string;
}

export function validateListingInput(
  input: ListingDraftInput
): { valid: boolean; error?: string } {
  const title = input.title.trim();
  const description = input.description.trim();

  if (title.length < FIELD_LIMITS.TITLE_MIN || title.length > FIELD_LIMITS.TITLE_MAX) {
    return {
      valid: false,
      error: `العنوان يجب أن يكون بين ${FIELD_LIMITS.TITLE_MIN} و ${FIELD_LIMITS.TITLE_MAX} حرفاً.`,
    };
  }
  if (
    description.length < FIELD_LIMITS.DESCRIPTION_MIN ||
    description.length > FIELD_LIMITS.DESCRIPTION_MAX
  ) {
    return {
      valid: false,
      error: `التفاصيل يجب أن تكون بين ${FIELD_LIMITS.DESCRIPTION_MIN} و ${FIELD_LIMITS.DESCRIPTION_MAX} حرفاً.`,
    };
  }
  if (!getWilayaByCode(input.originWilayaCode)) {
    return { valid: false, error: 'يرجى اختيار ولاية الانطلاق.' };
  }
  if (!getWilayaByCode(input.destinationWilayaCode)) {
    return { valid: false, error: 'يرجى اختيار ولاية الوصول.' };
  }
  if (!Number.isFinite(input.weightTons) || input.weightTons <= 0 || input.weightTons > 100) {
    return { valid: false, error: 'الوزن أو الحمولة يجب أن تكون بين 0.1 و 100 طن.' };
  }
  if (!input.departureDate || input.departureDate.trim().length < 4) {
    return { valid: false, error: 'يرجى تحديد تاريخ الانطلاق.' };
  }
  if (
    input.suggestedPriceDzd !== undefined &&
    input.suggestedPriceDzd !== 0 &&
    (input.suggestedPriceDzd < 500 || input.suggestedPriceDzd > 5000000)
  ) {
    return { valid: false, error: 'السعر المقترح يجب أن يكون منطقياً بالدينار الجزائري.' };
  }
  return { valid: true };
}

export function validateOfferInput(
  proposedPriceDzd: number,
  availabilityNote: string
): { valid: boolean; error?: string } {
  if (!Number.isFinite(proposedPriceDzd) || proposedPriceDzd < 500 || proposedPriceDzd > 5000000) {
    return { valid: false, error: 'يرجى إدخال سعر مقترح صالح (مثلاً 15000 دج).' };
  }
  if (availabilityNote.trim().length > FIELD_LIMITS.NOTE_MAX) {
    return {
      valid: false,
      error: `الملاحظة يجب ألا تتجاوز ${FIELD_LIMITS.NOTE_MAX} حرفاً.`,
    };
  }
  return { valid: true };
}

export function validateRatingInput(
  stars: number,
  comment: string
): { valid: boolean; error?: string } {
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    return { valid: false, error: 'يرجى اختيار تقييم بين 1 و 5 نجوم.' };
  }
  const trimmed = comment.trim();
  if (trimmed.length < FIELD_LIMITS.COMMENT_MIN || trimmed.length > FIELD_LIMITS.COMMENT_MAX) {
    return {
      valid: false,
      error: `يرجى كتابة تعليق صادق (${FIELD_LIMITS.COMMENT_MIN} إلى ${FIELD_LIMITS.COMMENT_MAX} حرفاً).`,
    };
  }
  return { valid: true };
}

export function validatePhoneInput(phone: string): boolean {
  return FIELD_LIMITS.PHONE_REGEX.test(phone.trim());
}

export function formatRelativeArabicTime(isoDate: string, nowMs = Date.now()): string {
  const diffMs = Math.max(0, nowMs - new Date(isoDate).getTime());
  const mins = Math.floor(diffMs / 60000);
  if (mins < 2) return 'الآن';
  if (mins < 60) return `منذ ${formatArabicCount(mins, 'minute')}`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `منذ ${formatArabicCount(hours, 'hour')}`;
  const days = Math.floor(hours / 24);
  if (days === 1) return 'أمس';
  return `منذ ${formatArabicCount(days, 'day')}`;
}
