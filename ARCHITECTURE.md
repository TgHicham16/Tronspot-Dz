# الهندسة المعمارية وتنظيم الكود — Transport Dz (ARCHITECTURE.md)

يوضح هذا الدليل كيفية تقسيم مشروع **Transport Dz** إلى وحدات مستقلة وواضحة، بحيث يسهل مستقبلاً تصحيح أي خطأ في قسم محدد، أو إضافة ميزات جديدة، أو تطوير المشروع باستخدام **Claude** أو أي مطوّر آخر دون التأثير على بقية الأقسام.

---

## 1. الخريطة العامة للمجلدات (Directory Map)

```text
/
├── server.ts                         # نقطة تشغيل الخادم (Express + Vite Middleware)
├── firestore.rules                   # قواعد الحماية الصارمة لقاعدة البيانات (القانون 18-07 + RBAC)
├── firebase-blueprint.json           # مخطط الجداول والحقول المعتمد لـ Firestore
├── CLAUDE.md                         # دليل سريع مخصص لمساعدي البرمجة (Claude Code)
├── ARCHITECTURE.md                   # هذا الملف (الدليل المعماري المفصل)
└── src/
    ├── App.tsx                       # المنسق الرئيسي للتبويبات والنوافذ (Shell)
    ├── types/
    │   └── marketplace.ts            # جميع أنواع البيانات (Types & Interfaces)
    ├── data/
    │   ├── wilayas.ts                # الولايات الجزائرية الـ 58 مع الإحداثيات الجغرافية
    │   ├── algerianLegalClauses.ts   # بنود القانون الجزائري (18-07، 18-05، 01-13، 09-04)
    │   └── seedData.ts               # البيانات الافتراضية لوضع التجربة
    ├── utils/                        # منطق العمل الصافي + اختبارات الوحدة (Pure Logic & Tests)
    │   ├── logistics.ts / .test.ts   # حساب المسافات، رادار القرب، التقييم الإجباري، التحقق من المدخلات
    │   ├── admin.ts / .test.ts       # صلاحيات فريق الإدارة (RBAC) وإحصائيات لوحة التحكم
    │   └── kyc.ts / .test.ts         # قواعد التحقق التلقائي (CNI + الكارت غريز) وإخفاء الأرقام
    ├── hooks/
    │   ├── useTronspotStore.ts       # المنسق المركزي للحالة ومستمعي Firebase
    │   └── store/                    # تقسيم عمليات الحالة حسب المجال:
    │       ├── storage.ts            # الحفظ المحلي وتحويل التواريخ
    │       ├── useMarketplaceActions.ts  # الإعلانات، العروض، الدردشة، تأكيد الاتفاق، التقييم، التبليغ
    │       ├── useKycActions.ts      # الملف الشخصي، الولاية، وحفظ نتائج التوثيق التلقائي
    │       └── useAdminActions.ts    # إدارة الفريق، مراقبة الإعلانات، القائمة السوداء، الإعدادات، السجل
    ├── server/                       # وحدات الخادم الآمن (Backend Only)
    │   ├── middleware/rateLimit.ts   # حماية ضد الإغراق (Rate Limiting)
    │   ├── routes/kycRoutes.ts       # مسار POST /api/kyc/verify للتحقق التلقائي
    │   └── kycVerifier.ts            # محرك الفحص الآلي للوثائق (Zero-Retention, store: false)
    └── components/
        ├── Header.tsx                # شريط التنقل العلوي والسفلي للجوال
        ├── layout/Footer.tsx         # تذييل إخلاء المسؤولية وروابط القانون الجزائري
        ├── feed/
        │   ├── MarketplaceHero.tsx     # الواجهة الافتتاحية وبانر الروتور فارغ
        │   ├── DriverReturnModePanel.tsx # وضع الروتور فارغ الذكي للسائقين (مطابقة المسار)
        │   └── ProximityFilterBar.tsx  # شريط رادار القرب (58 ولاية + المسافة + الفلاتر)
        ├── legal/
        │   └── LegalComplianceModal.tsx # مركز القانون الجزائري وحق تصدير البيانات (المادة 34)
        ├── admin/
        │   ├── AdminDashboard.tsx    # غلاف لوحة التحكم وتوجيه التبويبات
        │   ├── TeamManagementPanel.tsx # إدارة أعضاء الفريق والصلاحيات
        │   └── tabs/                 # تبويبات لوحة التحكم مقسمة بوضوح:
        │       ├── AdminOverviewTab.tsx
        │       ├── AdminListingsTab.tsx
        │       ├── AdminUsersTab.tsx
        │       ├── AdminReportsTab.tsx
        │       └── AdminSettingsTab.tsx
        ├── KycVerificationModal.tsx  # معالج التوثيق التلقائي (CNI + الكارت غريز)
        ├── AuthDisclaimerModal.tsx   # نافذة الدخول والموافقة الصريحة (المادة 07 من 18-07)
        ├── ChatWorkspace.tsx         # الدردشة المحمية ومشاركة الهاتف وتأكيد الاتفاق
        ├── ProfileView.tsx           # الملف الشخصي ومعرض الشاحنة والتقييمات
        ├── ListingCard.tsx           # بطاقة الإعلان
        ├── ListingDetailModal.tsx    # تفاصيل الإعلان وتقديم عرض خاص
        ├── PostListingModal.tsx      # نشر طلب بضاعة أو روتور فارغ (حماية دور السائق)
        ├── MandatoryRatingModal.tsx  # نافذة التقييم الإجباري
        └── ReportModal.tsx           # نافذة التبليغ السري
```

