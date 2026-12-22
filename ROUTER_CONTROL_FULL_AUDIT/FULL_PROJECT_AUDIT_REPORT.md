# تقرير المراجعة الهندسية والأمنية الشاملة — Router Control (`FULL_PROJECT_AUDIT_REPORT.md`)

- **نطاق المراجعة:** المراحل 1 و2 و3 (`P3-FB`) بالكامل
- **التفويض:** `AUDIT ONLY — NO NEW DEVELOPMENT PHASE`
- **تاريخ المراجعة:** 2026-12-22
- **حالة الكود الأصلي:** **لم يُعدَّل أو يُحذَف أي ملف من ملفات المشروع الأصلية**.
- **النسخة المنقّحة المرفقة:** `ROUTER_CONTROL_FULL_AUDIT/` + `ROUTER_CONTROL_FULL_AUDIT.zip` + `AUDIT_FILE_MANIFEST.md`

---

## 1. الملخص التنفيذي (Executive Summary)

يمتلك المشروع أساسًا هندسيًا ومعماريًا جيدًا جدًا بالنسبة لنهاية المرحلة الثالثة (`P3-FB`):
- فصل واضح بين **المعاينة المحلية المعزولة (`localStorage`)** وبين **Firebase Cloud Firestore**.
- تصميم قواعد أمان `firestore.rules` يتبع مبدأ الإغلاق الافتراضي (`default deny`) ويتحقق من `email_verified == true` ومن هوية المسؤول عبر `admins/{uid}` وليس من ادعاءات العميل، واجتاز `npx eslint firestore.rules` بدون أي أخطاء.
- نجاح جميع الاختبارات الآلية المتاحة في البيئة (**21/21 اختبارًا**)، وفحص الأنواع (`tsc --noEmit`)، وفحص الاعتماديات (`bun audit` على 475 حزمة = **0 ثغرات**)، والبناء الإنتاجي (`vite build`)، وفحص المتصفح الفعلي (`playwright-cli` على الديسكتوب `1440×900` والموبايل `390×844` بـ **0 أخطاء console** و**0 overflow أفقي**).

في المقابل، كشفت المراجعة الشاملة عن **5 ملاحظات عالية الخطورة (`High`)**، و**9 ملاحظات متوسطة (`Medium`)**، و**6 ملاحظات منخفضة (`Low`)**، و**7 ملاحظات معلوماتية (`Informational`)**، و**0 ثغرات حرجة (`Critical`)**. أبرز ما يحتاج معالجة قبل المرحلة الرابعة هو:
1. إصلاح الإرجاع المتفائل غير الحقيقي في عمليات الكتابة السحابية (`runCloudMutation`) حتى لا تُظهر الواجهة نجاحًا أخضر وتُفرغ النماذج قبل اكتمال معاملة Firestore.
2. معالجة حدود القراءة خارج المعاملة وسقف الـ 100 سجل في التجديد الشهري (`runMonthlyRenewalTransaction`).
3. استكمال دالة تسجيل الاستهلاك ومنع الازدواجية (`recordUsageTransaction`) الموصّفة في المخطط والقواعد ولكنها غير مبنية في الكود بعد.
4. تشغيل اختبارات قواعد الأمان ديناميكيًا على **Firebase Firestore Emulator** على جهاز يتوفر فيه `Java`، لأن الفحص الحالي ثابت/بنيوي فقط.

**التوصية:** تنفيذ جولة إصلاح وتحصين صغيرة ومحددة النطاق (**`P3.5-Hardening`**) قبل اعتماد بدء المرحلة الرابعة.

---

## 2. إجمالي الملفات التي تمت مراجعتها

تم جرد ومراجعة **53 ملفًا** بنسبة تغطية **100%** من كود التطبيق والخدمات والقواعد والاختبارات والإعدادات والتوثيق (التفصيل الكامل في `AUDIT_FILE_MANIFEST.md`):

