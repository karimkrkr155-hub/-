import type {
  DeviceAccessState,
  DeviceRecord,
  GatewayModePolicy,
  LineRecord,
  PersonQuotaSnapshot,
  PersonRecord,
  QuotaCycleRecord,
  RouterControlSandboxState,
} from '../types/domain';

export const BYTES_PER_GB = 1024 * 1024 * 1024;
export const NEW_DEVICE_BONUS_GB = 3;

export function bytesToGB(bytes: number): number {
  return Math.round((Math.max(0, bytes) / BYTES_PER_GB) * 100) / 100;
}

export function gbToBytes(gb: number): number {
  return Math.max(0, Math.round(gb * BYTES_PER_GB));
}

export function makeIdempotencyKey(personId: string, cycleId: string): string {
  return `${personId}__${cycleId}`;
}

export function makeCycleRecord(
  person: PersonRecord,
  cycleId: string,
  deviceBonusGB = 0,
  usedBytes = 0,
  addonQuotaGB = 0,
  nowIso = new Date().toISOString()
): QuotaCycleRecord {
  return {
    id: cycleId,
    personId: person.id,
    baseQuotaGB: person.monthlyBaseQuotaGB,
    addonQuotaGB,
    deviceBonusGB,
    usedBytes,
    resetApplied: false,
    idempotencyKey: makeIdempotencyKey(person.id, cycleId),
    updatedAt: nowIso,
  };
}