---

## 2. دليل التصحيح والتطوير السريع (أين تذهب عند تعديل أي قسم؟)

1. **تعديل قواعد القرب الجغرافي أو إضافة شروط للإعلانات:**
   - عدّل `src/utils/logistics.ts` وأضف اختباراً في `src/utils/logistics.test.ts`.
   - عدّل الواجهة في `src/components/feed/ProximityFilterBar.tsx` أو `src/components/PostListingModal.tsx`.
2. **تعديل أو إضافة بنود قانونية (القانون 18-07 / ANPDP / شروط الاستخدام):**
   - عدّل النصوص مباشرة في `src/data/algerianLegalClauses.ts` دون المساس بكود الواجهة.
3. **تطوير نظام التوثيق التلقائي (CNI / الكارت غريز / السجل التجاري):**
   - قواعد التقييم والحدود: `src/utils/kyc.ts`.
   - منطق الفحص الخادم والـ Schema: `src/server/kycVerifier.ts` و`src/server/routes/kycRoutes.ts`.
   - واجهة الرفع: `src/components/KycVerificationModal.tsx`.
4. **إضافة صلاحية جديدة أو تبويب جديد في لوحة التحكم:**
   - أضف الصلاحية في `src/types/marketplace.ts` و`src/utils/admin.ts`.
   - أنشئ ملف تبويب جديد داخل `src/components/admin/tabs/` واربطه في `AdminDashboard.tsx`.
   - أضف الإجراء الخادم/السحابي في `src/hooks/store/useAdminActions.ts`.
5. **إضافة مسار API جديد في الخادم (مثل إشعارات SMS أو بريد):**
   - أنشئ ملفاً جديداً داخل `src/server/routes/` وقم بربطه بسطر واحد داخل `server.ts`.

---

## 3. ضمانات الامتثال للقانون الجزائري (حماية بيانات العملاء)

- **القانون 18-07 (حماية المعطيات الشخصية — ANPDP):**
  - عزل أرقام الهواتف ومراجع الوثائق في مسار خاص `users/{uid}/private/contact` محمي بقواعد Firestore.
  - سياسة **صفر تخزين (Zero-Retention)** لصور بطاقة التعريف الوطنية والبطاقة الرمادية (`store: false` ومعالجة لحظية في الذاكرة المؤقتة فقط).
  - تمكين المستخدم من ممارسة **حق الولوج وتصدير بياناته (المادة 34)** عبر زر تحميل JSON في مركز الحماية القانونية.
- **القانون 18-05 (التجارة الإلكترونية) والقانون المدني:**
  - تثبيت صفة المنصة كوسيط تقني وإعلانات فقط مع إخلاء مسؤولية واضح عن التسعير والدفع وسلامة البضائع.
- **القانون 01-13 (النقل البري) وقانون الجمارك والقانون 09-04 (الجرائم المعلوماتية):**
  - بنود واضحة تلزم الناقلين بسلامة الكارت غريز والتأمين، وتلزم أصحاب البضائع بالوثائق القانونية وحظر المواد الممنوعة، مع نظام تبليغ وقائمة سوداء وسجل إداري (`auditLogs`).
