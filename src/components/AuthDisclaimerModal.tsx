import { useState } from 'react';
import { LogIn, ShieldCheck, X } from 'lucide-react';

interface AuthDisclaimerModalProps {
  loading: boolean;
  error: string | null;
  onClose: () => void;
  onConfirmGoogleLogin: () => Promise<boolean>;
  onProceedToAutoKyc?: () => void;
  onOpenLegalModal?: (tab: 'privacy_18_07' | 'terms_algeria') => void;
}

export function AuthDisclaimerModal({
  loading,
  error,
  onClose,
  onConfirmGoogleLogin,
  onProceedToAutoKyc,
  onOpenLegalModal,
}: AuthDisclaimerModalProps) {
  const [accepted, setAccepted] = useState(false);

  async function handleLogin() {
    if (!accepted) return;
    const ok = await onConfirmGoogleLogin();
    if (ok) {
      onClose();
      onProceedToAutoKyc?.();
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
    >
      <div className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
          <h2 id="auth-modal-title" className="font-display text-lg font-bold text-slate-900">
            تسجيل الدخول والتوثيق الأولي في Transport Dz
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق نافذة تسجيل الدخول"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 text-sm text-slate-700 leading-relaxed">
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <ShieldCheck className="w-5 h-5 text-[#0B6E4F]" />
              <span>التحقق الأولي والالتزام بالتشريع الجزائري</span>
            </div>
            <ul className="list-disc pr-5 space-y-1.5 text-xs text-slate-600">
              <li>
                <strong>توثيق تلقائي في البداية:</strong> نتحقق آلياً من هويتك عبر{' '}
                <strong>بطاقة التعريف الوطنية (CNI)</strong>، وبالنسبة للسائقين نضيف التحقق
                التلقائي من <strong>البطاقة الرمادية للشاحنة (الكارت غريز)</strong>.
              </li>
              <li>
                <strong>الصفة القانونية (القانون 18-05):</strong> نحن في{' '}
                <strong>Transport Dz</strong> نعمل كوسيط تقني ومنصة إعلانات فقط؛ لا نتدخل في السعر
                أو الدفع، ولا نضمن البضائع أو المركبات.
              </li>
              <li>
                <strong>حماية البيانات (القانون 18-07 — ANPDP):</strong> نعزل بيانات الاتصال بسرية
                تامة، ولا نخزّن صور الوثائق بعد الفحص التلقائي، ويلتزم المستخدم بقانون النقل البري
                01-13 وقانون مكافحة الجرائم المعلوماتية 09-04.
              </li>
            </ul>
            {onOpenLegalModal && (
              <div className="pt-1 flex flex-wrap items-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => onOpenLegalModal('privacy_18_07')}
                  className="font-semibold text-[#0B6E4F] hover:underline"
                >
                  قراءة سياسة حماية البيانات (18-07)
                </button>
                <span className="text-slate-300">|</span>
                <button
                  type="button"
                  onClick={() => onOpenLegalModal('terms_algeria')}
                  className="font-semibold text-[#0B6E4F] hover:underline"
                >
                  قراءة بنود الوساطة القانونية الكاملة
                </button>
              </div>
            )}
          </div>

          <label className="flex items-start gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
              className="mt-1 w-4 h-4 accent-[#0B6E4F]"
            />
            <span className="text-xs font-semibold text-slate-800 leading-relaxed">
              أقرّ وأوافق بصراحة (المادة 07 من القانون 18-07) على شروط الاستخدام وإخلاء المسؤولية
              وسياسة حماية المعطيات وإتمام التوثيق التلقائي ببطاقة التعريف (والكارت غريز للسائقين).
            </span>
          </label>

          {error && (
            <p role="alert" className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5">
              {error}
            </p>
          )}

          <div className="flex flex-col gap-2.5">
            <button
              type="button"
              disabled={!accepted || loading}
              onClick={() => void handleLogin()}
              className="w-full min-h-[46px] px-5 py-2.5 rounded-lg bg-[#0B6E4F] text-white text-sm font-semibold hover:bg-[#09583F] disabled:opacity-50 inline-flex items-center justify-center gap-2 transition-colors"
            >
              <LogIn className="w-4 h-4" />
              <span>{loading ? 'جاري الاتصال بحساب Google...' : 'الدخول عبر Google والانتقال للتوثيق التلقائي'}</span>
            </button>
            {onProceedToAutoKyc && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onProceedToAutoKyc();
                }}
                className="w-full min-h-[42px] px-4 py-2 rounded-lg border border-slate-300 text-slate-800 text-xs font-semibold hover:bg-slate-50"
              >
                تجربة التوثيق التلقائي الآن (بطاقة التعريف + الكارت غريز)
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