export function getNextCycleId(cycleId: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(cycleId.trim());
  if (!match) {
    throw new Error(`Invalid cycleId format: ${cycleId}`);
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (month < 1 || month > 12) {
    throw new Error(`Invalid month in cycleId: ${cycleId}`);
  }
  if (month === 12) {
    return `${year + 1}-01`;
  }
  return `${year}-${String(month + 1).padStart(2, '0')}`;
}

export function calculatePersonQuotaSnapshot(
  cycle: QuotaCycleRecord | undefined,
  person: PersonRecord,
  lowQuotaAlertPercent = 85
): PersonQuotaSnapshot {
  const baseQuotaGB = cycle ? cycle.baseQuotaGB : person.monthlyBaseQuotaGB;
  const addonQuotaGB = cycle ? cycle.addonQuotaGB : 0;
  const deviceBonusGB = cycle ? cycle.deviceBonusGB : 0;
  const totalAllowedGB = Math.round((baseQuotaGB + addonQuotaGB + deviceBonusGB) * 100) / 100;
  const usedGB = cycle ? bytesToGB(cycle.usedBytes) : 0;
  const remainingGB = Math.max(0, Math.round((totalAllowedGB - usedGB) * 100) / 100);
  const usagePercent =
    totalAllowedGB <= 0 ? (usedGB > 0 ? 100 : 0) : Math.min(100, Math.round((usedGB / totalAllowedGB) * 1000) / 10);
  const isExhausted = totalAllowedGB > 0 ? usedGB >= totalAllowedGB : true;
  const isLowQuota = !isExhausted && usagePercent >= lowQuotaAlertPercent;

  return {
    personId: person.id,
    cycleId: cycle ? cycle.id : '',
    baseQuotaGB,
    addonQuotaGB,
    deviceBonusGB,
    totalAllowedGB,
    usedGB,
    remainingGB,
    usagePercent,
    isExhausted,
    isLowQuota,
  };
}

export interface ActionResult {
  state: RouterControlSandboxState;
  ok: boolean;
  message: string;
}

export function addPerson(
  state: RouterControlSandboxState,
  input: { name: string; roleLabel: string; monthlyBaseQuotaGB: number; activeLineId: string },
  nowIso = new Date().toISOString()
): ActionResult {
  const cleanName = input.name.trim();
  if (!cleanName) {
    return { state, ok: false, message: 'اسم الشخص مطلوب.' };
  }
  if (!Number.isFinite(input.monthlyBaseQuotaGB) || input.monthlyBaseQuotaGB <= 0) {
    return { state, ok: false, message: 'الحصة الأساسية الشهرية يجب أن تكون رقمًا أكبر من صفر.' };
  }
  const personId = `person-${Date.now()}-${state.persons.length + 1}`;
  const person: PersonRecord = {
    id: personId,
    name: cleanName,
    roleLabel: input.roleLabel.trim() || 'عضو',
    monthlyBaseQuotaGB: Math.round(input.monthlyBaseQuotaGB * 100) / 100,
    status: 'active',
    activeLineId: input.activeLineId || (state.lines[0]?.id ?? 'line-1'),
    createdAt: nowIso,
  };
  const cycle = makeCycleRecord(person, state.currentCycleId, 0, 0, 0, nowIso);

  return {
    ok: true,
    message: `تمت إضافة "${cleanName}" بحصة أساسية ${person.monthlyBaseQuotaGB} GB للدورة ${state.currentCycleId}.`,
    state: {
      ...state,
      persons: [...state.persons, person],
      quotaCycles: [...state.quotaCycles, cycle],
      auditLogs: [
        {
          id: `log-${Date.now()}-p`,
          actor: 'مسؤول محلي (معاينة)',
          action: 'PERSON_ADDED',
          targetLabel: cleanName,
          detail: `حصة أساسية شهرية: ${person.monthlyBaseQuotaGB} GB (لا تُرحّل للشهر التالي).`,
          createdAt: nowIso,
        },
        ...state.auditLogs,
      ],
    },
  };
}

export function updatePersonBaseQuota(
  state: RouterControlSandboxState,
  personId: string,
  newBaseQuotaGB: number,
  nowIso = new Date().toISOString()
): ActionResult {
  if (!Number.isFinite(newBaseQuotaGB) || newBaseQuotaGB <= 0) {
    return { state, ok: false, message: 'يجب إدخال قيمة حصة أساسية أكبر من صفر.' };
  }
  const person = state.persons.find((p) => p.id === personId);
  if (!person) {
    return { state, ok: false, message: 'الشخص غير موجود.' };
  }
  const rounded = Math.round(newBaseQuotaGB * 100) / 100;
  return {
    ok: true,
    message: `تم تحديث الحصة الأساسية لـ "${person.name}" إلى ${rounded} GB دون تصفير الاستهلاك.`,
    state: {
      ...state,
      persons: state.persons.map((p) =>
        p.id === personId ? { ...p, monthlyBaseQuotaGB: rounded } : p
      ),
      quotaCycles: state.quotaCycles.map((c) =>
        c.personId === personId && c.id === state.currentCycleId
          ? { ...c, baseQuotaGB: rounded, updatedAt: nowIso }
          : c
      ),
      auditLogs: [
        {
          id: `log-${Date.now()}-pq`,
          actor: 'مسؤول محلي (معاينة)',
          action: 'PERSON_QUOTA_UPDATED',
          targetLabel: person.name,
          detail: `تعديل الحصة الأساسية من ${person.monthlyBaseQuotaGB} GB إلى ${rounded} GB (الاستهلاك السابق محفوظ).`,
          createdAt: nowIso,
        },
        ...state.auditLogs,
      ],
    },
  };
}

/**
 * Manual add-on policy:
 * - Can be added anytime during the cycle.
 * - Expires at the end of the current cycle.
 * - NEVER resets previous usage.
 */
export function addQuotaAddon(
  state: RouterControlSandboxState,
  input: { personId: string; addedGB: number; reason: string },
  nowIso = new Date().toISOString()
): ActionResult {
  const person = state.persons.find((p) => p.id === input.personId);
  if (!person) {
    return { state, ok: false, message: 'يرجى اختيار شخص صحيح.' };
  }
  if (!Number.isFinite(input.addedGB) || input.addedGB <= 0) {
    return { state, ok: false, message: 'كمية الإضافة يجب أن تكون أكبر من صفر جيجابايت.' };
  }
  const addedGB = Math.round(input.addedGB * 100) / 100;
  const reason = input.reason.trim() || 'إضافة رصيد يدوية';

  const existingCycle = state.quotaCycles.find(
    (c) => c.personId === person.id && c.id === state.currentCycleId
  );
  const nextCycles = existingCycle
    ? state.quotaCycles.map((c) =>
        c.personId === person.id && c.id === state.currentCycleId
          ? {
              ...c,
              addonQuotaGB: Math.round((c.addonQuotaGB + addedGB) * 100) / 100,
              updatedAt: nowIso,
            }
          : c
      )
    : [
        ...state.quotaCycles,
        makeCycleRecord(person, state.currentCycleId, 0, 0, addedGB, nowIso),
      ];

  return {
    ok: true,
    message: `تمت إضافة ${addedGB} GB إلى "${person.name}" (تنتهي بنهاية ${state.currentCycleId} ولم يُصفّر الاستهلاك السابق).`,
    state: {
      ...state,
      quotaCycles: nextCycles,
      quotaAddons: [
        {
          id: `addon-${Date.now()}-${state.quotaAddons.length + 1}`,
          personId: person.id,
          cycleId: state.currentCycleId,
          addedGB,
          addedBy: 'مسؤول محلي (معاينة)',
          reason,
          expiresAtEndOfCycle: true,
          createdAt: nowIso,
        },
        ...state.quotaAddons,
      ],
      auditLogs: [
        {
          id: `log-${Date.now()}-ad`,
          actor: 'مسؤول محلي (معاينة)',
          action: 'ADDON_ADDED',
          targetLabel: person.name,
          detail: `إضافة يدوية +${addedGB} GB (${reason}) — تنتهي نهاية الشهر ولا تصفر الاستهلاك السابق.`,
          createdAt: nowIso,
        },
        ...state.auditLogs,
      ],
    },
  };
}

/**
 * New device policy:
 * - Grants 3GB bonus ONCE ONLY tied to normalized stableDeviceKey.
 * - Never grants twice even if device is re-added under another IP/record.
 */
export function registerDevice(
  state: RouterControlSandboxState,
  input: {
    label: string;
    stableDeviceKey: string;
    hostname: string;
    macAddress: string;
    lastIp: string;
    personId: string;
  },
  nowIso = new Date().toISOString()
): ActionResult {
  const cleanLabel = input.label.trim();
  const cleanKey = input.stableDeviceKey.trim().toLowerCase();
  if (!cleanLabel) {
    return { state, ok: false, message: 'اسم الجهاز مطلوب.' };
  }
  if (!cleanKey) {
    return { state, ok: false, message: 'المعرف المستقر للجهاز (stableDeviceKey) مطلوب.' };
  }
  const person = state.persons.find((p) => p.id === input.personId);
  if (!person) {
    return { state, ok: false, message: 'يرجى اختيار الشخص المرتبط بالجهاز.' };
  }

  const alreadyGranted = state.grantedBonusDeviceKeys.includes(cleanKey);
  const bonusGB = alreadyGranted ? 0 : state.settings.newDeviceBonusGB || NEW_DEVICE_BONUS_GB;

  const newDevice: DeviceRecord = {
    id: `dev-${Date.now()}-${state.devices.length + 1}`,
    stableDeviceKey: cleanKey,
    label: cleanLabel,
    hostname: input.hostname.trim() || cleanLabel,
    macAddress: input.macAddress.trim().toUpperCase() || '00:00:00:00:00:00',
    lastIp: input.lastIp.trim() || 'غير مسند (معاينة)',
    personId: person.id,
    isNewBonusGranted: !alreadyGranted,
    bonusGBGranted: bonusGB,
    accessState: 'allowed',
    usedBytesThisCycle: 0,
    lastSeenLabel: 'مضاف في وضع المعاينة المحلية',
    createdAt: nowIso,
  };

  const nextGrantedKeys = alreadyGranted
    ? state.grantedBonusDeviceKeys
    : [...state.grantedBonusDeviceKeys, cleanKey];

  const existingCycle = state.quotaCycles.find(
    (c) => c.personId === person.id && c.id === state.currentCycleId
  );
  const nextCycles =
    bonusGB > 0
      ? existingCycle
        ? state.quotaCycles.map((c) =>
            c.personId === person.id && c.id === state.currentCycleId
              ? {
                  ...c,
                  deviceBonusGB: Math.round((c.deviceBonusGB + bonusGB) * 100) / 100,
                  updatedAt: nowIso,
                }
              : c
          )
        : [
            ...state.quotaCycles,
            makeCycleRecord(person, state.currentCycleId, bonusGB, 0, 0, nowIso),
          ]
      : state.quotaCycles;

  return {
    ok: true,
    message: alreadyGranted
      ? `تمت إضافة "${cleanLabel}" دون منح 3GB جديدة لأن الهوية (${cleanKey}) استهلكت المنحة سابقًا.`
      : `تمت إضافة "${cleanLabel}" ومنح ${bonusGB} GB مرة واحدة لهوية الجهاز (${cleanKey}).`,
    state: {
      ...state,
      devices: [newDevice, ...state.devices],
      grantedBonusDeviceKeys: nextGrantedKeys,
      quotaCycles: nextCycles,
      auditLogs: [
        {
          id: `log-${Date.now()}-dv`,
          actor: 'مسؤول محلي (معاينة)',
          action: alreadyGranted ? 'DEVICE_BONUS_SKIPPED' : 'DEVICE_BONUS_GRANTED',
          targetLabel: cleanLabel,
          detail: alreadyGranted
            ? `لم تُمنح 3GB لأن المعرف المستقر (${cleanKey}) سبق منحه.`
            : `منح ترحيبية +${bonusGB} GB مرة واحدة للمعرف المستقر (${cleanKey}) لصالح ${person.name}.`,
          createdAt: nowIso,
        },
        ...state.auditLogs,
      ],
    },
  };
}

export function setDeviceAccessState(
  state: RouterControlSandboxState,
  deviceId: string,
  nextState: DeviceAccessState,
  nowIso = new Date().toISOString()
): ActionResult {
  const device = state.devices.find((d) => d.id === deviceId);
  if (!device) {
    return { state, ok: false, message: 'الجهاز غير موجود.' };
  }
  const labels: Record<DeviceAccessState, string> = {
    allowed: 'مسموح (سياسة)',
    blocked: 'محظور (سياسة)',
    bypass: 'Bypass (سياسة)',
  };
  return {
    ok: true,
    message: `تم تحديث حالة السياسة للجهاز "${device.label}" إلى "${labels[nextState]}" — التنفيذ الفعلي يتطلب Gateway في المرحلة 5.`,
    state: {
      ...state,
      devices: state.devices.map((d) =>
        d.id === deviceId ? { ...d, accessState: nextState } : d
      ),
      auditLogs: [
        {
          id: `log-${Date.now()}-ac`,
          actor: 'مسؤول محلي (معاينة)',
          action: 'DEVICE_ACCESS_CHANGED',
          targetLabel: device.label,
          detail: `تغيير السياسة من ${device.accessState} إلى ${nextState} (محاكاة واجهة فقط — لم يُقطع إنترنت فعلي).`,
          createdAt: nowIso,
        },
        ...state.auditLogs,
      ],
    },
  };
}

/**
 * Idempotent monthly renewal policy:
 * - Cannot run twice for the same targetCycleId.
 * - Expires all manual add-ons and one-time bonuses from previous cycle.
 * - Remaining base quota DOES NOT roll over.
 * - Resets usage counters to zero for the new cycle.
 */
export function runMonthlyRenewal(
  state: RouterControlSandboxState,
  targetCycleId: string,
  nowIso = new Date().toISOString()
): ActionResult {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(targetCycleId)) {
    return { state, ok: false, message: 'صيغة الدورة غير صحيحة (المتوقع YYYY-MM).' };
  }

  if (
    state.executedRenewalCycles.includes(targetCycleId) ||
    targetCycleId === state.currentCycleId
  ) {
    return {
      ok: false,
      message: `تم منع التكرار: الدورة ${targetCycleId} تم تنفيذها أو هي الدورة النشطة بالفعل.`,
      state: {
        ...state,
        auditLogs: [
          {
            id: `log-${Date.now()}-dup`,
            actor: 'محرك الحصص (محلي)',
            action: 'MONTHLY_RENEWAL_SKIPPED_DUPLICATE',
            targetLabel: targetCycleId,
            detail: `منع تنفيذ التجديد الشهري المكرر لنفس الدورة (${targetCycleId}).`,
            createdAt: nowIso,
          },
          ...state.auditLogs,
        ],
      },
    };
  }

  const newCycles: QuotaCycleRecord[] = state.persons.map((person) => ({
    id: targetCycleId,
    personId: person.id,
    baseQuotaGB: person.monthlyBaseQuotaGB,
    addonQuotaGB: 0, // Add-ons expire at end of previous month
    deviceBonusGB: 0, // One-time bonuses do not re-grant or roll over
    usedBytes: 0, // Usage resets to zero
    resetApplied: true,
    idempotencyKey: makeIdempotencyKey(person.id, targetCycleId),
    updatedAt: nowIso,
  }));

  return {
    ok: true,
    message: `تم التجديد الشهري للدورة ${targetCycleId}: تصفير الاستهلاك، إنهاء الإضافات السابقة، وعدم ترحيل المتبقي من الحصة الأساسية.`,
    state: {
      ...state,
      currentCycleId: targetCycleId,
      executedRenewalCycles: [...state.executedRenewalCycles, targetCycleId],
      quotaCycles: [...state.quotaCycles, ...newCycles],
      devices: state.devices.map((d) => ({ ...d, usedBytesThisCycle: 0 })),
      auditLogs: [
        {
          id: `log-${Date.now()}-rn`,
          actor: 'محرك الحصص (محلي)',
          action: 'MONTHLY_RENEWAL_EXECUTED',
          targetLabel: targetCycleId,
          detail: `تجديد آمن من التكرار لـ ${state.persons.length} أشخاص: لا ترحيل، إنهاء الإضافات، وتصفير الاستهلاك.`,
          createdAt: nowIso,
        },
        ...state.auditLogs,
      ],
    },
  };
}

