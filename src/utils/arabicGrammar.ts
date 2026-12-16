/**
 * Arabic Grammar & Pluralization Utilities (`العدد والمعدود`)
 *
 * Ensures grammatically accurate Arabic phrasing across all numeric counters,
 * tonnage labels, and relative timestamps in Transport Dz.
 */

export type ArabicCountNoun =
  | 'listing'
  | 'nearby_listing'
  | 'offer'
  | 'rating'
  | 'trip'
  | 'report'
  | 'member'
  | 'minute'
  | 'hour'
  | 'day';

interface NounForms {
  zero: string;
  one: string;
  two: string;
  few: string; // 3 - 10 (جمع مجرور)
  many: string; // 11 - 99 (مفرد منصوب)
  hundredPlus: string; // 100, 200, ... (مفرد مجرور)
}

const NOUN_FORMS: Record<ArabicCountNoun, NounForms> = {
  listing: {
    zero: 'لا توجد إعلانات',
    one: 'إعلان واحد',
    two: 'إعلانان',
    few: 'إعلانات',
    many: 'إعلاناً',
    hundredPlus: 'إعلان',
  },
  nearby_listing: {
    zero: 'لا توجد إعلانات قريبة',
    one: 'إعلان واحد قريب',
    two: 'إعلانان قريبان',
    few: 'إعلانات قريبة',
    many: 'إعلاناً قريباً',
    hundredPlus: 'إعلان قريب',
  },
  offer: {
    zero: 'لا توجد عروض خاصة بعد',
    one: 'عرض خاص واحد مقدم',
    two: 'عرضان خاصان مقدمان',
    few: 'عروض خاصة مقدمة',
    many: 'عرضاً خاصاً مقدماً',
    hundredPlus: 'عرض خاص مقدم',
  },
  rating: {
    zero: 'لا توجد تقييمات بعد',
    one: 'تقييم واحد',
    two: 'تقييمان',
    few: 'تقييمات',
    many: 'تقييماً',
    hundredPlus: 'تقييم',
  },
  trip: {
    zero: '0 رحلات',
    one: 'رحلة واحدة',
    two: 'رحلتان',
    few: 'رحلات',
    many: 'رحلة',
    hundredPlus: 'رحلة',
  },
  report: {
    zero: 'لا توجد تبليغات',
    one: 'تبليغ واحد',
    two: 'تبليغان',
    few: 'تبليغات',
    many: 'تبليغاً',
    hundredPlus: 'تبليغ',
  },
  member: {
    zero: 'لا يوجد أعضاء',
    one: 'عضو واحد',
    two: 'عضوان',
    few: 'أعضاء',
    many: 'عضواً',
    hundredPlus: 'عضو',
  },
  minute: {
    zero: 'الآن',
    one: 'دقيقة واحدة',
    two: 'دقيقتين',
    few: 'دقائق',
    many: 'دقيقة',
    hundredPlus: 'دقيقة',
  },
  hour: {
    zero: 'الآن',
    one: 'ساعة واحدة',
    two: 'ساعتين',
    few: 'ساعات',
    many: 'ساعة',
    hundredPlus: 'ساعة',
  },
  day: {
    zero: 'اليوم',
    one: 'يوم واحد',
    two: 'يومين',
    few: 'أيام',
    many: 'يوماً',
    hundredPlus: 'يوم',
  },
};

export function formatArabicCount(count: number, noun: ArabicCountNoun): string {
  const n = Math.max(0, Math.floor(count));
  const forms = NOUN_FORMS[noun];

  if (n === 0) return forms.zero;
  if (n === 1) return forms.one;
  if (n === 2) return forms.two;

  const mod100 = n % 100;
  if (mod100 >= 3 && mod100 <= 10) {
    return `${n} ${forms.few}`;
  }
  if (mod100 >= 11 && mod100 <= 99) {
    return `${n} ${forms.many}`;
  }
  return `${n} ${forms.hundredPlus}`;
}

export function formatArabicTons(weightTons: number): string {
  if (!Number.isFinite(weightTons) || weightTons <= 0) {
    return '0 طن';
  }
  if (!Number.isInteger(weightTons)) {
    return `${weightTons} طن`;
  }
  if (weightTons === 1) return 'طن واحد';
  if (weightTons === 2) return 'طنان';

  const mod100 = weightTons % 100;
  if (mod100 >= 3 && mod100 <= 10) {
    return `${weightTons} أطنان`;
  }
  if (mod100 >= 11 && mod100 <= 99) {
    return `${weightTons} طناً`;
  }
  return `${weightTons} طن`;
}