| التصنيف | عدد الملفات | أمثلة رئيسية |
|---|---:|---|
| إعدادات المشروع والبناء والاعتماديات | 9 | `package.json`, `bun.lock`, `tsconfig.json`, `vite.config.ts`, `eslint.config.js`, `.env.example`, `.gitignore`, `metadata.json`, `index.html` |
| Firebase والقواعد والمخططات والأمان | 5 | `firebase-applet-config.json`, `firebase-blueprint.json`, `firebase.json`, `firestore.rules`, `security_spec.md` |
| التوثيق الهندسي الجذري | 3 | `ARCHITECTURE.md`, `ENGINEERING_PROGRESS.md`, `TOOLS_INTEGRATION_MAP.md` |
| الواجهات والمكونات (`src/components/**`, `src/App.tsx`, `src/main.tsx`, `src/index.css`) | 21 | صفحات المرحلة 2 (`phase2/*`), `CloudControlBanner.tsx`, مكونات مركز المتابعة الهندسي |
| منطق النطاق والبيانات والأنواع (`src/domain`, `src/data`, `src/types`, `src/utils`) | 6 | `quota.ts`, `engineeringData.ts`, `sandboxSeed.ts`, `domain.ts`, `engineering.ts`, `engineeringFilters.ts` |
| خدمات Firebase (`src/services/firebase/*`) | 5 | `auth.tsx`, `config.ts`, `errors.ts`, `repository.ts`, `validation.ts` |
| الاختبارات الآلية (`*.test.ts`) | 4 | `quota.test.ts`, `engineeringFilters.test.ts`, `validation.test.ts`, `firestore.rules.test.ts` |

*(المجموع الفعلي = **53 ملفًا** بالضبط: 18 ملفًا في الجذر + 35 ملفًا داخل `src/`.)*

---

## 3. الملفات أو الفحوصات التي لم يمكن تشغيلها بالكامل وأسباب ذلك

| الفحص / المكوّن | السبب التقني | الأثر والتوصية |
|---|---|---|
| **اختبارات التشغيل الفعلي لقواعد Firestore (Firebase Emulator Suite)** | عدم توفر بيئة `Java` داخل الحاوية (`NO_JAVA`)، وعدم تثبيت `@firebase/rules-unit-testing`. | ملف `firestore.rules.test.ts` يجري فحصًا ثابتًا/بنيويًا فقط (7/7) ولا يختبر الرفض الفعلي `PERMISSION_DENIED` من محرك القواعد وقت التشغيل. يجب تشغيله محليًا على جهاز فيه Java 17+. |
| **التكامل الفعلي مع الراوتر والشبكة (`Network Engine / Gateway`)** | غير مبني بعد (مخطط للمرحلة 5–6) ولا يوجد Hardware متصل في بيئة التطوير. | لا يوجد تحكم فعلي بالإنترنت أو قراءات استهلاك حقيقية من راوتر حاليًا. |
| **تجربة تسجيل الدخول بـ Google وتبديل الدور الكامل داخل المتصفح الآلي** | يتطلب حساب Google حقيقيًا ومصادقة تفاعلية عبر نافذة OAuth منبثقة غير متاحة للجلسة الآلية المجهولة. | تم التحقق من فحص الاتصال الحي بـ Firestore (`متصل بـ Firestore`) ومن عرض المعاينة المحلية، لكن يجب اختبار مسار تسجيل الدخول والعمليات السحابية يدويًا بحساب المسؤول وحساب عادي غير مسؤول. |
| **إنشاء الأرشيف عبر أمر `zip` من سطر الأوامر** | أداة `zip` غير مثبّتة (`NO_ZIP`). | تم إنشاء `ROUTER_CONTROL_FULL_AUDIT.zip` باستخدام مكتبة Python 3 القياسية `zipfile` (`ZIP_DEFLATED`) والتحقق من سلامته بالكامل بأمر `unzip -t`. |
| **فحص تاريخ Git / الفروع / CI** | لم تتم تهيئة مستودع Git أو ربط GitHub remote بعد (`git 2.34.1` مثبّت فقط). | لا يوجد سجل commits أو اختبارات CI/CD تلقائية حاليًا. |

---

## 4. النتائج الحرجة (`Critical`)

**العدد: 0 نتائج حرجة (`Critical`).**

أسباب عدم تصنيف أي بند كـ `Critical`:
- لا توجد مفاتيح سرية للخادم (`Private Key`, `Service Account`, كلمات مرور، رموز OAuth سرية، أو `GEMINI_API_KEY`) داخل المستودع أو في `dist/`.
- قواعد `firestore.rules` لا تحتوي أي قاعدة مفتوحة مثل `allow read, write: if true` أو `allow list: if isSignedIn()`.
- صلاحية المسؤول لا تعتمد على أي حقل `role` يرسله العميل، بل على `admins/{uid}` أو البريد المؤسس بشرط `request.auth.token.email_verified == true`.
- لا توجد ثغرات حقن HTML أو تنفيذ شيفرات خطيرة (`dangerouslySetInnerHTML`, `innerHTML`, `outerHTML`, `document.write`, `eval`, `new Function`, `window.alert`, `window.open` = **0 نتائج**).
- فحص الاعتماديات `bun audit` على 475 حزمة أعاد **0 ثغرات معروفة**.

