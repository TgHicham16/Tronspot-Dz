/**
 * VIP Distinction Info Modal (`VipBetaModal.tsx`)
 *
 * Explains the 3 trust & membership pillars in Transport Dz:
 * 1. Document Verification (CNI + Carte Grise) -> Merit only, never sold
 * 2. Customer Star Ratings -> Earned from confirmed deals only, never sold
 * 3. VIP Distinction -> Granted EXCLUSIVELY by the Founder / Director from the Admin Dashboard
 *    (never self-activated by users; planned optional paid tier after ≥2 months).
 */
import { BadgeCheck, CheckCircle2, Crown, Lock, ShieldCheck, Star, X } from 'lucide-react';
import { VipStatus } from '../types/marketplace';

interface VipBetaModalProps {
  vipStatus?: VipStatus;
  onClose: () => void;
}

export function VipBetaModal({ vipStatus = 'none', onClose }: VipBetaModalProps) {
  const isVipActive = vipStatus === 'active';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="vip-beta-modal-title"
      className="fixed inset-0 z-50 bg-slate-950/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div
        data-testid="vip-beta-modal"
        className="bg-white w-full sm:max-w-xl max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl border border-slate-200 shadow-xl"
      >
        <div className="sticky top-0 bg-white border-b border-slate-200 px-5 py-4 flex items-center justify-between gap-4 z-10">
          <div className="flex items-center gap-2">
            <Crown className="w-5 h-5 text-amber-600 shrink-0" />
            <h2
              id="vip-beta-modal-title"
              className="font-display text-base sm:text-lg font-extrabold text-slate-900"
            >
              عضوية VIP — تُمنح حصرياً من إدارة Transport Dz
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="w-9 h-9 rounded-lg text-slate-500 hover:bg-slate-100 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {/* Current Account VIP Status */}
          <div
            data-testid="vip-modal-status-box"
            className={`p-4 rounded-xl border space-y-1.5 ${
              isVipActive
                ? 'bg-emerald-50 border-emerald-200'
                : 'bg-amber-50 border-amber-200'
            }`}
          >
            <div
              className={`flex items-center gap-1.5 text-xs font-extrabold ${
                isVipActive ? 'text-[#0B6E4F]' : 'text-amber-900'
              }`}
            >
              {isVipActive ? (
                <Crown className="w-4 h-4 text-amber-600 shrink-0" />
              ) : (
                <Lock className="w-4 h-4 text-amber-700 shrink-0" />
              )}
              <span>
                {isVipActive
                  ? 'حالة حسابك: شريك VIP مُفعّل من طرف المدير العام'
                  : 'حالة حسابك: غير مفعّل — التفعيل حصري من المدير العام فقط'}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              لا يمكن تفعيل شارة <strong>VIP</strong> ذاتياً من المستخدمين؛ بل يمنحها{' '}
              <strong>المدير العام لـ Transport Dz حصرياً</strong> من لوحة التحكم للحسابات
              المختارة خلال المرحلة الحالية (نسخة BETA)، مع خطط اشتراك مدفوعة مستقبلية بعد شهرين
              على الأقل.
            </p>
          </div>

          {/* Clear 3-Pillar Distinction */}
          <div className="space-y-2.5">
            <h3 className="font-display text-sm font-bold text-slate-900">
              الفرق بين التوثيق، نجوم التقييم، وعضوية VIP:
            </h3>
            <div className="grid grid-cols-1 gap-2.5 text-xs">
              <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 flex items-start gap-2.5">
                <BadgeCheck className="w-4 h-4 text-[#0B6E4F] shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-slate-900">1. شارة «حساب موثّق» (عبر الوثائق فقط)</p>
                  <p className="text-slate-600 mt-0.5">
                    تُمنح فقط عبر التحقق التلقائي ببطاقة التعريف الوطنية والكارت غريز للسائقين.
                  </p>
                </div>
              </div>
              <div className="p-3 rounded-lg border border-slate-200 bg-slate-50/70 flex items-start gap-2.5">
                <Star className="w-4 h-4 text-amber-500 fill-amber-500 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-slate-900">2. نجوم التقييم ★ (من آراء الزبائن فقط)</p>
                  <p className="text-slate-600 mt-0.5">
                    تُحتسب حصرياً من تقييمات الزبائن والسائقين بعد الاتفاقات المؤكدة فقط.
                  </p>
                </div>
              </div>
              <div className="p-3 rounded-lg border border-amber-200 bg-amber-50/50 flex items-start gap-2.5">
                <Crown className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold text-amber-950">3. شارة VIP (بقرار حصري من الإدارة)</p>
                  <p className="text-amber-900/85 mt-0.5">
                    تُمنح مباشرة من المدير العام للشركاء النشطين والمستودعات الكبرى: أولوية الظهور
                    في القوائم، تمييز ذهبي للإعلانات، ودعم مخصّص.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* VIP Benefits */}
          <div className="space-y-2">
            <h3 className="font-display text-sm font-bold text-slate-900">
              مزايا الحسابات الحاصلة على شارة VIP:
            </h3>
            <ul className="space-y-1.5 text-xs text-slate-700">
              {[
                'أولوية ظهور الإعلانات في أعلى قائمة البضائع والروتور فارغ مع شارة VIP الذهبية.',
                'تمييز واضح للملف الشخصي وبطاقات الإعلانات كشريك معتمد لدى Transport Dz.',
                'منح وسحب الشارة يتم حصرياً عبر لوحة المدير العام مع توثيق كامل في السجل الإداري.',
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0B6E4F] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1.5 text-[11px] text-slate-500">
              <ShieldCheck className="w-4 h-4 text-[#0B6E4F]" />
              <span>تفعيل VIP محصور بالمدير العام فقط عبر لوحة الإدارة</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-5 py-2 rounded-lg bg-slate-900 text-white text-xs sm:text-sm font-bold hover:bg-slate-800 transition-colors"
            >
              فهمت، إغلاق
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
