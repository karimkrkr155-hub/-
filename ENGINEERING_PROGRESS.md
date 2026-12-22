# Router Control — Engineering Progress Log

**الحالة الحالية:** اكتملت **المرحلة 3 (ربط Firebase — P3-FB ONLY)** تقنيًا (**بانتظار مراجعة المسؤول وموافقته الصريحة قبل بدء المرحلة 4**)
**المراحل 4–10:** مقفلة ولم تبدأ بعد التزامًا بخطة التنفيذ الإلزامية.
**تاريخ آخر تحديث:** 2026-12-22

---

## ملخص حالة المراحل

| المرحلة | الاسم | الحالة | ملاحظات |
| :-: | :--- | :--- | :--- |
| 1 | تحليل وتجهيز المشروع | `Completed` | معتمدة من المسؤول |
| 2 | بناء التطبيق الأساسي | `Completed` | معتمدة من المسؤول |
| 3 | ربط Firebase (`P3-FB`) | `Completed` (بانتظار الاعتماد) | Auth (Google) + Firestore Enterprise (Free Tier، بدون Billing) + Rules منشورة + Transactions ذرية |
| 4 | تطوير منطق الحصص | `Not Started` | Cloud Functions / Cloud Scheduler لم تُفعّل بعد |
| 5 | بناء Network Engine | `Requires Hardware` | يحتاج حسم قرارات الهاردوير ومواصفات Gateway |
| 6 | تحليل التطبيقات والاستهلاك | `Requires Hardware` | يحتاج محرك شبكة فعلي |
| 7 | إدارة الراوترات | `Requires Hardware` | يحتاج موديلات الراوترات الفعلية للتحقق |
| 8 | الاتصال الخارجي (WireGuard) | `Requires Configuration` | يحتاج Gateway وإعداد مفاتيح مشفرة |
| 9 | الاختبارات النهائية | `Not Started` | تشمل اختبارات الانقطاع والـ Bypass والاستعادة |
| 10 | النشر والتشغيل | `Not Started` | ممنوع التفعيل المدفوع أو النشر دون موافقة المسؤول |

---

## تقرير المرحلة 3 النهائي (`P3-FB`)

### 1. الملفات التي تم إنشاؤها أو تعديلها
- **إعدادات Firebase والأمان:** `firebase-applet-config.json` (مولّد تلقائيًا عبر `ProvisionFirebase`)، `firebase.json`، `firebase-blueprint.json`، `security_spec.md`، `eslint.config.js`، `firestore.rules`، `firestore.rules.test.ts`، `.env.example`.
- **طبقة Firebase:** `src/services/firebase/config.ts`، `src/services/firebase/errors.ts`، `src/services/firebase/validation.ts`، `src/services/firebase/validation.test.ts`، `src/services/firebase/repository.ts`، `src/services/firebase/auth.tsx`.
- **الواجهة:** `src/components/ErrorBoundary.tsx`، `src/components/phase3/CloudControlBanner.tsx`، `src/components/phase2/SidebarLayout.tsx`، `src/App.tsx`، `src/main.tsx`.
- **التوثيق ومركز التنفيذ:** `src/data/engineeringData.ts`، `src/utils/engineeringFilters.ts`، `src/utils/engineeringFilters.test.ts`، `ARCHITECTURE.md`، `TOOLS_INTEGRATION_MAP.md`، `ENGINEERING_PROGRESS.md`.

### 2. الخدمات المتصلة فعليًا
- **Firebase Project:** `data-index-sc70r`
- **Cloud Firestore:** Enterprise Edition بالمعرف `ai-studio-702e0dc3-6c9e-4bb3-b35c-a7abfa76ea42`
- **Firebase Authentication:** Google Sign-In (`signInWithPopup`) فقط (دون كلمات مرور مخزّنة أو حسابات وهمية).
- **Security Rules:** منشورة فعليًا على قاعدة البيانات.
- **غير متصلة (التزامًا بحدود P3-FB):** لا Cloud Functions، لا Cloud Scheduler، لا Billing، لا Network Engine أو Gateway.

### 3. Collections والمخططات
الـ 11 Collection المطلوبة: `users`, `people`, `devices`, `lines`, `quotas`, `quotaAdditions`, `usageRecords`, `monthlyCycles`, `routerNodes`, `auditLogs`, `systemSettings`.
بالإضافة إلى: `deviceBonuses/{stableDeviceKey}` (سجل Create-Only يمنع إعادة منح 3GB بعد حذف الجهاز وإعادة إنشائه)، `admins/{uid}` (مرجع RBAC موثوق)، و`test/connection` (لفحص الاتصال عند التشغيل فقط).