*(ملاحظة مهمة: وجود 0 نتائج حرجة لا يعني جاهزية الإنتاج بعد، لأن البنود الخمسة ذات الشدة `High` أدناه تؤثر مباشرةً على سلامة البيانات ودقة واجهة التحكم والتحقق التشغيلي من الأمان.)*

---

## 5. النتائج الأمنية (`Security Findings`)

| المعرّف | الشدة | الملف والسطر | الوصف والمخاطر | الإصلاح المقترح |
|---|---|---|---|---|
| **H-5** | **High** | `firestore.rules.test.ts:1-60` (وعدم وجود `java`) | اختبارات قواعد الأمان الحالية هي **فحص بنيوي ثابت بالنصوص والتعبيرات النمطية فقط** وليست اختبارات تشغيل فعلية ضد محاكي Firestore. قائمة الـ 14 هجومًا الموثّقة في `security_spec.md` غير مختبرة ديناميكيًا بعد. | إضافة حزمة `@firebase/rules-unit-testing` وتشغيل اختبارات السماح/الرفض الحقيقية على Firebase Emulator على جهاز محلي أو ضمن GitHub Actions المزوّد بـ Java 17+. |
| **M-5** | **Medium** | `src/services/firebase/repository.ts:493` و`firestore.rules:357` | في `registerDeviceTransaction`، قيمة منحة الجهاز الجديد يتم تقليمها بين `1..100` (`Math.min(100, Math.max(1, Number(bonusAmountGB) || NEW_DEVICE_BONUS_GB))`) بدل فرض القيمة المعتمدة من `settings/global.newDeviceBonusGB` داخل المعاملة والقواعد. | قراءة `settings/global` داخل `runTransaction` وتمرير القيمة الرسمية `newDeviceBonusGB` فقط، وتقييدها بقاعدة تطابق إن أمكن. |
| **M-7** | **Medium** | `firestore.rules:29`, `src/services/firebase/validation.ts:6`, `src/services/firebase/auth.tsx:102-120` | البريد الإلكتروني المؤسِّس للمسؤول مكتوب بشكل صلب (`hardcoded`) في القواعد والواجهة. كذلك يتم كتابة `users/{uid}.role` عند إنشاء الملف الشخصي فقط دون مزامنته لاحقًا عند منح/سحب صلاحية `admins/{uid}`. *(القواعد تبقى آمنة لأنها تفحص `admins/{uid}` مباشرةً، لكن قد يحدث تباين بين الوثيقة والصلاحية الفعلية.)* | الاعتماد على `admins/{uid}` بعد التهيئة الأولى وتقليل الاعتماد على البريد المكتوب صلبًا، أو مزامنة حالة الدور في `users/{uid}` من لوحة إدارة المسؤولين عند الحاجة. |
| **M-9** | **Medium** | `firestore.rules:75-96` | دالة `isValidFcmTokens` تتحقق من العنصر الأول فقط (`[0]`) بسبب غياب الحلقات في لغة قواعد Firestore (مخاطر متبقية محدودة). أيضًا `lines.get` متاح لأي مستخدم موثّق بالمعرّف بينما `lines.list` للمسؤول فقط. | توثيق القيد بوضوح أو فرض التحقق الكامل عبر الخادم عند إضافة FCM في المرحلة 7، وتوحيد سياسة قراءة `lines` حسب حاجة المستخدم العادي. |
| **L-5** | **Low** | `firestore.rules` (دالة `isAdmin`) | استدعاء `exists(/databases/$(database)/documents/admins/$(request.auth.uid))` يستهلك قراءة داخل تقييم القواعد للحسابات غير المؤسِّسة (مقبول في الخطة المجانية ومحدود لطلب واحد). | مراقبة عدد القراءات عند توسع عدد المستخدمين مستقبلًا. |
| **I-1** | **Informational** | `firebase-applet-config.json:4` | يحتوي مفتاح Web SDK العام (`apiKey`) وهو معرّف عام لتطبيق الويب وليس سرًا خادميًا. تم تنقيحه بالكامل داخل نسخة المراجعة (`ROUTER_CONTROL_FULL_AUDIT/`). | ضبط قيود النطاق (HTTP referrer restrictions) على المفتاح في Google Cloud قبل أي إطلاق إنتاجي. |

---

## 6. النتائج المنطقية (`Logic Findings`)

