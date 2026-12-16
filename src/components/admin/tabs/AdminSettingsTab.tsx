/**
 * Admin Dashboard — Platform Settings & Audit Log Tab (`الإعدادات والسجل`)
 * Controls live platform policies (Mandatory Rating, Phone Privacy, Auto-KYC, Free Launch),
 * the global director announcement banner, and displays the immutable admin Audit Log.
 */
import { FormEvent, useState } from 'react';
import { ClipboardList } from 'lucide-react';
import { AuditLogEntry, PlatformSettings } from '../../../types/marketplace';

interface AdminSettingsTabProps {
  platformSettings: PlatformSettings;
  auditLogs: AuditLogEntry[];
  canEditSettings: boolean;
  formatShortDate: (iso: string) => string;
  onUpdatePlatformSettings: (
    updates: Partial<PlatformSettings>
  ) => Promise<{ ok: boolean; error?: string }>;
}

export function AdminSettingsTab({
  platformSettings,
  auditLogs,
  canEditSettings,
  formatShortDate,
  onUpdatePlatformSettings,
}: AdminSettingsTabProps) {
  const [bannerDraft, setBannerDraft] = useState(platformSettings.announcementBanner);

  async function handleSaveBanner(e: FormEvent) {
    e.preventDefault();
    await onUpdatePlatformSettings({ announcementBanner: bannerDraft });
  }

  return (
    <div className="space-y-8">
      <div className="space-y-4">
        <div className="pb-4 border-b border-slate-200">
          <h2 className="font-display text-lg font-bold text-slate-900">
            إعدادات المنصة والسياسات المباشرة
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            أي تعديل هنا يُطبّق مباشرة على قواعد المنصة ورسالة الإدارة العليا للمستخدمين.
          </p>
        </div>

        <div className="divide-y divide-slate-200 border border-slate-200 rounded-xl">
          <label className="p-4 flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-slate-900">
                تفعيل نظام التقييم الإجباري بعد الاتفاق
              </p>
              <p className="text-xs text-slate-500">
                يمنع نشر إعلان جديد أو تقديم عرض قبل تقييم الصفقة المؤكدة السابقة.
              </p>
            </div>
            <input
              type="checkbox"
              disabled={!canEditSettings}
              checked={platformSettings.mandatoryRatingEnabled}
              onChange={(e) =>
                void onUpdatePlatformSettings({ mandatoryRatingEnabled: e.target.checked })
              }
              className="w-5 h-5 accent-[#0B6E4F] shrink-0"
            />
          </label>

          <label className="p-4 flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-slate-900">إخفاء أرقام الهاتف افتراضياً</p>
              <p className="text-xs text-slate-500">
                لا يظهر رقم الهاتف أبداً في الإعلانات العامة ولا يُكشف إلا بموافقة داخل الدردشة.
              </p>
            </div>
            <input
              type="checkbox"
              disabled={!canEditSettings}
              checked={platformSettings.hidePhonesByDefault}
              onChange={(e) =>
                void onUpdatePlatformSettings({ hidePhonesByDefault: e.target.checked })
              }
              className="w-5 h-5 accent-[#0B6E4F] shrink-0"
            />
          </label>

          <label className="p-4 flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-slate-900">
                تفعيل التحقق التلقائي بالوثائق عند التسجيل (CNI + الكارت غريز)
              </p>
              <p className="text-xs text-slate-500">
                يفحص تلقائياً بطاقة التعريف الوطنية (والبطاقة الرمادية للسائقين) لمنح شارة التوثيق
                فوراً في البداية.
              </p>
            </div>
            <input
              type="checkbox"
              disabled={!canEditSettings}
              checked={platformSettings.autoKycEnabled}
              onChange={(e) =>
                void onUpdatePlatformSettings({ autoKycEnabled: e.target.checked })
              }
              className="w-5 h-5 accent-[#0B6E4F] shrink-0"
            />
          </label>

          <label className="p-4 flex items-center justify-between gap-4 cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-slate-900">
                وضع الإطلاق المجاني (بدون عمولة)
              </p>
              <p className="text-xs text-slate-500">
                السماح بنشر الإعلانات والتواصل مجاناً لبناء قاعدة السائقين والتجار عبر 58 ولاية.
              </p>
            </div>
            <input
              type="checkbox"
              disabled={!canEditSettings}
              checked={platformSettings.freeLaunchMode}
              onChange={(e) =>
                void onUpdatePlatformSettings({ freeLaunchMode: e.target.checked })
              }
              className="w-5 h-5 accent-[#0B6E4F] shrink-0"
            />
          </label>
        </div>

        {/* Director Announcement Banner */}
        <form
          onSubmit={handleSaveBanner}
          className="border border-slate-200 rounded-xl p-4 space-y-3"
        >
          <label
            htmlFor="director-announcement-input"
            className="block text-sm font-semibold text-slate-900"
          >
            شريط إعلان الإدارة العام (يظهر في أعلى التطبيق لجميع المستخدمين)
          </label>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              id="director-announcement-input"
              type="text"
              disabled={!canEditSettings}
              maxLength={180}
              value={bannerDraft}
              onChange={(e) => setBannerDraft(e.target.value)}
              placeholder="مثال: مرحباً بكم في الإطلاق الوطني لـ Transport Dz — التوثيق مفتوح مجاناً هذا الأسبوع"
              className="flex-1 min-h-[40px] px-3 py-2 rounded-lg border border-slate-300 text-sm focus:outline-none focus:border-[#0B6E4F] disabled:bg-slate-50"
            />
            <button
              type="submit"
              disabled={!canEditSettings}
              className="min-h-[40px] px-5 py-2 rounded-lg bg-[#0B6E4F] text-white text-xs font-semibold hover:bg-[#09583F] disabled:opacity-40 whitespace-nowrap"
            >
              حفظ ونشر الإعلان
            </button>
          </div>
        </form>
      </div>

      {/* Chronological Audit Log */}
      <div className="space-y-3">
        <div className="flex items-center gap-2">
          <ClipboardList className="w-4 h-4 text-[#0B6E4F]" />
          <h3 className="font-display text-base font-bold text-slate-900">
            سجل الإجراءات الإدارية (Audit Log)
          </h3>
        </div>
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-right text-xs border-collapse min-w-[600px]">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 font-semibold text-slate-600">
                <th className="py-2.5 px-4">المسؤول</th>
                <th className="py-2.5 px-4">الإجراء</th>
                <th className="py-2.5 px-4">العنصر المعني</th>
                <th className="py-2.5 px-4 text-left">التوقيت</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {auditLogs.map((entry) => (
                <tr key={entry.id}>
                  <td className="py-2.5 px-4 font-semibold text-slate-900">{entry.actorName}</td>
                  <td className="py-2.5 px-4 text-slate-800">{entry.actionLabel}</td>
                  <td className="py-2.5 px-4 text-slate-600">{entry.targetLabel}</td>
                  <td className="py-2.5 px-4 text-left font-mono tabular-nums text-slate-500 whitespace-nowrap">
                    {formatShortDate(entry.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
