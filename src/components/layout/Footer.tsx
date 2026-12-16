/**
 * Application Footer (`Footer`)
 * Displays intermediary disclaimer and links directly to the Algerian Law 18-07 Compliance Center.
 */
import { LegalModalTab } from '../legal/LegalComplianceModal';
import { BrandLogo } from '../brand/BrandLogo';

interface FooterProps {
  footerDisclaimer?: string;
  onOpenLegalModal: (tab: LegalModalTab) => void;
}

export function Footer({ footerDisclaimer, onOpenLegalModal }: FooterProps) {
  return (
    <footer className="mt-12 border-t border-slate-200 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500">
        <div className="space-y-1.5">
          <BrandLogo size="sm" showSubtitle={false} />
          <p data-testid="footer-disclaimer-text">
            {footerDisclaimer ||
              'نعمل كمنصة إعلانات ووساطة تقنية لنقل البضائع عبر 58 ولاية — لا نتدخل في الأسعار أو الدفع ولا نضمن البضائع (القانون 18-05 والقانون 18-07).'}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            data-testid="footer-terms-btn"
            onClick={() => onOpenLegalModal('terms_algeria')}
            className="hover:text-slate-900 underline-offset-4 hover:underline font-medium"
          >
            شروط الاستخدام وإخلاء المسؤولية
          </button>
          <button
            type="button"
            data-testid="footer-law-18-07-btn"
            onClick={() => onOpenLegalModal('privacy_18_07')}
            className="hover:text-slate-900 underline-offset-4 hover:underline font-medium"
          >
            حماية البيانات (القانون 18-07)
          </button>
          <button
            type="button"
            onClick={() => onOpenLegalModal('user_rights')}
            className="hover:text-slate-900 underline-offset-4 hover:underline font-medium"
          >
            حقوقك وتصدير بياناتك
          </button>
        </div>
      </div>
    </footer>
  );
}
