/**
 * Admin Dashboard — Dedicated Site Copy & Content Editor (`إدارة النصوص والمحتوى`)
 *
 * Lets the Director (or staff with `platform_settings` permission) edit every major
 * headline, description, CTA button label, and intermediary disclaimer across Transport Dz
 * and apply changes live with one click.
 */
import { useEffect, useState } from 'react';
import { Check, RotateCcw, Save, Sparkles, Type } from 'lucide-react';
import { PlatformSettings, SiteContentSettings } from '../../../types/marketplace';
import {
  DEFAULT_SITE_CONTENT,
  mergeSiteContent,
  SITE_CONTENT_LIMITS,
} from '../../../utils/siteContent';

interface AdminContentTabProps {
  platformSettings: PlatformSettings;
  canEditSettings: boolean;
  onUpdatePlatformSettings: (
    updates: Partial<PlatformSettings>
  ) => Promise<{ ok: boolean; error?: string }>;
}

interface ContentFieldDef {
  key: keyof SiteContentSettings;
  label: string;
  hint: string;
  multiline?: boolean;
}

const HERO_FIELDS: ContentFieldDef[] = [
  {
    key: 'heroEyebrow',
    label: 'السطر التمهيدي فوق العنوان الرئيسي',
    hint: 'يظهر باللون الأخضر أعلى الواجهة الرئيسية.',
  },
  {
    key: 'heroTitle',
    label: 'العنوان الترحيبي الكبير',
    hint: 'أبرز عبارة ترحيبية يراها الزائر فور فتح التطبيق.',
  },
  {
    key: 'heroDescription',
    label: 'الفقرة التعريفية أسفل العنوان',
    hint: 'تشرح فكرة النقل المباشر وحماية الهاتف والتقييم الإجباري.',
    multiline: true,
  },
  {
    key: 'heroPrimaryCta',
    label: 'نص الزر الرئيسي (الأخضر)',
    hint: 'زر نشر إعلان جديد في الواجهة الرئيسية.',
  },
  {
    key: 'heroSecondaryCta',
    label: 'نص الزر الثانوي (الأبيض)',
    hint: 'زر الانتقال السريع إلى قسم الروتور فارغ.',
  },
  {
    key: 'heroImageCaption',
    label: 'عبارة أسفل صورة الشاحنة الرئيسية',
    hint: 'تظهر في الزاوية السفلى لصورة الواجهة.',
  },
  {
    key: 'heroTrustBadge1',
    label: 'نقطة الثقة الأولى (الخصوصية)',
    hint: 'تظهر في شريط الثقة أسفل الأزرار.',
  },
  {
    key: 'heroTrustBadge2',
    label: 'نقطة الثقة الثانية (التقييم)',
    hint: 'تظهر في شريط الثقة أسفل الأزرار.',
  },
  {
    key: 'heroTrustBadge3',
    label: 'نقطة الثقة الثالثة (الوساطة والدفع)',
    hint: 'تؤكد أننا نعمل كوسيط تقني فقط ولا نتدخل في الدفع.',
  },
];

const EMPTY_RETURN_AND_FEED_FIELDS: ContentFieldDef[] = [
  {
    key: 'emptyReturnEyebrow',
    label: 'تسمية قسم «الروتور فارغ»',
    hint: 'السطر العلوي الصغير في تبويب الروتور فارغ.',
  },
  {
    key: 'emptyReturnTitle',
    label: 'عنوان قسم «الروتور فارغ»',
    hint: 'العنوان الرئيسي لقسم الشاحنات العائدة فارغة.',
  },
  {
    key: 'emptyReturnDescription',
    label: 'وصف قسم «الروتور فارغ»',
    hint: 'شرح ميزة وضع الروتور فارغ المخصّصة للسائقين.',
    multiline: true,
  },
  {
    key: 'emptyReturnCta',
    label: 'نص زر الإعلان في «الروتور فارغ»',
    hint: 'الزر الرئيسي للسائقين لإضافة رحلة رجوع فارغة.',
  },
  {
    key: 'feedFreightHeading',
    label: 'عنوان قائمة طلبات البضائع',
    hint: 'يظهر مباشرة فوق بطاقات إعلانات البضائع.',
  },
  {
    key: 'feedEmptyReturnHeading',
    label: 'عنوان قائمة رحلات الروتور فارغ',
    hint: 'يظهر مباشرة فوق بطاقات رحلات العودة الفارغة.',
  },
];