| المعرّف | الشدة | الملف والسطر | الوصف والمخاطر | الإصلاح المقترح |
|---|---|---|---|---|
| **H-1** | **High** | `src/App.tsx:129-159` (السطر `158` تحديدًا) | الدالة `runCloudMutation` ترجع `{ ok: true, message: pendingMessage }` **بشكل متزامن وفوري** قبل انتهاء معاملة Firestore (`await task()`). نتيجةً لذلك، تعرض صفحات الأشخاص والأجهزة والخطوط والحصص شارة نجاح خضراء وتُفرغ حقول النماذج حتى لو فشلت العملية فعليًا في Firestore (انقطاع إنترنت، رفض صلاحية، تكرار دورة، إلخ). | تحويل معالجات العمليات (`onAddPerson`, `onRegisterDevice`, ...) إلى `Promise<ActionResult>` أو فصل حالة الإرسال (`pending`) عن حالة النجاح الفعلي (`succeeded`) وعدم مسح النموذج إلا بعد استجابة `ok: true` من Firestore. |
| **H-2** | **High** | `src/services/firebase/repository.ts:39, 779-835` | في `runMonthlyRenewalTransaction` تتم قراءة `peopleSnap` و`devicesSnap` عبر `getDocs` **خارج `runTransaction`** وبسقف صامت `MAX_LIST_LIMIT = 100`. أي شخص أو جهاز يُضاف بالتزامن أو يتجاوز الرقم 100 لن يُجدَّد مع أن قفل `monthlyCycles/{targetCycleId}` سيُنشَأ ويمنع إعادة المحاولة! *(كما أن حد الكتابة في معاملة Firestore الواحدة هو 500 عملية.)* | نقل التنفيذ للخادم أو Cloud Function بتقسيم دفعات (`WriteBatch` مع ترحيل `cursor`) أو التحقق الصريح من وجود صفحات إضافية ورفض الإقفال إذا فُقدت بيانات، وإغلاق الدورة السابقة `status: 'closed'` (أو الاعتماد على ترتيب `cycleId` تنازليًا ما دامت `monthlyCycles` مقفولة ضد التعديل). |
| **H-3** | **High** | `src/services/firebase/repository.ts` (غياب الدالة) | مجموعة `usageRecords` ومفاتيح منع الازدواجية `syncBatchId` مصممة في `firebase-blueprint.json` و`firestore.rules`، **لكن لا توجد أي دالة `recordUsageTransaction` منفَّذة في الكود حتى الآن**. | تنفيذ الدالة في المرحلة 3.5 أو قبل ربط الـ Gateway في المرحلة 6 مع اختبارات وحدة لمنع احتساب استهلاك الأجهزة المتنقلة مرتين. |
| **H-4** | **High** | `src/services/firebase/auth.tsx:102-120` | إذا سجّل مستخدم بريدًا غير مفعّل (`emailVerified === false`)، تتخطى الدالة إنشاء/مزامنة `users/{uid}` بصمت وتُبقيه بدور `member` مع تحويله إلى وضع `firebase` دون رسالة تنبيه واضحة تشرح سبب فشل القراءة/الكتابة لاحقًا. | إظهار رسالة واضحة بالعربية تشرح ضرورة تفعيل البريد الإلكتروني، وعدم التبديل التلقائي لوضع الكتابة السحابية لحساب غير مفعّل. |
| **M-3** | **Medium** | `PersonsPage.tsx:21`, `DevicesPage.tsx:29`, `QuotasPage.tsx:17,20` | القيم الافتراضية للقوائم المنسدلة (`lineId`, `personId`, `targetCycleId`) تُهيّأ مرة واحدة فقط عند mount باستخدام معرفات sandbox مثل `'line-home-main'` و`'person-karim'`. عند التبديل من المعاينة المحلية إلى Firestore تبقى المعرفات القديمة محددة. | مزامنة القيم الافتراضية عبر `useEffect` عندما تتغير `state.lines` أو `state.persons` أو `state.currentCycleId`، وإظهار حالة فارغة واضحة إذا كانت القائمة السحابية بلا سجلات. |
| **M-4** | **Medium** | `src/domain/quota.ts:280` مقابل `src/services/firebase/validation.ts:15-21` | تباين تطبيع `stableDeviceKey`: المحرك المحلي يستخدم `.trim().toLowerCase()` فقط، بينما محقق السحابة يستبدل `[:.\s]+` بشرطة `-` ويزيل الرموز الأخرى. نفس الـ MAC (`AA:BB:CC`) ينتج `'aa:bb:cc'` محليًا مقابل `'aa-bb-cc'` سحابيًا مما قد يكسر مطابقة سجل المنحة `deviceBonuses` عند الترحيل. | توحيد الدالة باستيراد `normalizeStableDeviceKey` من `src/services/firebase/validation.ts` (أو نقلها إلى `src/domain/`) واستخدامها في كلا المسارين. |
| **M-8** | **Medium** | `DashboardPage.tsx`, `PersonsPage.tsx`, `DevicesPage.tsx`, `ReportsPage.tsx` | عند فتح الوضع السحابي ووجود 0 سجلات في Firestore، تظهر الجداول والرسوم البيانية فارغة بدون رسالة توضيحية (`empty state`) تشرح للمستخدم أن عليه إضافة بيانات أو أن قراءات Gateway مؤجلة للمرحلة 5–6. | إضافة حالات فارغة (`Empty States`) واضحة وموجّهة لكل صفحة ورسوم `ReportsPage`. |