### 4. Security Rules ونتائج التحقق
- تطبيق Default-Deny Catch-All + التحقق الإلزامي من `email_verified == true` + عزل PII في `users` + قفل `update/delete` في السجلات المالية والتدقيق (`auditLogs`, `deviceBonuses`, `monthlyCycles`, `quotaAdditions`, `usageRecords`) + منع `allow list: if isSignedIn()`.
- فحص `@firebase/eslint-plugin-security-rules`: **0 أخطاء / 0 تحذيرات**.
- اختبار `firestore.rules.test.ts` البنيوي (14 سيناريو Dirty Dozen): **7/7 نجحت**.
- **قيد بيئي صريح:** تشغيل **Firebase Emulator Suite** التفاعلي داخل هذه الحاوية غير ممكن لأن **`java` غير مثبتة** هنا؛ يمكن تشغيله محليًا بأمر `firebase emulators:exec --only auth,firestore "npx tsx --test firestore.rules.test.ts"` على جهاز يتوفر فيه JDK 17+.

### 5. نتائج الاختبارات الفعلية
- اختبارات الوحدات والبنية (`npx --yes tsx --test`): **21/21 نجحت** (`7` لاختبارات `firestore.rules.test.ts` البنيوية + `5` لمحرك الحصص + `4` لتحقق وتوحيد بيانات Firebase + `5` لمركز المتابعة الهندسي والـ 37 أداة).
- فحص قواعد الأمان (`npx eslint firestore.rules`): **0 أخطاء / 0 تحذيرات**.
- فحص الأنواع (`tsc --noEmit`) والبناء (`vite build`): **نجحا بدون أخطاء**.
- اختبار المتصفح الفعلي (`playwright-cli` على `1440×900` و`390×844`):
  - نجاح فحص الاتصال الحي `testConnection()` وظهور حالة **`متصل بـ Firestore`** على المشروع `data-index-sc70r`.
  - **0 أخطاء Console / 0 تحذيرات / 0 Overflow أفقي على الموبايل (`390 === 390`)**.
  - تم اكتشاف وإصلاح نصوص حالة قديمة في `OverviewSection.tsx` و`PhaseReportSection.tsx` و`ENVIRONMENT_FACTS` كانت لا تزال تشير للمرحلة 1/2.

### 6. المزامنة ومعالجة الأخطاء وعزل البيئات
- ثلاث بيئات منفصلة via `.env.example` (`development`, `emulator`, `production`) دون أي أسرار.
- المعاينة المحلية (`localStorage`) معزولة تمامًا ولا تُرفع إلى Firestore تلقائيًا.
- جميع عمليات الكتابة الأساسية (`addPerson`, `registerDevice`, `addQuotaAddon`, `runMonthlyRenewal`) تستخدم **Firestore `runTransaction`** ذرية.
- معالج `handleFirestoreError` موحّد لكل عملية مع رسائل عربية واضحة عند `offline` أو `permission-denied` أو `quota-exceeded` و`ErrorBoundary` للواجهة.

### 7. التكلفة الحالية وملاحظات Billing
- **التكلفة الحالية: 0$** (لا يوجد تفعيل Billing أو خدمات مدفوعة).
- حدود Firestore Enterprise المجانية اليومية: 50,000 قراءة / 40,000 كتابة / 50,000 تحديث لحظي يوميًا.
- Cloud Functions وCloud Scheduler وCloud Run قد تتطلب Billing في مراحل لاحقة ولن تُفعّل إلا بموافقة صريحة.

### 8. المشكلات أو العوائق المتبقية
- غياب `java` داخل حاوية التطوير يمنع تشغيل JVM لمحاكي Firestore Emulator هنا.
- لا يوجد مستودع GitHub مربوط بعد.
- قرارات الهاردوير (`Decisions Required Before Network Engine Development`) ما زالت مطلوبة قبل المرحلة 5.

### 9. الإعدادات اليدوية المطلوبة من المسؤول
- إضافة نطاق النشر الإنتاجي (إن وُجد لاحقًا) إلى **Authorized Domains** في Firebase Authentication.
- مراجعة `firestore.rules` واختبارها فعليًا داخل Emulator على جهاز محلي به Java قبل المشاركة العامة.
- الموافقة الصريحة قبل بدء **المرحلة 4** (Cloud Functions / Scheduler) أو ربط GitHub.