const NOTICES_AND_LEGAL_FIELDS: ContentFieldDef[] = [
  {
    key: 'onboardingKycText',
    label: 'نص شريط التوثيق الأولي (بطاقة التعريف والكارت غريز)',
    hint: 'يظهر في أعلى الصفحة للحسابات غير الموثّقة بعد.',
    multiline: true,
  },
  {
    key: 'footerDisclaimer',
    label: 'عبارة إخلاء المسؤولية في أسفل الموقع',
    hint: 'تظهر في جميع الصفحات لتأكيد الصفة القانونية كوسيط تقني.',
    multiline: true,
  },
  {
    key: 'listingDisclaimer',
    label: 'تنبيه إخلاء المسؤولية داخل الإعلانات',
    hint: 'يظهر عند نشر إعلان جديد وعند تقديم عرض في تفاصيل الإعلان.',
    multiline: true,
  },
];

export function AdminContentTab({
  platformSettings,
  canEditSettings,
  onUpdatePlatformSettings,
}: AdminContentTabProps) {
  const savedContent = mergeSiteContent(platformSettings.siteContent);
  const [draft, setDraft] = useState<SiteContentSettings>(savedContent);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setDraft(mergeSiteContent(platformSettings.siteContent));
  }, [platformSettings.siteContent]);

  const hasChanges = (Object.keys(DEFAULT_SITE_CONTENT) as (keyof SiteContentSettings)[]).some(
    (k) => draft[k].trim() !== savedContent[k].trim()
  );

  function updateField(key: keyof SiteContentSettings, value: string) {
    setSavedNotice(false);
    setError(null);
    setDraft((prev) => ({
      ...prev,
      [key]: value.slice(0, SITE_CONTENT_LIMITS[key]),
    }));
  }

  async function handleSaveAll() {
    setSaving(true);
    setError(null);
    setSavedNotice(false);
    try {
      const sanitized = mergeSiteContent(draft);
      const res = await onUpdatePlatformSettings({ siteContent: sanitized });
      if (!res.ok) {
        setError(res.error || 'تعذر حفظ النصوص حالياً.');
      } else {
        setDraft(sanitized);
        setSavedNotice(true);
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleResetDefaults() {
    setSaving(true);
    setError(null);
    setSavedNotice(false);
    try {
      const res = await onUpdatePlatformSettings({ siteContent: { ...DEFAULT_SITE_CONTENT } });
      if (!res.ok) {
        setError(res.error || 'تعذر استعادة النصوص الافتراضية.');
      } else {
        setDraft({ ...DEFAULT_SITE_CONTENT });
        setSavedNotice(true);
      }
    } finally {
      setSaving(false);
    }
  }

  function renderFieldGroup(title: string, subtitle: string, fields: ContentFieldDef[]) {
    return (
      <div className="border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
        <div className="pb-3 border-b border-slate-100">
          <h3 className="font-display text-sm font-bold text-slate-900">{title}</h3>
          <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {fields.map((field) => {
            const maxLen = SITE_CONTENT_LIMITS[field.key];
            const val = draft[field.key];
            const isWide = field.multiline || field.key === 'heroTitle' || field.key === 'heroEyebrow';
            return (
              <div key={field.key} className={isWide ? 'md:col-span-2 space-y-1.5' : 'space-y-1.5'}>
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor={`content-field-${field.key}`}
                    className="text-xs font-bold text-slate-800"
                  >
                    {field.label}
                  </label>
                  <span dir="ltr" className="text-[11px] font-mono tabular-nums text-slate-400">
                    {val.length} / {maxLen}
                  </span>
                </div>
                {field.multiline ? (
                  <textarea
                    id={`content-field-${field.key}`}
                    data-testid={`content-input-${field.key}`}
                    rows={3}
                    maxLength={maxLen}
                    disabled={!canEditSettings || saving}
                    value={val}
                    onChange={(e) => updateField(field.key, e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 text-sm text-slate-900 leading-relaxed focus:outline-none focus:border-[#0B6E4F] disabled:bg-slate-50 disabled:text-slate-500"
                  />
                ) : (
                  <input
                    id={`content-field-${field.key}`}
                    data-testid={`content-input-${field.key}`}
                    type="text"
                    maxLength={maxLen}
                    disabled={!canEditSettings || saving}
                    value={val}
                    onChange={(e) => updateField(field.key, e.target.value)}
                    className="w-full min-h-[42px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0B6E4F] disabled:bg-slate-50 disabled:text-slate-500"
                  />
                )}
                <p className="text-[11px] text-slate-500">{field.hint}</p>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" data-testid="admin-content-panel">
      {/* Header + Sticky Actions */}
      <div className="pb-4 border-b border-slate-200 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
            <Type className="w-5 h-5 text-[#0B6E4F]" />
            <span>إدارة نصوص وعبارات التطبيق</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            عدّل جميع العناوين الرئيسية، عبارات الأزرار، وتنبيهات إخلاء المسؤولية بسهولة كمدير
            ليظهر التغيير فوراً لجميع المستخدمين.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="reset-site-content-btn"
            disabled={!canEditSettings || saving}
            onClick={() => void handleResetDefaults()}
            className="min-h-[40px] px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 disabled:opacity-40 inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>استعادة الافتراضي</span>
          </button>
          <button
            type="button"
            data-testid="save-site-content-btn"
            disabled={!canEditSettings || saving || !hasChanges}
            onClick={() => void handleSaveAll()}
            className="min-h-[40px] px-4 py-2 rounded-lg bg-[#0B6E4F] text-white text-xs font-semibold hover:bg-[#09583F] disabled:opacity-45 inline-flex items-center gap-1.5 transition-colors"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'جاري الحفظ...' : 'حفظ وتطبيق النصوص'}</span>
          </button>
        </div>
      </div>

      {!canEditSettings && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
          تعديل نصوص وعبارات التطبيق محصور في المدير العام أو المشرفين الحائزين على صلاحية «إعدادات
          المنصة العامة».
        </div>
      )}

      {error && (
        <div role="alert" className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 font-medium">
          {error}
        </div>
      )}

      {savedNotice && (
        <div
          data-testid="site-content-saved-banner"
          className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 font-semibold flex items-center gap-2"
        >
          <Check className="w-4 h-4 text-[#0B6E4F] shrink-0" />
          <span>تم حفظ النصوص وتطبيقها مباشرة على واجهات Transport Dz.</span>
        </div>
      )}

      {/* Live Preview Strip */}
      <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4 space-y-2">
        <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#0B6E4F]">
          <Sparkles className="w-3.5 h-3.5" />
          <span>معاينة فورية لعنوان الواجهة الرئيسية</span>
        </div>
        <p className="text-xs font-semibold text-[#0B6E4F]">{draft.heroEyebrow}</p>
        <p className="font-display text-xl font-extrabold text-slate-900 leading-snug">
          {draft.heroTitle}
        </p>
        <p className="text-xs text-slate-600 leading-relaxed max-w-2xl">{draft.heroDescription}</p>
      </div>

      {/* Editable Sections */}
      {renderFieldGroup(
        '1. الواجهة الترحيبية الرئيسية',
        'العناوين والفقرة التعريفية والأزرار ونقاط الثقة في الصفحة الرئيسية.',
        HERO_FIELDS
      )}

      {renderFieldGroup(
        '2. قسم «الروتور فارغ» وعناوين القوائم',
        'النصوص التي تظهر في تبويب الشاحنات العائدة فارغة وفوق شبكات الإعلانات.',
        EMPTY_RETURN_AND_FEED_FIELDS
      )}

      {renderFieldGroup(
        '3. شريط التوثيق وإخلاء المسؤولية',
        'تنبيهات التوثيق التلقائي وعبارات الوساطة القانونية أسفل الموقع وداخل الإعلانات.',
        NOTICES_AND_LEGAL_FIELDS
      )}

      {/* Bottom Save Bar */}
      <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-slate-500">
          {hasChanges ? 'لديك تعديلات غير محفوظة بعد.' : 'جميع النصوص محدثة ومطبّقة حالياً.'}
        </span>
        <button
          type="button"
          disabled={!canEditSettings || saving || !hasChanges}
          onClick={() => void handleSaveAll()}
          className="min-h-[42px] px-5 py-2 rounded-lg bg-[#0B6E4F] text-white text-sm font-semibold hover:bg-[#09583F] disabled:opacity-45 inline-flex items-center gap-2 transition-colors"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'جاري الحفظ...' : 'حفظ وتطبيق جميع التعديلات'}</span>
        </button>
      </div>
    </div>
  );
}