---

## 7. النتائج المعمارية وتباين التوثيق (`Architecture & Schema Drift`)

| المعرّف | الشدة | الملف والسطر | الوصف والمخاطر | الإصلاح المقترح |
|---|---|---|---|---|
| **M-1** | **Medium** | `src/data/engineeringData.ts:902, 953` و`src/components/ArchitectureDecisionsSection.tsx:130, 174` | تباين داخل واجهة **Engineering Execution Center**: ما زال `FIRESTORE_SCHEMA_SPECS` يعرض أسماء المرحلة 1 القديمة (`persons`, `quotaCycles`, `quotaAddons`, `usageReadings`, `trafficClassifications`, `gatewayStatus`) بدل الأسماء المعتمدة في المرحلة 3 (`people`, `quotas`, `quotaAdditions`, `usageRecords`, `monthlyCycles`, `routerNodes`, `deviceBonuses`, `admins`). كما أن `ARCHITECTURE_LAYERS` يعرض Firestore كـ "مخططة — غير مربوطة". | تحديث مصفوفات `engineeringData.ts` لتطابق `firebase-blueprint.json` و`firestore.rules` بدقة، وتفريق الحالة الفعلية لـ `Auth + Firestore` عن حالة `Gateway` غير المبني. |
| **M-2** | **Medium** | `src/App.tsx:66`, `src/services/firebase/repository.ts:321`, `DashboardPage.tsx:44`, `PersonsPage.tsx:56`, `ReportsPage.tsx:60` | تم تثبيت `isDemoPreview: true` حتى عند قراءة بيانات حقيقية من Cloud Firestore! نتيجةً لذلك تظهر لافتات **"بيانات معاينة محلية للاختبار فقط"** داخل بعض الصفحات أثناء العمل في الوضع السحابي. | تحويل الحقل إلى `dataSource: 'local_preview' | 'firebase'` (أو `isDemoPreview: boolean`) وتبديل النصوص والشارات تلقائيًا حسب المصدر النشط. |
| **M-6** | **Medium** | `src/services/firebase/repository.ts:143-144, 317-318` و`src/App.tsx:108-127` | يتم جلب مجموعتَي `routerNodes` و`monthlyCycles` من Firestore مع كل مزامنة (استهلاك قراءات)، ثم يتم تجاهلهما داخل `App.tsx` ولا تُعرضان في الواجهة. | تمريرهما إلى حالة الواجهة لعرض سجل الدورات المقفلة وحالة العقد المخططة، أو إيقاف جلبهما مؤقتًا حتى تجهز واجهة عرضهما لتقليل استهلاك القراءات. |
| **M-9 (معماري)** | **Medium** | `src/types/domain.ts:42` مقابل `firestore.rules:201` و`LinesPage.tsx:78` | نوع `LineRecord.status` يقبل `'planned' | 'disconnected'` فقط بينما القواعد والمخطط يقبلان `'connected'` أيضًا. و`LinesPage.tsx:78` يعرض النص `"غير متصل بـ Gateway"` بشكل ثابت بغض النظر عن `line.gatewayConnected`. | توحيد تعريف `status` بين `domain.ts` و`firebase-blueprint.json` وربط النص بحالة الحقل الفعلية. |
| **L-3** | **Low** | `index.html` و`metadata.json` | الوصف التعريفي ما زال يشير إلى *"المرحلة الأولى: الفحص والتوثيق المعماري"* رغم اكتمال المراحل 1 و2 و3. *(ملاحظة: يجب الإبقاء على `MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API` في `metadata.json` التزامًا بمتطلبات قالب المنصة مع توثيق أنها غير مستخدمة حاليًا.)* | تحديث نصوص `description` و`og:description` لتعكس حالة المرحلة الحالية عند الموافقة على التعديل. |
| **L-6** | **Low** | `.gitignore` | لا يتضمن استثناءً لمجلد `.playwright-cli/` أو ملفات `ROUTER_CONTROL_FULL_AUDIT*`. | إضافتهما إلى `.gitignore` قبل رفع المشروع إلى GitHub. |
| **I-3** | **Informational** | `src/App.tsx` | عند إعادة تحميل الصفحة لمستخدم مسجّل دخولًا، يبدأ التطبيق للحظات في `local_preview` حتى يعود رد `onAuthStateChanged` ثم يتحول إلى `firebase`. | إظهار حالة تحميل قصيرة (`جاري التحقق من الجلسة...`) لتفادي الوميض البصري. |