export function addLine(
  state: RouterControlSandboxState,
  input: { name: string; provider: string; routerModel: string; monthlyPlanGB: number },
  nowIso = new Date().toISOString()
): ActionResult {
  const name = input.name.trim();
  if (!name) {
    return { state, ok: false, message: 'اسم الخط مطلوب.' };
  }
  const newLine: LineRecord = {
    id: `line-${Date.now()}-${state.lines.length + 1}`,
    name,
    provider: input.provider.trim() || 'غير محدد',
    wanInterface: 'غير مربوط (ينتظر Gateway)',
    routerModel: input.routerModel.trim() || 'غير مفحوص فعليًا',
    hardwareChecked: false,
    gatewayConnected: false,
    modePolicy: 'managed',
    monthlyPlanGB: Math.max(0, Number(input.monthlyPlanGB) || 0),
    status: 'planned',
  };
  return {
    ok: true,
    message: `تمت إضافة الخط "${name}" كإعداد مخطط (غير متصل بـ Gateway فعلي).`,
    state: {
      ...state,
      lines: [...state.lines, newLine],
      auditLogs: [
        {
          id: `log-${Date.now()}-ln`,
          actor: 'مسؤول محلي (معاينة)',
          action: 'LINE_ADDED',
          targetLabel: name,
          detail: `إضافة خط (${newLine.provider}) — الموديل: ${newLine.routerModel} (غير مفحوص فعليًا).`,
          createdAt: nowIso,
        },
        ...state.auditLogs,
      ],
    },
  };
}

export function setLineModePolicy(
  state: RouterControlSandboxState,
  lineId: string,
  modePolicy: GatewayModePolicy,
  nowIso = new Date().toISOString()
): ActionResult {
  const line = state.lines.find((l) => l.id === lineId);
  if (!line) {
    return { state, ok: false, message: 'الخط غير موجود.' };
  }
  return {
    ok: true,
    message: `تم تحديث سياسة الوضع للخط "${line.name}" إلى ${modePolicy === 'managed' ? 'Managed Mode' : 'Bypass Mode'} (تطبيق فعلي يتطلب Gateway في المرحلة 5).`,
    state: {
      ...state,
      lines: state.lines.map((l) => (l.id === lineId ? { ...l, modePolicy } : l)),
      auditLogs: [
        {
          id: `log-${Date.now()}-lm`,
          actor: 'مسؤول محلي (معاينة)',
          action: 'LINE_MODE_POLICY_CHANGED',
          targetLabel: line.name,
          detail: `تغيير سياسة الوضع إلى ${modePolicy} (تهيئة واجهة فقط — ليس تحكمًا فعليًا بالشبكة).`,
          createdAt: nowIso,
        },
        ...state.auditLogs,
      ],
    },
  };
}
