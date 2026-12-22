/**
 * Pure input normalization & validation helpers shared between frontend forms,
 * Firestore transactions, and unit tests. Mirrors firestore.rules bounds exactly.
 */

export const BOOTSTRAPPED_ADMIN_EMAIL = 'REDACTED_ADMIN_EMAIL@example.com';
export const MAX_ID_LENGTH = 128;
export const MAX_NAME_LENGTH = 120;
export const MAX_REASON_LENGTH = 240;

export function isValidFirestoreId(id: string): boolean {
  return typeof id === 'string' && id.length >= 1 && id.length <= MAX_ID_LENGTH && /^[a-zA-Z0-9_-]+$/.test(id);
}

export function normalizeStableDeviceKey(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[:.\s]+/g, '-')
    .replace(/[^a-z0-9_-]/g, '')
    .slice(0, MAX_ID_LENGTH);
}

export function isValidStableDeviceKey(key: string): boolean {
  return typeof key === 'string' && key.length >= 2 && key.length <= MAX_ID_LENGTH && /^[a-z0-9_-]+$/.test(key);
}

export function isValidCycleIdFormat(cycleId: string): boolean {
  return typeof cycleId === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(cycleId);
}

export function makeQuotaDocKey(personId: string, cycleId: string): string {
  return `${personId}__${cycleId}`;
}

export function makeSafeFirestoreId(prefix: string, seed?: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'doc';
  const cleanSeed = seed
    ? seed.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48)
    : `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const combined = `${cleanPrefix}_${cleanSeed}`.slice(0, MAX_ID_LENGTH);
  return isValidFirestoreId(combined) ? combined : `${cleanPrefix}_${Date.now()}`;
}

export function clampBoundedText(raw: string, maxLen: number): string {
  return raw.trim().slice(0, maxLen);
}

export function isFinitePositive(value: number, maxVal = 100000): boolean {
  return Number.isFinite(value) && value > 0 && value <= maxVal;
}

export function isFiniteNonNegative(value: number, maxVal = 100000000000000): boolean {
  return Number.isFinite(value) && value >= 0 && value <= maxVal;
}

export function validatePersonInput(input: {
  name: string;
  roleLabel: string;
  monthlyBaseQuotaGB: number;
  activeLineId: string;
}): { ok: true; value: { name: string; roleLabel: string; monthlyBaseQuotaGB: number; activeLineId: string } } | { ok: false; message: string } {
  const name = clampBoundedText(input.name, MAX_NAME_LENGTH);
  if (!name) return { ok: false, message: 'اسم الشخص مطلوب.' };
  const roleLabel = clampBoundedText(input.roleLabel || 'عضو', 80);
  if (!isFinitePositive(input.monthlyBaseQuotaGB, 100000)) {
    return { ok: false, message: 'الحصة الأساسية يجب أن تكون رقمًا أكبر من صفر وأقل من 100000 GB.' };
  }
  const activeLineId = input.activeLineId.trim();
  if (!isValidFirestoreId(activeLineId)) {
    return { ok: false, message: 'معرّف الخط غير صالح.' };
  }
  return {
    ok: true,
    value: {
      name,
      roleLabel,
      monthlyBaseQuotaGB: Math.round(input.monthlyBaseQuotaGB * 100) / 100,
      activeLineId,
    },
  };
}

export function validateAddonInput(input: {
  personId: string;
  addedGB: number;
  reason: string;
}): { ok: true; value: { personId: string; addedGB: number; reason: string } } | { ok: false; message: string } {
  const personId = input.personId.trim();
  if (!isValidFirestoreId(personId)) {
    return { ok: false, message: 'يرجى اختيار شخص صالح.' };
  }
  if (!isFinitePositive(input.addedGB, 100000)) {
    return { ok: false, message: 'قيمة الإضافة يجب أن تكون أكبر من صفر.' };
  }
  const reason = clampBoundedText(input.reason || 'إضافة رصيد يدوية', MAX_REASON_LENGTH);
  return {
    ok: true,
    value: {
      personId,
      addedGB: Math.round(input.addedGB * 100) / 100,
      reason,
    },
  };
}

export function validateDeviceInput(input: {
  label: string;
  stableDeviceKey: string;
  hostname: string;
  macAddress: string;
  lastIp: string;
  personId: string;
}):
  | {
      ok: true;
      value: {
        label: string;
        stableDeviceKey: string;
        hostname: string;
        macAddress: string;
        lastIp: string;
        personId: string;
      };
    }
  | { ok: false; message: string } {
  const label = clampBoundedText(input.label, MAX_NAME_LENGTH);
  if (!label) return { ok: false, message: 'اسم الجهاز مطلوب.' };

  const stableDeviceKey = normalizeStableDeviceKey(input.stableDeviceKey);
  if (!isValidStableDeviceKey(stableDeviceKey)) {
    return {
      ok: false,
      message: 'المعرف المستقر للجهاز (stableDeviceKey) يجب أن يحتوي أحرفًا إنجليزية صغيرة أو أرقامًا أو شرطة بطول 2–128.',
    };
  }

  const personId = input.personId.trim();
  if (!isValidFirestoreId(personId)) {
    return { ok: false, message: 'يرجى اختيار شخص صالح مرتبط بالجهاز.' };
  }

  return {
    ok: true,
    value: {
      label,
      stableDeviceKey,
      hostname: clampBoundedText(input.hostname || label, MAX_NAME_LENGTH),
      macAddress: clampBoundedText((input.macAddress || '00:00:00:00:00:00').toUpperCase(), 32),
      lastIp: clampBoundedText(input.lastIp || 'غير مسند', 64),
      personId,
    },
  };
}
