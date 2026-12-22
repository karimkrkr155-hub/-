# Router Control — Architecture Document (Phase 1)

**الحالة:** وثيقة معمارية للمرحلة الأولى فقط — **لم يتم ربط Firebase أو أي خدمة سحابية مدفوعة أو محرك شبكة فعلي بعد.**
**تاريخ الفحص الميداني:** 2026-12-22

---

## 1. ملخص تنفيذي وفصل المسؤوليات

نظام **Router Control** يتكوّن من 6 طبقات مستقلة ومترابطة. لا يجوز خلط دور السحابة بدور محرك الشبكة المحلي:

| الطبقة | المسؤولية الأساسية | أين تعمل؟ | الحالة الحالية (المرحلة 1) |
| :--- | :--- | :--- | :--- |
| 1. Web Application | واجهة إدارة عربية RTL، لوحة التحكم، الأشخاص، الأجهزة، الحصص، التقارير، ومركز المتابعة الهندسي | المتصفح / PWA | مركز المتابعة الهندسي فقط (المرحلة 1) |
| 2. Cloud Backend | المصادقة، تخزين السجلات، قواعد الصلاحيات، التجديد الشهري الآمن من التكرار، الإشعارات، وسجلات التشغيل | Firebase + Google Cloud | مخطط فقط — غير مربوط |
| 3. Network Engine | تطبيق الحظر الفعلي، حدود السرعة، SQM/QoS، وقياس الاستهلاك الفعلي لكل جهاز | جهاز Gateway محلي (OpenWrt / Linux) | غير منفّذ — يحتاج Hardware |
| 4. Gateway Integration | مزامنة السياسات من السحابة للـ Gateway، وإرسال قراءات الاستهلاك، والعمل المحلي عند انقطاع السحابة (Store-and-Forward) | WireGuard / قناة مشفّرة بين السحابة والـ Gateway | غير منفّذ — يحتاج Hardware وإعداد |
| 5. Monitoring & Analytics | مراقبة حالة الإنترنت وواجهات الشبكة، تصنيف حركة المرور (مع توضيح Unknown Traffic ومستوى الثقة)، والرسوم البيانية | Gateway + Firestore + Recharts | مخطط فقط |
| 6. Security Layer | حماية البيانات، Security Rules، منع فتح لوحة الراوتر على الإنترنت، حماية الأسرار، وتأكيد المسؤول قبل أي عملية حساسة | جميع الطبقات | توثيق المبادئ فقط |

> **قاعدة هندسية لا يمكن تجاوزها:** Firestore وCloud Run ليست مسؤولة عن قطع مرور الإنترنت. القطع الفعلي وتطبيق الحصص والسرعات يتم حصريًا داخل **Gateway** يمر عبره كل الترافيك المنزلي.

---

## 2. نتائج الفحص الفعلي لبيئة التطوير

تم فحص بيئة العمل الحالية بأوامر فحص مباشرة (Read-Only):

- **نظام التشغيل:** `Linux 4.19.0-gvisor x86_64` (حاوية Sandbox معزولة — لا تصلح للعمل كـ Gateway ولا تحتوي واجهات Ethernet منزلية حقيقية).
- **بيئة JavaScript/TypeScript:**
  - `node`: `v22.24.0`
  - `npm`: `10.9.9`
  - `bun`: `1.4.5`
- **أدوات متاحة على النظام:**
  - `git`: `2.34.1` (لكن المشروع غير مهيّأ كـ Git Repo حاليًا ولا يوجد remote لـ GitHub).
  - `firebase`: `/usr/local/bin/firebase` (CLI متاح، لكن SDK غير مثبت ولم يتم تهيئة مشروع Firebase).
  - `playwright-cli`: `/usr/local/bin/playwright-cli` (متاح مع Chromium headless داخل الحاوية لفحص الواجهة فعليًا).
  - `tc`: `/usr/sbin/tc` (ملف ثنائي موجود، لكن تشغيل سياسات `tc` حقيقية على شبكات منزلية غير ممكن داخل حاوية gVisor).
- **أدوات غير مثبتة / غير متاحة:**
  - `docker`: غير مثبت.
  - `vitest`: غير مثبت في `package.json` (تُستخدم `node:test` عبر `tsx --test` مؤقتًا في المرحلة 1 كاختبار وحدات بديل فوري ومُثبت بدون إضافة اعتماديات غير لازمة).
  - `playwright` (حزمة npm): غير مثبتة في `package.json` (متاح `playwright-cli` النظامي فقط).
  - `nft` (`nftables`): غير مثبت.
  - `dnsmasq`: غير مثبت.
  - `wg` (`WireGuard`): غير مثبت.
  - `openwrt`: غير متاح (نظام تشغيل لجهاز Gateway مستقل).
  - `Google Antigravity Agent`: غير متاح تلقائيًا داخل بيئة Google AI Studio؛ يُربط خارجيًا عبر GitHub أو ملفات المشروع.

