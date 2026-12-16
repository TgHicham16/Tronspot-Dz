/**
 * Algerian Legal & Law 18-07 Data Protection Center Modal (`LegalComplianceModal`)
 *
 * Provides full transparent clauses required under Algerian Law (18-07, 18-05, 01-13, 09-04)
 * plus interactive user data rights (Article 34 JSON export of personal data).
 */
import { useState } from 'react';
import {
  CheckCircle2,
  Download,
  FileText,
  Lock,
  Scale,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  ALGERIAN_TERMS_AND_INTERMEDIARY_ARTICLES,
  LAW_18_07_DATA_PROTECTION_ARTICLES,
  LEGAL_POLICY_VERSION,
} from '../../data/algerianLegalClauses';
import { formatWilayaLabel } from '../../data/wilayas';
import { UserPrivateContact, UserPublicProfile } from '../../types/marketplace';

export type LegalModalTab = 'privacy_18_07' | 'terms_algeria' | 'user_rights';

interface LegalComplianceModalProps {
  initialTab?: LegalModalTab;
  profile: UserPublicProfile;
  privateContact: UserPrivateContact;
  onClose: () => void;
  onNavigateToProfile?: () => void;
}

export function LegalComplianceModal({
  initialTab = 'privacy_18_07',
  profile,
  privateContact,
  onClose,
  onNavigateToProfile,
}: LegalComplianceModalProps) {
  const [activeTab, setActiveTab] = useState<LegalModalTab>(initialTab);
  const [exportDone, setExportDone] = useState(false);

  function handleExportPersonalData() {
    const exportPayload = {
      platform: 'Transport Dz',
      legalBasis: 'المادة 34 من القانون الجزائري رقم 18-07 (حق الولوج إلى المعطيات الشخصية)',
      policyVersion: LEGAL_POLICY_VERSION,
      exportedAt: new Date().toISOString(),
      publicProfile: {
        uid: profile.uid,
        displayName: profile.displayName,
        role: profile.role,
        currentWilaya: formatWilayaLabel(profile.currentWilayaCode),
        truckType: profile.truckType || null,
        truckCapacityTons: profile.truckCapacityTons ?? null,
        truckPlatePrefix: profile.truckPlatePrefix || null,
        isVerified: profile.isVerified,
        verificationStatus: profile.verificationStatus,
        verificationMethod: profile.verificationMethod || null,
        disclaimerAccepted: profile.disclaimerAccepted,
        createdAt: profile.createdAt,
      },
      privateContactProtected: {
        phone: privateContact.phone,
        email: privateContact.email || '',
        maskedDocumentReference: privateContact.idDocReference || '',
        storedDocumentPhotos: 'NONE — Zero-Retention (لا نخزّن صور الوثائق)',
      },
    };

    const blob = new Blob([JSON.stringify(exportPayload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `transport-dz-personal-data-${profile.uid.slice(0, 8)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setExportDone(true);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      className="fixed inset-0 z-50 bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto"
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-3xl my-6 shadow-xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5">
            <Scale className="w-5 h-5 text-[#0B6E4F] shrink-0" />
            <div>
              <h2 id="legal-modal-title" className="font-display text-lg font-bold text-slate-900">
                الإطار القانوني وحماية البيانات — القانون الجزائري
              </h2>
              <p className="text-xs text-slate-500">
                النسخة القانونية {LEGAL_POLICY_VERSION} · مطابق للقوانين 18-07، 18-05، 01-13 و09-04
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق"
            className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="px-5 pt-3 pb-2 border-b border-slate-100 bg-slate-50/70 flex items-center gap-2 overflow-x-auto shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('privacy_18_07')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              activeTab === 'privacy_18_07'
                ? 'bg-[#0B6E4F] text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <Lock className="w-3.5 h-3.5" />
            <span>حماية البيانات (القانون 18-07)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('terms_algeria')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              activeTab === 'terms_algeria'
                ? 'bg-[#0B6E4F] text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            <span>شروط الوساطة وإخلاء المسؤولية</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('user_rights')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
              activeTab === 'user_rights'
                ? 'bg-[#0B6E4F] text-white'
                : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>حقوقك وتصدير بياناتك</span>
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1">
          {activeTab === 'privacy_18_07' && (
            <div className="space-y-4" data-testid="legal-privacy-section">
              <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 text-xs text-emerald-950 leading-relaxed space-y-1">
                <p className="font-bold">
                  التزامنا في Transport Dz بالقانون الجزائري رقم 18-07 المؤرخ في 10 جوان 2018 (ANPDP)
                </p>
                <p>
                  صمّمنا المنصة وفق مبدأ «الخصوصية بالتصميم»: نعزل أرقام الهواتف ونخفيها افتراضياً،
                  ونفحص صور بطاقة التعريف الوطنية والكارت غريز آلياً في الذاكرة المؤقتة دون تخزينها
                  أو كشفها للغير.
                </p>
              </div>

              <div className="space-y-3">
                {LAW_18_07_DATA_PROTECTION_ARTICLES.map((art) => (
                  <article
                    key={art.id}
                    className="border border-slate-200 rounded-xl p-4 space-y-2 bg-white"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-900">
                        <span className="text-[#0B6E4F] ml-1.5">{art.articleNumber}:</span>
                        {art.titleAr}
                      </h3>
                      <span className="text-[11px] font-medium text-slate-500">
                        {art.legalBasisAr}
                      </span>
                    </div>
                    <div className="space-y-1.5 text-xs text-slate-700 leading-relaxed">
                      {art.bodyAr.map((p, idx) => (
                        <p key={idx}>{p}</p>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'terms_algeria' && (
            <div className="space-y-4" data-testid="legal-terms-section">
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 leading-relaxed space-y-1">
                <p className="font-bold">
                  تنبيه قانوني جوهري: نحن في Transport Dz نعمل كوسيط تقني فقط (القانون 18-05 والقانون المدني)
                </p>
                <p>
                  لا نتدخل في تسعير الرحلات ولا في تحصيل الأموال ولا نقدم أي ضمان مالي أو تأميني
                  على البضائع أو الشاحنات. يتم الاتفاق والدفع والتسليم مباشرة بين الطرفين.
                </p>
              </div>

              <div className="space-y-3">
                {ALGERIAN_TERMS_AND_INTERMEDIARY_ARTICLES.map((art) => (
                  <article
                    key={art.id}
                    className="border border-slate-200 rounded-xl p-4 space-y-2 bg-white"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-900">
                        <span className="text-[#0B6E4F] ml-1.5">{art.articleNumber}:</span>
                        {art.titleAr}
                      </h3>
                      <span className="text-[11px] font-medium text-slate-500">
                        {art.legalBasisAr}
                      </span>
                    </div>
                    <div className="space-y-1.5 text-xs text-slate-700 leading-relaxed">
                      {art.bodyAr.map((p, idx) => (
                        <p key={idx}>{p}</p>
                      ))}
                    </div>
                  </article>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'user_rights' && (
            <div className="space-y-4" data-testid="legal-rights-section">
              <div className="border border-slate-200 rounded-xl p-4 space-y-3">
                <h3 className="text-sm font-bold text-slate-900">
                  ملخص حماية بياناتك الحالية في Transport Dz
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                    <p className="text-slate-500">حالة الموافقة على الشروط (المادة 07)</p>
                    <p className="font-semibold text-[#0B6E4F]">
                      {profile.disclaimerAccepted
                        ? 'موافق ومسجّل بتاريخ إنشاء الحساب'
                        : 'بانتظار تأكيد الموافقة'}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                    <p className="text-slate-500">تخزين صور بطاقة التعريف والكارت غريز</p>
                    <p className="font-semibold text-[#0B6E4F]">
                      صفر تخزين (Zero-Retention — فحص لحظي فقط)
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                    <p className="text-slate-500">عزل رقم الهاتف الخاص (المادة 38)</p>
                    <p className="font-semibold text-slate-900">
                      مخفي افتراضياً عن جميع الإعلانات العامة
                    </p>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 space-y-1">
                    <p className="text-slate-500">المرجع المخفي المحفوظ للوثائق</p>
                    <p dir="ltr" className="font-mono text-slate-800 text-right">
                      {privateContact.idDocReference || 'لم يُسجّل مرجع بعد'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Article 34 Data Export Action */}
              <div className="border border-emerald-200 bg-emerald-50/40 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-slate-900">
                    حق الولوج وتصدير بياناتك (المادة 34 من القانون 18-07)
                  </h4>
                  <p className="text-xs text-slate-600">
                    يمكنك في أي وقت تحميل نسخة منظمة بصيغة JSON تحتوي على كافة المعطيات المسجلة
                    باسمك في المنصة.
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="export-personal-data-btn"
                  onClick={handleExportPersonalData}
                  className="min-h-[40px] px-4 py-2 rounded-lg bg-[#0B6E4F] text-white text-xs font-semibold hover:bg-[#09583F] inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                >
                  <Download className="w-4 h-4" />
                  <span>تحميل بياناتي (JSON)</span>
                </button>
              </div>

              {exportDone && (
                <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#0B6E4F] shrink-0" />
                  <span>تم تجهيز وتحميل ملف بياناتك الشخصية بنجاح وفق المادة 34 من القانون 18-07.</span>
                </div>
              )}

              {/* Article 35 & 36 Correction / Deletion */}
              <div className="border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-slate-900">
                    حق التصحيح والاعتراض (المادتان 35 و36 من القانون 18-07)
                  </h4>
                  <p className="text-xs text-slate-600">
                    لتحديث اسمك، ولايتك، رقم هاتفك، أو طلب حذف حسابك ومعطياتك، انتقل إلى إعدادات
                    ملفك الشخصي أو تواصل مع مسؤول حماية المعطيات في الإدارة.
                  </p>
                </div>
                {onNavigateToProfile && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigateToProfile();
                    }}
                    className="min-h-[40px] px-4 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs font-semibold hover:bg-slate-50 whitespace-nowrap shrink-0"
                  >
                    تعديل بياناتي الآن
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3 shrink-0">
          <p className="text-[11px] text-slate-500">
            يخضع للتشريع الجزائري الساري · ANPDP (القانون 18-07)
          </p>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] px-5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
          >
            فهمت وأغلق
          </button>
        </div>
      </div>
    </div>
  );
}
