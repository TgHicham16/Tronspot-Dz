/**
 * Editable Site Copy & Content Defaults (`siteContent.ts`)
 *
 * Centralizes all director-editable Arabic marketing, hero, empty-return,
 * and intermediary disclaimer strings so the Admin Content Panel can update
 * every headline and notice live without touching code.
 */
import { SiteContentSettings } from '../types/marketplace';

export const DEFAULT_SITE_CONTENT: SiteContentSettings = {
  heroEyebrow: 'الجزائر · 58 ولاية · وساطة تقنية مباشرة بدون عمولة',
  heroTitle: 'أرسل بضاعتك مع أقرب شاحنة إلى كامل ربوع الوطن بكل أمان',
  heroDescription:
    'انشر طلب نقل بضاعتك ليصل فوراً للسائقين القريبين من ولايتك، أو فعّل وضع «الروتور فارغ» كسائق لاقتناص الشحنات المتاحة على طريق عودتك. تفاوض داخل دردشة محمية دون كشف رقمك إلا بموافقتك.',
  heroPrimaryCta: 'نشر طلب نقل بضاعة',
  heroSecondaryCta: 'وضع الروتور فارغ للسائقين',
  heroTrustBadge1: 'إخفاء رقم الهاتف افتراضياً (القانون 18-07)',
  heroTrustBadge2: 'تقييم إجباري بعد كل اتفاق مؤكد',
  heroTrustBadge3: 'نعمل كوسيط تقني فقط — لا نتدخل في الأسعار أو الدفع',
  heroImageCaption: 'تغطية جغرافية دقيقة لـ 58 ولاية',
  emptyReturnEyebrow: 'ميزة حصرية للسائقين · الروتور فارغ (Retour à vide)',
  emptyReturnTitle: 'فعّل وضع «الروتور فارغ» واقتنص الشحنات على طريق عودتك',
  emptyReturnDescription:
    'صمّمنا هذه الميزة خصيصاً للسائقين لحماية أسعار النقل ومنع استغلالها من الشركات: حدّد مسار عودتك لتظهر لك تلقائياً البضائع المتوفرة على طريقك وتتفاوض عليها بسرية، أو أعلن عن رحلة رجوعك كسائق فقط.',
  emptyReturnCta: 'أعلن عن روتور فارغ (للسائقين)',
  feedFreightHeading: 'طلبات نقل البضائع المفتوحة',
  feedEmptyReturnHeading: 'رحلات الروتور فارغ المعلنة من السائقين',
  onboardingKycText:
    'توثيق الحساب في البداية: نتحقّق تلقائياً عبر بطاقة التعريف الوطنية (والكارت غريز للسائقين) لتفعيل شارة «حساب موثّق».',
  footerDisclaimer:
    'نعمل كمنصة إعلانات ووساطة تقنية لنقل البضائع عبر 58 ولاية — لا نتدخل في الأسعار أو الدفع ولا نضمن البضائع (القانون 18-05 والقانون 18-07).',
  listingDisclaimer:
    'نحن في Transport Dz نعمل كمنصة وساطة تقنية فقط؛ لا نتدخل في التسعير أو الدفع ولا نضمن البضاعة. يمكنك مشاركة رقم الهاتف داخل المحادثة بعد التفاهم المبدئي.',
};

export const SITE_CONTENT_LIMITS: Record<keyof SiteContentSettings, number> = {
  heroEyebrow: 120,
  heroTitle: 140,
  heroDescription: 360,
  heroPrimaryCta: 60,
  heroSecondaryCta: 60,
  heroTrustBadge1: 90,
  heroTrustBadge2: 90,
  heroTrustBadge3: 110,
  heroImageCaption: 80,
  emptyReturnEyebrow: 90,
  emptyReturnTitle: 140,
  emptyReturnDescription: 320,
  emptyReturnCta: 60,
  feedFreightHeading: 90,
  feedEmptyReturnHeading: 90,
  onboardingKycText: 220,
  footerDisclaimer: 280,
  listingDisclaimer: 320,
};

/**
 * Safely merges partial/stored site content with defaults and enforces length bounds.
 */
export function mergeSiteContent(
  incoming?: Partial<Record<keyof SiteContentSettings, unknown>> | null
): SiteContentSettings {
  const merged = { ...DEFAULT_SITE_CONTENT };
  if (!incoming || typeof incoming !== 'object') {
    return merged;
  }

  (Object.keys(DEFAULT_SITE_CONTENT) as (keyof SiteContentSettings)[]).forEach((key) => {
    const raw = incoming[key];
    if (typeof raw === 'string') {
      const normalized = raw.replace(/روطور/g, 'روتور').trim().slice(0, SITE_CONTENT_LIMITS[key]);
      if (normalized.length > 0) {
        merged[key] = normalized;
      }
    }
  });

  return merged;
}