---

## 8. الكود المكرر أو غير المستخدم وملاحظات الأداء والواجهة (`Duplicate / Unused / Build`)

| المعرّف | الشدة | الملف والسطر | الملاحظة |
|---|---|---|---|
| **L-1** | **Low** | `src/components/TopNav.tsx` | المكوّن `TopNav` غير مستخدَم بالكامل في الواجهة الجديدة (المعتمدة على `SidebarLayout`)؛ يُستورَد منه النوع `export type SectionId` فقط في `EngineeringCenterWrapper.tsx` و`OverviewSection.tsx`. |
| **L-2** | **Low** | `src/services/firebase/repository.ts:597`, `src/services/firebase/auth.tsx:59,200`, `src/components/phase2/SettingsPage.tsx` | الدالة `deleteDeviceKeepingBonusLedgerTransaction` مُصدَّرة ولكنها غير مربوطة بأي زر في `DevicesPage.tsx` (لذا لا يمكن اختبار منع حذف الجهاز واستعادة منحة 3GB من الواجهة بعد). كما أن `firestoreDatabaseId` غير مستخدَم في `CloudControlBanner.tsx`، وإعداد `newDeviceBonusGB` غير مكشوف للتعديل في `SettingsPage.tsx`. |
| **L-4** | **Low** | `DashboardPage.tsx`, `PersonsPage.tsx`, `QuotasPage.tsx`, `ReportsPage.tsx`, `sandboxSeed.ts` | تكرار حساب `calculatePersonQuotaSnapshot` والبحث داخل `state.quotaCycles` في 4 صفحات مختلفة؛ بالإضافة إلى نمو مصفوفة `auditLogs` داخل `localStorage` بلا سقف أقصى. |
| **L-7** | **Low** | `CloudControlBanner.tsx` (رُصد عبر لقطة الموبايل `390×844`) | فاصل النقطة الوسطى `·` في رأس الشريط السحابي يلتف منفردًا على سطر جديد على شاشة الموبايل الضيقة (`audit-mobile.png`). |
| **I-4** | **Informational** | `vite build` (`dist/assets/index-CbLSkmem.js`) | حزمة JavaScript موحّدة بحجم **1,773.41 kB** (`502.39 kB` gzip) بدون تقسيم حزم (`code splitting` / dynamic import لـ Recharts ومركز المتابعة الهندسي). |
| **I-5** | **Informational** | `vite.config.ts:22:40` | تحذير Vite 8 حول استخدام `__dirname` بدل `import.meta.dirname` عند التحويل المستقبلي إلى `configLoader: 'native'`. |
| **I-6** | **Informational** | `package.json` | لا توجد سكربتات مخصصة مثل `"test"` أو `"lint:rules"` داخل `package.json` لتشغيل الاختبارات مباشرةً. |
| **I-7** | **Informational** | `src/data/engineeringData.ts` | تم التحقق من الأعداد الفعلية: **19 مهمة هندسية**، **37 أداة**، **10 مراحل**، **6 طبقات**، **11 مخطط Firestore في الواجهة** (قديمة)، و**6 قرارات شبكة مفتوحة** بانتظار المسؤول. |

---

## 9. نتائج الاختبارات الفعلية المنفذة (`Executed vs Not Executed`)

