/**
 * Marketplace Hero & Empty-Return Section Banner (`MarketplaceHero`)
 * Cleanly separated from App.tsx so marketing copy and CTAs are easy to iterate on independently.
 */
import { useState } from 'react';
import { Lock, LogIn, ShieldCheck, Star, Truck } from 'lucide-react';
import { formatWilayaLabel } from '../../data/wilayas';
import { formatArabicCount } from '../../utils/arabicGrammar';
import { VehicleBrandStamp } from '../brand/BrandLogo';

const HERO_IMAGE = '/src/assets/images/hero_transport_dz_1797449648119.jpg';

interface MarketplaceHeroProps {
  mode: 'freight' | 'empty_return';
  currentWilayaCode: string;
  nearbyCount: number;
  isCloudMode: boolean;
  onOpenPostModal: () => void;
  onSwitchToEmptyReturn: () => void;
  onOpenAuthModal: () => void;
}

export function MarketplaceHero({
  mode,
  currentWilayaCode,
  nearbyCount,
  isCloudMode,
  onOpenPostModal,
  onSwitchToEmptyReturn,
  onOpenAuthModal,
}: MarketplaceHeroProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  if (mode === 'empty_return') {
    return (
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-semibold text-amber-700">
            قسم الروطور فارغ (Retour à vide)
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
            شاحنات عائدة فارغة بأسعار مخفضة عبر الولايات
          </h1>
          <p className="text-sm text-slate-600">
            وفر حتى 40% من تكلفة الشحن عبر حجز شاحنة عائدة فارغة في نفس اتجاه بضاعتك، أو انشر رحلة
            رجوعك لتحويل الكيلومترات الفارغة إلى دخل مضمون.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenPostModal}
          className="min-h-[44px] px-5 py-2.5 rounded-lg bg-amber-600 text-white text-sm font-semibold hover:bg-amber-700 transition-colors whitespace-nowrap"
        >
          أعلن عن روطور فارغ
        </button>
      </section>
    );
  }

  return (
    <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
      <div className="lg:col-span-7 p-5 sm:p-8 lg:p-10 flex flex-col justify-between gap-5 sm:gap-6">
        <div className="space-y-3 sm:space-y-4">
          <p className="text-xs font-semibold text-[#0B6E4F]">
            الجزائر · 58 ولاية · وساطة تقنية مباشرة بدون عمولة
          </p>
          <h1
            className="font-display text-2xl sm:text-4xl font-extrabold text-slate-900 leading-tight max-w-xl"
            style={{ textWrap: 'balance' }}
          >
            اربط بضاعتك بأقرب شاحنة عبر التراب الوطني بكل أمان
          </h1>
          <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
            انشر طلب نقل بضاعتك أو رحلة «الروطور فارغ» ليصل فوراً للسائقين والتجار القريبين من
            ولايتك. تفاوض داخل دردشة محمية دون كشف رقمك إلا بموافقتك، مع نظام تقييم إجباري يرفع
            المصداقية.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 pt-1">
          <button
            type="button"
            onClick={onOpenPostModal}
            className="w-full sm:w-auto min-h-[46px] px-6 py-2.5 rounded-lg bg-[#0B6E4F] text-white text-sm font-semibold hover:bg-[#09583F] transition-colors whitespace-nowrap"
          >
            نشر طلب بضاعة أو روطور فارغ
          </button>
          <button
            type="button"
            onClick={onSwitchToEmptyReturn}
            className="w-full sm:w-auto min-h-[46px] px-5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:border-slate-400 transition-colors whitespace-nowrap"
          >
            تصفح رحلات الروطور فارغ
          </button>
          {!isCloudMode && (
            <button
              type="button"
              onClick={onOpenAuthModal}
              className="w-full sm:w-auto min-h-[44px] px-3 py-2 text-sm font-semibold text-[#0B6E4F] hover:underline inline-flex items-center justify-center sm:justify-start gap-1.5 whitespace-nowrap"
            >
              <LogIn className="w-4 h-4" />
              <span>دخول بحساب Google</span>
            </button>
          )}
        </div>

        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5 text-[#0B6E4F]" />
            إخفاء رقم الهاتف افتراضياً (القانون 18-07)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Star className="w-3.5 h-3.5 text-amber-600" />
            تقييم إجباري بعد كل اتفاق مؤكد
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-[#0B6E4F]" />
            نعمل كوسيط تقني فقط — لا نتدخل في الأسعار أو الدفع
          </span>
        </div>
      </div>

      <div className="lg:col-span-5 relative min-h-[168px] sm:min-h-[220px] lg:min-h-full bg-slate-900">
        {!heroImgFailed ? (
          <img
            src={HERO_IMAGE}
            alt="شاحنة نقل بضائع على الطريق السيار الوطني في الجزائر"
            referrerPolicy="no-referrer"
            onError={() => setHeroImgFailed(true)}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-slate-300 p-8">
            <Truck className="w-12 h-12 mb-3 opacity-80" />
            <span className="font-display text-lg font-bold">Transport Dz</span>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/15 to-transparent" />
        <VehicleBrandStamp className="absolute top-3.5 left-3.5" />
        <div className="absolute bottom-4 right-4 left-4 text-white flex items-center justify-between gap-3 text-xs">
          <span>تغطية جغرافية دقيقة لـ 58 ولاية</span>
          <span className="font-mono tabular-nums text-emerald-200 font-semibold">
            {formatArabicCount(nearbyCount, 'nearby_listing')} من {formatWilayaLabel(currentWilayaCode)}
          </span>
        </div>
      </div>
    </section>
  );
}
