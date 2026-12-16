import React, { useState } from 'react';
import {
  BadgeCheck,
  CheckCircle2,
  Crown,
  Lock,
  LogIn,
  LogOut,
  MapPin,
  ShieldCheck,
  Star,
  Truck,
} from 'lucide-react';
import { ALGERIA_WILAYAS, formatWilayaLabel } from '../data/wilayas';
import {
  RatingRecord,
  TRUCK_TYPES,
  TruckType,
  UserPrivateContact,
  UserPublicProfile,
  UserRole,
} from '../types/marketplace';
import { formatRelativeArabicTime, maskPhoneNumber } from '../utils/logistics';
import { formatArabicCount } from '../utils/arabicGrammar';

interface ProfileViewProps {
  profile: UserPublicProfile;
  privateContact: UserPrivateContact;
  isCloudMode: boolean;
  userEmail?: string | null;
  ratings: RatingRecord[];
  onOpenAuthModal: () => void;
  onOpenKycModal: () => void;
  onOpenVipModal?: () => void;
  onOpenLegalModal: (tab: 'privacy_18_07' | 'terms_algeria' | 'user_rights') => void;
  onLogout: () => void;
  onSaveProfile: (updates: {
    displayName: string;
    role: UserRole;
    currentWilayaCode: string;
    truckType: TruckType;
    truckCapacityTons: number;
    truckPlatePrefix: string;
    phone: string;
    idDocReference?: string;
    requestVerification?: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;
}

export function ProfileView({
  profile,
  privateContact,
  isCloudMode,
  userEmail,
  ratings,
  onOpenAuthModal,
  onOpenKycModal,
  onOpenVipModal,
  onOpenLegalModal,
  onLogout,
  onSaveProfile,
}: ProfileViewProps) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [role, setRole] = useState<UserRole>(profile.role);
  const [currentWilayaCode, setCurrentWilayaCode] = useState(profile.currentWilayaCode);
  const [truckType, setTruckType] = useState<TruckType>(profile.truckType || 'camion_2_5t');
  const [truckCapacityTons, setTruckCapacityTons] = useState(
    String(profile.truckCapacityTons ?? 4)
  );
  const [truckPlatePrefix, setTruckPlatePrefix] = useState(profile.truckPlatePrefix || '28');
  const [phone, setPhone] = useState(privateContact.phone);
  const idDocReference = privateContact.idDocReference || '';
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave(e: React.FormEvent, requestVerification = false) {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await onSaveProfile({
        displayName,
        role,
        currentWilayaCode,
        truckType,
        truckCapacityTons: Number(truckCapacityTons) || 2,
        truckPlatePrefix,
        phone,
        idDocReference,
        requestVerification,
      });
      if (!res.ok) {
        setError(res.error || 'تعذر حفظ البيانات.');
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Summary & Account Security Column */}
      <aside className="lg:col-span-4 space-y-5">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-1.5">
                <span>{profile.displayName}</span>
                {profile.isVerified && (
                  <BadgeCheck className="w-5 h-5 text-[#0B6E4F]" aria-label="حساب موثق" />
                )}
              </h2>
              <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" />
                <span>آخر تواجد: {formatWilayaLabel(profile.currentWilayaCode)}</span>
              </p>
            </div>
            <div className="text-left">
              <div className="inline-flex items-center gap-1 text-base font-bold text-amber-700 tabular-nums">
                <Star className="w-4 h-4 fill-amber-500 text-amber-500" />
                {profile.ratingAvg.toFixed(1)}
              </div>
              <div className="text-[11px] text-slate-500 tabular-nums">
                <span>{formatArabicCount(profile.ratingCount, 'rating')}</span>
              </div>
            </div>
          </div>

          <dl className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-100 text-xs">
            <div>
              <dt className="text-slate-500">الرحلات المنجزة</dt>
              <dd className="text-base font-bold text-slate-900 tabular-nums mt-0.5">
                {formatArabicCount(profile.completedTrips, 'trip')}
              </dd>
            </div>
            <div>
              <dt className="text-slate-500">حالة التوثيق</dt>
              <dd className="text-sm font-semibold text-slate-900 mt-0.5">
                {profile.verificationStatus === 'verified'
                  ? 'حساب موثّق'
                  : profile.verificationStatus === 'pending'
                  ? 'قيد المراجعة'
                  : 'غير موثّق بعد'}
              </dd>
            </div>
          </dl>

          {/* VIP Tier Card (Granted Exclusively by Director) */}
          <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-900">
                <Crown className="w-4 h-4 text-amber-600" />
                <span>عضوية VIP</span>
              </span>
              <span className="text-[10px] font-bold text-amber-800">
                {profile.vipStatus === 'active' ? 'مُفعّلة من الإدارة' : 'تُمنح من الإدارة فقط'}
              </span>
            </div>
            <p className="text-[11px] text-amber-950/85 leading-relaxed">
              منفصلة عن التوثيق والنجوم — يمنحها المدير العام حصرياً للشركاء المعتمدين.
            </p>
            {onOpenVipModal && (
              <button
                type="button"
                onClick={onOpenVipModal}
                className="w-full min-h-[38px] px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-amber-900 text-xs font-bold hover:bg-amber-100 transition-colors"
              >
                تفاصيل شارة VIP
              </button>
            )}
          </div>

          <div className="pt-3 border-t border-slate-100 space-y-2.5">
            {isCloudMode ? (
              <>
                <div className="text-xs text-[#0B6E4F] flex items-center gap-1.5 font-medium">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span className="truncate">متصل بحساب Google ({userEmail})</span>
                </div>
                <button
                  type="button"
                  onClick={onLogout}
                  className="w-full min-h-[42px] px-4 py-2 rounded-lg border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 inline-flex items-center justify-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  <span>تسجيل الخروج</span>
                </button>
              </>
            ) : (
              <>
                <p className="text-xs text-slate-600 leading-relaxed">
                  أنت تتصفح حالياً في وضع التجربة المحلية. سجّل الدخول بحساب Google لحفظ إعلاناتك
                  ومحادثاتك بأمان على السحابة ومشاركتها مع المستخدمين عبر 58 ولاية.
                </p>
                <button
                  type="button"
                  onClick={onOpenAuthModal}
                  className="w-full min-h-[44px] px-4 py-2 rounded-lg bg-[#0B6E4F] text-white text-sm font-semibold hover:bg-[#09583F] inline-flex items-center justify-center gap-2 transition-colors"
                >
                  <LogIn className="w-4 h-4" />
                  <span>تسجيل الدخول بحساب Google</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Privacy & Law 18-07 Notice */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5 text-xs text-slate-600 leading-relaxed">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <ShieldCheck className="w-4 h-4 text-[#0B6E4F]" />
            <span>حماية البيانات (القانون 18-07)</span>
          </div>
          <p>
            نحفظ رقم هاتفك (<span className="font-mono tabular-nums" dir="ltr">{maskPhoneNumber(privateContact.phone)}</span>) في
            مساحة خاصة مشفّرة لا يطلع عليها أي مستخدم آخر إلا عندما تضغط بنفسك على زر{' '}
            <strong>«مشاركة رقمي»</strong> داخل محادثة محددة.
          </p>
          <p>
            نحن في Transport Dz نعمل كمنصة إعلانات ووساطة تقنية فقط، ولا نتدخل في الاتفاقات
            المالية أو الدفع ولا نضمن سلامة البضائع.
          </p>
          <div className="pt-2 border-t border-slate-100 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onOpenLegalModal('user_rights')}
              className="text-xs font-semibold text-[#0B6E4F] hover:underline"
            >
              تصدير بياناتي وحقوق القانون 18-07 ←
            </button>
          </div>
        </div>
      </aside>

      {/* Settings & Truck Showcase Form + Received Ratings */}
      <div className="lg:col-span-8 space-y-6">
        <form
          onSubmit={(e) => void handleSave(e, false)}
          className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5"
        >
          <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <h3 className="font-display text-base font-bold text-slate-900">
              بيانات الحساب ومعرض الشاحنة
            </h3>
            <span className="text-xs text-slate-500">تُحدّث نتائج القرب الجغرافي تلقائياً</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-name" className="block text-sm font-semibold text-slate-800 mb-1">
                الاسم التجاري أو اسم السائق
              </label>
              <input
                id="prof-name"
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-[#0B6E4F]"
              />
            </div>

            <div>
              <label htmlFor="prof-role" className="block text-sm font-semibold text-slate-800 mb-1">
                نوع النشاط
              </label>
              <select
                id="prof-role"
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-[#0B6E4F]"
              >
                <option value="both">صاحب بضاعة وصاحب شاحنة معاً</option>
                <option value="shipper">صاحب بضاعة / تاجر / مصنع</option>
                <option value="carrier">صاحب شاحنة / ناقل وطني</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-wilaya" className="block text-sm font-semibold text-slate-800 mb-1">
                ولاية آخر تواجد لك (لإشعارات القرب الجغرافي)
              </label>
              <select
                id="prof-wilaya"
                value={currentWilayaCode}
                onChange={(e) => setCurrentWilayaCode(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:border-[#0B6E4F]"
              >
                {ALGERIA_WILAYAS.map((w) => (
                  <option key={w.code} value={w.code}>
                    {w.code} - {w.nameAr}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="prof-phone" className="block text-sm font-semibold text-slate-800 mb-1">
                رقم الهاتف الخاص (مخفي افتراضياً)
              </label>
              <div className="relative">
                <input
                  id="prof-phone"
                  type="tel"
                  dir="ltr"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="0550 12 34 56"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 text-sm font-mono text-slate-900 text-right focus:outline-none focus:border-[#0B6E4F]"
                />
                <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* Truck Showcase Section */}
          <div className="pt-4 border-t border-slate-100 space-y-4">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Truck className="w-4 h-4 text-[#0B6E4F]" />
              <span>مواصفات الشاحنة (للسائقين والناقلين)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="prof-truck" className="block text-xs font-semibold text-slate-700 mb-1">
                  نوع الشاحنة
                </label>
                <select
                  id="prof-truck"
                  value={truckType}
                  onChange={(e) => setTruckType(e.target.value as TruckType)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900"
                >
                  {TRUCK_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.shortAr}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="prof-cap" className="block text-xs font-semibold text-slate-700 mb-1">
                  الحمولة القصوى (طن)
                </label>
                <input
                  id="prof-cap"
                  type="number"
                  min="1"
                  max="40"
                  step="0.5"
                  value={truckCapacityTons}
                  onChange={(e) => setTruckCapacityTons(e.target.value)}
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm tabular-nums text-slate-900"
                />
              </div>
              <div>
                <label htmlFor="prof-plate" className="block text-xs font-semibold text-slate-700 mb-1">
                  ترقيم ولاية الشاحنة
                </label>
                <input
                  id="prof-plate"
                  type="text"
                  maxLength={20}
                  value={truckPlatePrefix}
                  onChange={(e) => setTruckPlatePrefix(e.target.value)}
                  placeholder="مثال: 28 - المسيلة"
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-slate-300 text-sm text-slate-900"
                />
              </div>
            </div>
          </div>

          {/* Automatic Document Verification Section (CNI + Carte Grise for Drivers) */}
          <div className="pt-4 border-t border-slate-100 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <BadgeCheck className="w-4 h-4 text-[#0B6E4F]" />
                <span>التوثيق التلقائي بالوثائق (بطاقة التعريف + الكارت غريز للسائقين)</span>
              </div>
              <span
                className={`text-xs font-semibold ${
                  profile.isVerified
                    ? 'text-[#0B6E4F]'
                    : profile.verificationStatus === 'pending'
                    ? 'text-amber-700'
                    : 'text-slate-500'
                }`}
              >
                {profile.isVerified
                  ? profile.verificationMethod === 'auto_cni_cg'
                    ? 'موثّق تلقائياً (CNI + كارت غريز)'
                    : profile.verificationMethod === 'auto_cni'
                    ? 'موثّق تلقائياً (CNI)'
                    : 'حساب موثّق'
                  : profile.verificationStatus === 'pending'
                  ? 'قيد مراجعة فريق التوثيق'
                  : 'غير موثّق بعد'}
              </span>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1 text-xs text-slate-600 leading-relaxed">
                <p className="font-semibold text-slate-900">
                  {profile.isVerified
                    ? 'تم التحقق من هويتك بنجاح وتظهر شارة الثقة على جميع إعلاناتك.'
                    : role === 'shipper'
                    ? 'التحقق التلقائي الفوري عبر صورة بطاقة التعريف الوطنية (CNI).'
                    : 'التحقق التلقائي الفوري للسائقين عبر بطاقة التعريف الوطنية (CNI) + البطاقة الرمادية (الكارت غريز).'}
                </p>
                {privateContact.idDocReference && (
                  <p className="font-mono text-[11px] text-slate-500" dir="ltr">
                    {privateContact.idDocReference}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={onOpenKycModal}
                className="min-h-[42px] px-4 py-2 rounded-lg bg-[#0B6E4F] text-white text-xs font-semibold hover:bg-[#09583F] transition-colors whitespace-nowrap shrink-0"
              >
                {profile.isVerified ? 'تحديث الوثائق تلقائياً' : 'بدء التحقق التلقائي الآن'}
              </button>
            </div>
          </div>

          {error && (
            <p role="alert" className="text-sm font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2">
              {error}
            </p>
          )}

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-6 py-2 rounded-lg bg-[#0B6E4F] text-white text-sm font-semibold hover:bg-[#09583F] disabled:opacity-60"
            >
              {saving ? 'جاري الحفظ...' : 'حفظ التغييرات'}
            </button>
          </div>
        </form>

        {/* Received Ratings List */}
        <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-base font-bold text-slate-900">
              التقييمات الموثّقة ({ratings.length})
            </h3>
            <span className="text-xs text-slate-500">تقييمات من عمليات مؤكدة فقط</span>
          </div>
          {ratings.length === 0 ? (
            <p className="text-sm text-slate-500">لم تتلقّ تقييمات بعد.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {ratings.slice(0, 6).map((r) => (
                <div key={r.id} className="py-3.5 first:pt-0 last:pb-0 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-slate-900">{r.fromUserName}</span>
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-0.5 text-amber-700 font-bold tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-amber-500 text-amber-500" />
                        {r.stars} / 5
                      </span>
                      <span className="text-slate-400">· {formatRelativeArabicTime(r.createdAt)}</span>
                    </div>
                  </div>
                  <p className="text-sm text-slate-700 leading-relaxed">{r.comment}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