| الاختبار / الفحص | الأمر المستخدم | الحالة | النتيجة الفعلية |
|---|---|:---:|---|
| فحص ثغرات الاعتماديات | `bun audit` | **نُفّذ — ناجح** | `No vulnerabilities found (checked 475 packages)` |
| فحص قواعد أمان Firestore | `npx eslint firestore.rules` | **نُفّذ — ناجح** | **0 أخطاء / 0 تحذيرات** |
| اختبارات قواعد الأمان (بنيوي/ثابت) | `npx tsx --test firestore.rules.test.ts` | **نُفّذ — ناجح** | **7 / 7 اختبارات ناجحة** *(ثابت فقط وليس Emulator)* |
| اختبارات محرك الحصص | `npx tsx --test src/domain/quota.test.ts` | **نُفّذ — ناجح** | **5 / 5 اختبارات ناجحة** |
| اختبارات التحقق والتطبيع | `npx tsx --test src/services/firebase/validation.test.ts` | **نُفّذ — ناجح** | **4 / 4 اختبارات ناجحة** |
| اختبارات الفلترة والتقارير | `npx tsx --test src/utils/engineeringFilters.test.ts` | **نُفّذ — ناجح** | **5 / 5 اختبارات ناجحة** |
| **إجمالي اختبارات `tsx --test`** | — | **نُفّذ — ناجح** | **21 / 21 ناجحة، 0 فاشلة** (`748.75 ms`) |
| فحص أنواع TypeScript | `npm run lint` (`tsc --noEmit`) | **نُفّذ — ناجح** | خروج `0` بدون أخطاء |
| البناء الإنتاجي | `npm run build` (`vite build`) | **نُفّذ — ناجح** | `built in 1.12s` — 2,303 modules *(تحذير حجم حزمة 1.77 MB وتحذير `__dirname`)* |
| فحص الأسرار وأنماط XSS الخطيرة | `grep -rnIE` | **نُفّذ — ناجح** | **0** `dangerouslySetInnerHTML`/`innerHTML`/`eval`/`window.alert`/`window.open`/مفاتيح خاصة |
| فحص المتصفح الفعلي (Desktop & Mobile) | `playwright-cli` على `http://localhost:3000` | **نُفّذ — ناجح** | `1440×900` و`390×844`، اتجاه `rtl`، **0 overflow أفقي**، **0 أخطاء Console**، فحص اتصال حي `متصل بـ Firestore` |
| اختبارات التشغيل الفعلي لقواعد Firestore | Firebase Emulator Suite | **لم يُنفّذ** | `java` غير متوفر في بيئة الحاوية (`NO_JAVA`) |
| اختبارات الراوتر والشبكة الفعلية | Hardware / OpenWrt Gateway | **لم يُنفّذ** | خارج النطاق الحالي (مخطط للمرحلة 5–6) |

---

## 10. خطة الإصلاحات المقترحة مرتبة حسب الأولوية (لم تُنفّذ بعد)

### الأولوية 1 — `High` (مقترحة في سبرنت تحصين `P3.5-Hardening` قبل المرحلة 4)
1. **H-1 (`src/App.tsx:129-159`)**: تحويل `runCloudMutation` لانتظار النتيجة الفعلية من Firestore قبل إظهار رسالة نجاح خضراء أو تفريغ الحقول.
2. **H-2 (`src/services/firebase/repository.ts:39, 779-835`)**: معالجة التجديد الشهري بأمان بدون فقدان بيانات عند التزامن أو تجاوز 100 سجل (مع معالجة حدود 500 كتابة لكل معاملة).
3. **H-3 (`src/services/firebase/repository.ts`)**: تنفيذ دالة `recordUsageTransaction` مع `syncBatchId` لمنع احتساب استهلاك الأجهزة المتنقلة مرتين.
4. **H-4 (`src/services/firebase/auth.tsx:102-120`)**: منع التبديل الصامت لوضع `firebase` لحساب بريد غير مفعّل وإظهار رسالة واضحة.
5. **H-5 (`firestore.rules.test.ts` + Emulator)**: تشغيل الـ 14 اختبارًا سلبيًا ديناميكيًا على Firebase Emulator على جهاز يتوفر فيه Java 17+.

### الأولوية 2 — `Medium`
6. **M-2 (`App.tsx:66`, `repository.ts:321`, صفحات `phase2/*`)**: فصل `isDemoPreview` عن البيانات السحابية الحقيقية وإزالة نصوص "معاينة محلية" عند الاتصال بـ Firestore.
7. **M-1 (`engineeringData.ts:902,953`)**: تحديث جدول المخططات والطبقات داخل `Engineering Execution Center` لمطابقة المرحلة 3.
8. **M-3 (`PersonsPage.tsx`, `DevicesPage.tsx`, `QuotasPage.tsx`)**: تحديث قيم القوائم المنسدلة تلقائيًا عند تبديل المصدر إلى Firestore.
9. **M-4 (`domain/quota.ts:280`)**: توحيد تطبيع `stableDeviceKey` بين المحرك المحلي والسحابي.
10. **M-5 (`repository.ts:493`)**: فرض `newDeviceBonusGB` من `settings/global` داخل المعاملة بدل تقليمه بين `1..100` من معامل الدالة.
11. **M-6 (`App.tsx:108-127`)**: استهلاك `routerNodes` و`monthlyCycles` في الواجهة أو تأجيل جلبهما لتوفير قراءات.
12. **M-7 (`auth.tsx`, `firestore.rules`)**: تقليل الاعتماد على البريد المكتوب صلبًا ومزامنة `users/{uid}.role` عند إدارة `admins/{uid}`.
13. **M-8 (`phase2/*`)**: إضافة `Empty States` واضحة للوضع السحابي الفارغ ولرسوم `ReportsPage`.
14. **M-9 (`types/domain.ts:42`, `LinesPage.tsx:78`, `firestore.rules:75-96`)**: توحيد `LineRecord.status` مع القواعد والمخطط، وربط نص حالة Gateway بالحقل الفعلي، وتشديد فحص `fcmTokens` عند المرحلة 7.