---

## 3. هيكل الملفات المخطط للمشروع الكامل

```text
/
├── ARCHITECTURE.md                  # وثيقة المعمارية (تم الإنشاء - المرحلة 1)
├── TOOLS_INTEGRATION_MAP.md         # خريطة الأدوات الـ 37 (تم الإنشاء - المرحلة 1)
├── ENGINEERING_PROGRESS.md          # سجل التقدم والتقارير المستمر (تم الإنشاء - المرحلة 1)
├── index.html                       # مدخل HTML عربي RTL
├── metadata.json                    # تعريف المشروع
├── package.json                     # الاعتماديات والسكربتات
├── src/
│   ├── App.tsx                      # غلاف التطبيق الحالي (Engineering Execution Center)
│   ├── main.tsx
│   ├── index.css                    # Tailwind v4 والخطوط
│   ├── types/
│   │   └── engineering.ts           # أنواع بيانات المرحلة 1 (مُنفّذ)
│   ├── data/
│   │   └── engineeringData.ts       # سجل الـ 37 أداة والمهام والمعمارية والقرارات (مُنفّذ)
│   ├── utils/
│   │   ├── engineeringFilters.ts    # منطق الفلترة وحساب الإحصاءات وتصدير التقرير (مُنفّذ)
│   │   └── engineeringFilters.test.ts # اختبارات الوحدات (مُنفّذ)
│   └── components/                  # مكونات Engineering Execution Center (مُنفّذ)
│
├── [مخطط للمراحل القادمة — لم يُنشأ بعد]
├── src/features/                    # (المرحلة 2) أشخاص، أجهزة، خطوط، حصص، تقارير، إعدادات
├── src/services/firebase/           # (المرحلة 3) تهيئة Auth وFirestore
├── src/domain/quota/                # (المرحلة 4) محرك حساب الحصص والتجديد الشهري
├── firestore.rules                  # (المرحلة 3) قواعد الأمان
├── functions/                       # (المرحلة 4) Cloud Functions & Scheduled Renewal
└── gateway-agent/                   # (المرحلة 5+) وكيل OpenWrt/Linux (nftables, tc, accounting, WireGuard)
```

---

## 4. تصميم قاعدة البيانات الفعلي (Cloud Firestore — المرحلة 3)

> **حالة التنفيذ:** تم تهيئة المشروع `data-index-sc70r` والقاعدة `ai-studio-702e0dc3-6c9e-4bb3-b35c-a7abfa76ea42` (Enterprise Free Tier — بدون Billing) ونشر `firestore.rules`.

### توفيق أسماء الـ Collections بين مسودة المرحلة 1 ومتطلبات المرحلة 3:
- `persons` → **`people`**
- `quotaCycles` → **`quotas`** (مع قفل شهري مستقل **`monthlyCycles`**)
- `quotaAddons` → **`quotaAdditions`**
- `usageReadings` → **`usageRecords`**
- `gatewayStatus` → **`routerNodes`**

### الـ Collections المعتمدة في `firebase-blueprint.json` و`firestore.rules`:

| Collection | الحقول الأساسية (مختصر) | السياسة الأمنية (Security Rules) |
| :--- | :--- | :--- |
| `users` | `uid`, `email`, `displayName`, `role`, `personId`, `fcmTokens[]`, `createdAt`, `updatedAt` | قراءة المالك أو المسؤول فقط (عزل PII)؛ منع تعديل `role` من العميل |
| `admins` *(مساعد أمني)* | `uid`, `email`, `grantedByUid`, `grantedAt` | مرجع موثوق لصلاحيات المسؤول بدل Custom Claims |
| `people` | `id`, `name`, `roleLabel`, `monthlyBaseQuotaGB`, `status`, `activeLineId`, `ownerUid` | قراءة للمسؤول أو `ownerUid`؛ كتابة للمسؤول فقط |
| `devices` | `id`, `stableDeviceKey`, `label`, `hostname`, `macAddress`, `lastIp`, `personId`, `ownerUid`, `isNewBonusGranted`, `bonusGBGranted`, `accessState`, `usedBytesThisCycle` | إنشاء الجهاز مع منحة 3GB يشترط `existsAfter` لسجل `deviceBonuses/{stableDeviceKey}` في نفس Transaction |
| `deviceBonuses` *(مساعد أمني)* | `stableDeviceKey`, `firstDeviceId`, `firstPersonId`, `bonusGB`, `grantedByUid`, `grantedAt` | **Create-only** (`update/delete: false`) لمنع إعادة منح 3GB بعد حذف الجهاز وإعادة إنشائه |
| `lines` | `id`, `name`, `provider`, `wanInterface`, `routerModel`, `hardwareChecked`, `gatewayConnected`, `modePolicy`, `monthlyPlanGB`, `status` | قراءة محدودة للمُوثّقين؛ قائمة وتعديل للمسؤول فقط |
| `quotas` | `id`, `cycleId`, `personId`, `ownerUid`, `baseQuotaGB`, `addonQuotaGB`, `deviceBonusGB`, `usedBytes`, `resetApplied`, `idempotencyKey` | قراءة للمالك أو المسؤول؛ الكتابة للمسؤول ذريًا (يدعم `existsAfter` عند إنشاء الشخص) |
| `quotaAdditions` | `id`, `personId`, `ownerUid`, `cycleId`, `addedGB`, `addedByUid`, `addedByLabel`, `reason`, `expiresAtEndOfCycle` | **Create-only**؛ لا تُصفر الاستهلاك السابق وتنتهي بنهاية الدورة |
| `usageRecords` | `id`, `syncBatchId`, `gatewayId`, `stableDeviceKey`, `deviceId`, `personId`, `ownerUid`, `cycleId`, `uploadBytes`, `downloadBytes`, `source` | **Create-only** بمفتاح مانع للازدواجية عند التنقل بين APs |
| `monthlyCycles` | `id` (`YYYY-MM`), `cycleId`, `status`, `renewedByUid`, `peopleProcessedCount`, `executedAt` | **Create-only**؛ يمنع تنفيذ التجديد الشهري مرتين لنفس الدورة |
| `routerNodes` | `id`, `name`, `role`, `model`, `lineId`, `openwrtSupported`, `online`, `mode`, `pendingSyncCount`, `lastHeartbeatLabel` | وصول وإدارة للمسؤول فقط |
| `auditLogs` | `id`, `actorUid`, `actorLabel`, `action`, `targetLabel`, `detail`, `createdAt` | **Append-only** (`update/delete: false` حتى للمسؤول) |
| `systemSettings` | `id`, `exhaustionBehavior`, `countUploadAndDownload`, `countUsageDuringBypass`, `newDeviceBonusGB`, `lowQuotaAlertPercent`, `dataSourceNotice`, `updatedByUid` | تعديل للمسؤول فقط؛ حذف ممنوع |
| `test/connection` *(فحص)* | فحص الاتصال عند بدء التشغيل (`getDocFromServer`) | `allow get` فقط للمستند `connection`؛ `list/write: false` |

### قواعد الحصص التي سيتم تنفيذها واختبارها في المرحلة 4:
1. حصة أساسية شهرية لكل شخص، والمتبقي منها **لا يُرحّل** للشهر التالي.
2. إضافات يدوية (Add-ons) في أي وقت، **تنتهي بنهاية الشهر** ولا تصفر الاستهلاك السابق.
3. التجديد الشهري يعيد عداد الاستهلاك إلى صفر مع `idempotencyKey` (`personId + YYYY-MM`) لمنع التنفيذ المكرر.
4. الأجهزة الجديدة تحصل على **3GB مرة واحدة فقط** مرتبطة بالهوية المستقرة للجهاز.
5. عند نفاد الحصة يتم إيقاف الإنترنت وفق سياسة النظام (مع أولوية عدم قطع الشبكة المحلية أو تعريض الإدارة للخطر).
6. حفظ سجل تاريخي غير قابل للحذف (`auditLogs`) لكل عملية مالية/حصص/حظر.

---

## 5. تدفق البيانات والتعامل مع الانقطاع (Resilience & Bypass)

```text
[المسؤول / المستخدم]
        │ (HTTPS + Firebase Auth)
        ▼
[Web App / PWA] ──────► [Cloud Firestore & Cloud Functions]
                                    │
                       (قناة WireGuard مشفّرة)
                       (Sync Pull/Push + Idempotency)
                                    ▼
                        [Local Home Gateway: OpenWrt / Linux]
                         ├─ nftables (Allow / Block / Bypass)
                         ├─ tc + SQM (Rate Limit / QoS)
                         ├─ dnsmasq + DHCP (Discovery)
                         ├─ Traffic Accounting (Per-Device Identity)
                         ├─ nDPI (Optional Classification + Unknown)
                         └─ Local Queue (Offline Store-and-Forward)
                                    │
                         [جميع نقاط الوصول APs / Routers]
                                    │
                            [أجهزة المنزل]
```