### الأولوية 3 — `Low` و`Informational`
15. **L-1**: نقل `SectionId` إلى `src/types/engineering.ts` وحذف `TopNav.tsx` غير المستخدَم.
16. **L-2**: ربط زر حذف الجهاز عبر `deleteDeviceKeepingBonusLedgerTransaction` لاختبار حفظ سجل المنحة 3GB من الواجهة، وإتاحة تعديل `newDeviceBonusGB` في `SettingsPage.tsx`.
17. **L-3 & L-6**: تحديث أوصاف `index.html` و`metadata.json` وإضافة `.playwright-cli/` و`ROUTER_CONTROL_FULL_AUDIT*` إلى `.gitignore`.
18. **L-4 & L-7**: توحيد حساب لقطات الحصص عبر hook/selector واحد، وتحديد حد أقصى لسجل `auditLogs` المحلي، وإصلاح التفاف النقطة `·` في `CloudControlBanner` على شاشة الموبايل.
19. **I-3 / I-4 / I-5 / I-6**: إضافة حالة تحميل أولية للجلسة، تقسيم الحزمة (`code splitting`) لتقليل حجم 1.77 MB، تحديث `__dirname` في `vite.config.ts`، وإضافة سكربتات `test` و`lint:rules` في `package.json`.

---

## 11. الإصلاحات المنفّذة فعليًا داخل المشروع الأصلي

**لا يوجد (0 تعديلات).**

التزامًا التام بالتفويض **`AUDIT ONLY — NO NEW DEVELOPMENT PHASE`**:
- لم يُعدَّل أو يُحذَف أي ملف أصلي داخل المشروع (`src/*`, `firestore.rules`, `package.json`, إلخ).
- التعديلات الوحيدة المنشأة هي مخرجات المراجعة الأربعة المطلوبة:
  1. `ROUTER_CONTROL_FULL_AUDIT/` (نسخة كود منقّحة خالية من الأسرار والبريد الشخصي)
  2. `ROUTER_CONTROL_FULL_AUDIT.zip`
  3. `AUDIT_FILE_MANIFEST.md`
  4. `FULL_PROJECT_AUDIT_REPORT.md`

---

## 12. القرارات والمخاطر التي تتطلب موافقة المسؤول قبل المرحلة الرابعة

1. **هل توافق على تنفيذ سبرنت تحصين وإصلاح صغير (`P3.5-Hardening`) لمعالجة البنود `H-1` إلى `H-4` والبنود `M-1` إلى `M-4` قبل البدء في المرحلة الرابعة؟** (موصى به بشدة.)
2. **هل ستتمكن من تشغيل اختبارات Firebase Emulator (`H-5`) محليًا على جهاز يتوفر فيه `Java 17+` أو عبر GitHub Actions عند ربط المستودع؟**
3. **سياسة إغلاق الدورة الشهرية (`H-2`):** هل تفضّل إبقاء `monthlyCycles` مقفولة ضد التعديل والاعتماد على ترتيب `cycleId` تنازليًا، أم السماح للمسؤول فقط بنقل الحالة `active → closed`، مع نقل التنفيذ الجماعي لاحقًا إلى Cloud Functions / الخادم؟
4. **قرارات المرحلة 5 (Network Engine & Hardware) — لا تزال مفتوحة وتمنع البدء الفعلي في التحكم بالشبكة قبل حسمها:**
   - نوع وطراز الراوتر المستهدف وهل يدعم OpenWrt.
   - طوبولوجيا الشبكة المنزلية (Inline / Gateway).
   - آلية التعامل مع العنوان العشوائي (`Randomized MAC`).
   - نطاق تصنيف البيانات (`nDPI` / DNS) وسياسة الخصوصية.
   - قرار تفعيل خطة Billing عند الحاجة لـ Cloud Functions أو التنبيهات السحابية.