- **عند انقطاع السحابة (Cloud Outage):** يستمر الـ Gateway بآخر سياسات محلية محفوظة ويخزن قراءات الاستهلاك محليًا (`Local Queue`) لمزامنتها بعد عودة الاتصال دون فقدان أو مضاعفة الحساب.
- **عند تعطل محرك التحكم (Fail-Safe / Bypass):** تُعطى أولوية لاستعادة الإنترنت عبر وضع **Hardware/Network Bypass** فعلي (توجيه المرور خارج جداول التقييد/الحظر في `nftables` أو عبر مسار الشبكة المخصص)، وليس مجرد تغيير لون زر في الواجهة.
- **منع تجاوز الحظر (Anti-Bypass / Roaming):** جميع نقاط الوصول (Access Points) تعمل كـ Bridge/AP Mode خلف الـ Gateway، مما يمنع الجهاز من تجاوز الحظر أو ازدواجية الحساب عند التنقل بين الغرف.

---

## 6. Decisions Required Before Network Engine Development

لا يمكن الانتقال لبناء **المرحلة 5 (Network Engine)** أو شراء أي أجهزة قبل حسم القرارات التالية من المسؤول:

1. **موديلات الراوترات والأجهزة الحالية بالمنزل:**
   - المطلوب: الموديل الدقيق ونسخة الهاردوير (Hardware Revision) لكل راوتر/مودم/AP موجود حاليًا.
   - السبب: التحقق هل يدعم أي منها `OpenWrt` رسميًا أو وضع `Bridge/AP Mode` أو واجهات إدارة برمجية موثوقة (لا نفترض الدعم دون فحص فعلي).
2. **مواصفات جهاز Gateway المطلوب:**
   - الحد الأدنى المقترح: جهاز مخصص يدعم Linux/OpenWrt بواجهتي شبكة Ethernet فعليتين على الأقل (`WAN` + `LAN`) — مثال: جهاز x86 Mini PC بمنفذي 1GbE/2.5GbE أو راوتر معتمد من جدول أجهزة OpenWrt بذاكرة RAM ≥ 512MB (ويُفضّل ≥ 1GB–2GB إذا تم تشغيل `nDPI` و`SQM` معًا على سرعات عالية) ومساحة تخزين ثابتة كافية لسجلات الـ Offline.
   - تحذير: جهاز كمبيوتر بواجهة Ethernet واحدة غير كافٍ للعمل كـ Gateway مباشر (إلا بتعقيد VLAN مع Managed Switch لا يُنصح به للبداية).
3. **متطلبات OpenWrt:**
   - التأكد من توفر نسخة مستقرة وحديثة من OpenWrt (Kernel متوافق مع `nftables` / `firewall4` و`kmod-sched-cake` لـ SQM و`wireguard-tools`).
   - التحقق من مساحة التخزين الفارغة لتشغيل وكيل `gateway-agent` وطابور التخزين المحلي عند انقطاع السحابة.
4. **طريقة توصيل الشبكة (Physical Topology):**
   - المسار الإلزامي: `ISP Modem/ONT (Bridge Mode إن أمكن) → Router Control Gateway (WAN/LAN) → Switch / All Access Points (AP Mode) → Home Devices`.
   - يجب تأكيد تعطيل DHCP على نقاط الوصول الثانوية لكي يكون الـ Gateway هو مصدر الـ DHCP الوحيد ويمر منه كل الترافيك المركزي.
5. **آلية Managed Mode وBypass:**
   - **Managed Mode:** تطبق `nftables` قواعد الحظر والحصص، و`tc/SQM` حدود السرعة، مع حساب الاستهلاك وتصنيف الترافيك.
   - **Bypass Mode:** وضع فعلي على مستوى الشبكة يسمح بتجاوز قيود الحصص/الحظر مؤقتًا (مثلاً لكل الأجهزة أو لجهاز معين محدد بالسياسة، أو كمسار إنقاذ عند الصيانة) مع تسجيل العملية في `auditLogs` وتحديد هل يُحتسب الاستهلاك أثناء الـ Bypass أم لا.
6. **عقبات تقنية لم يتم حسمها بعد:**
   - التعامل مع **Randomized MAC Addresses** في هواتف iOS/Android الحديثة (يتطلب سياسة تعريف مستقرة + Captive/Registration أو تفعيل Private Address Off لشبكة المنزل أو سياسة حظر للأجهزة غير المعرّفة).
   - حدود دقة **nDPI** مع التشفير (TLS 1.3 / DoH / QUIC) واستخدام VPN — لذلك سيُسجَّل `Unknown Traffic` مع مستوى الثقة ولن يُدّعى التعرف الكامل على كل التطبيقات.
   - تحديد سياسة الـ ISP للـ Upload/Download (هل الحصة تشمل مجموع الرفع + التنزيل؟).
   - حسم ميزانية السحابة قبل أي تفعيل لـ Firebase Blaze / Cloud Run / Cloud Functions / Cloud Scheduler / Secret Manager (مع التأكيد أن لا خدمة مدفوعة تُفعّل دون موافقة صريحة).
