import { gbToBytes, makeIdempotencyKey } from '../domain/quota';
import type { RouterControlSandboxState } from '../types/domain';

export const SANDBOX_STORAGE_KEY = 'router-control-phase2-sandbox-v1';

/**
 * بيانات معاينة محلية فقط لتجربة واجهة المرحلة الثانية واختبار منطق الحصص.
 * لا تمثل قراءات راوتر حقيقية أو بيانات مخزنة في Firebase.
 */
export function createInitialSandboxState(): RouterControlSandboxState {
  const cycleId = '2026-12';
  const nowIso = '2026-12-22T11:00:00.000Z';

  return {
    schemaVersion: 1,
    isDemoPreview: true,
    currentCycleId: cycleId,
    executedRenewalCycles: [cycleId],
    grantedBonusDeviceKeys: ['dev-key-karim-phone', 'dev-key-sara-laptop', 'dev-key-tv-living'],
    lines: [
      {
        id: 'line-home-main',
        name: 'الخط المنزلي الرئيسي (معاينة)',
        provider: 'مزود خدمة (مثال محلي)',
        wanInterface: 'غير مربوط (ينتظر Gateway)',
        routerModel: 'غير محدد — يحتاج فحص الموديل الفعلي',
        hardwareChecked: false,
        gatewayConnected: false,
        modePolicy: 'managed',
        monthlyPlanGB: 250,
        status: 'disconnected',
      },
      {
        id: 'line-backup',
        name: 'خط احتياطي / مكتب (مخطط)',
        provider: 'غير محدد',
        wanInterface: 'غير مربوط (ينتظر Gateway)',
        routerModel: 'غير مفحوص فعليًا',
        hardwareChecked: false,
        gatewayConnected: false,
        modePolicy: 'bypass',
        monthlyPlanGB: 140,
        status: 'planned',
      },
    ],
    persons: [
      {
        id: 'person-karim',
        name: 'كريم',
        roleLabel: 'مسؤول (معاينة)',
        monthlyBaseQuotaGB: 80,
        status: 'active',
        activeLineId: 'line-home-main',
        createdAt: '2026-12-01T08:00:00.000Z',
      },
      {
        id: 'person-sara',
        name: 'سارة',
        roleLabel: 'عضو (معاينة)',
        monthlyBaseQuotaGB: 60,
        status: 'active',
        activeLineId: 'line-home-main',
        createdAt: '2026-12-01T08:00:00.000Z',
      },
      {
        id: 'person-family',
        name: 'أجهزة المنزل المشتركة',
        roleLabel: 'مجموعة (معاينة)',
        monthlyBaseQuotaGB: 50,
        status: 'active',
        activeLineId: 'line-home-main',
        createdAt: '2026-12-01T08:00:00.000Z',
      },
    ],
    devices: [
      {
        id: 'dev-1',
        stableDeviceKey: 'dev-key-karim-phone',
        label: 'هاتف كريم (مثال)',
        hostname: 'phone-preview-01',
        macAddress: 'AA:BB:CC:00:01:01',
        lastIp: '192.168.1.10 (مثال)',
        personId: 'person-karim',
        isNewBonusGranted: true,
        bonusGBGranted: 3,
        accessState: 'allowed',
        usedBytesThisCycle: gbToBytes(28.4),
        lastSeenLabel: 'معاينة محلية — غير متصل براوتر',
        createdAt: '2026-12-02T10:00:00.000Z',
      },
      {
        id: 'dev-2',
        stableDeviceKey: 'dev-key-sara-laptop',
        label: 'لابتوب سارة (مثال)',
        hostname: 'laptop-preview-02',
        macAddress: 'AA:BB:CC:00:02:02',
        lastIp: '192.168.1.14 (مثال)',
        personId: 'person-sara',
        isNewBonusGranted: true,
        bonusGBGranted: 3,
        accessState: 'allowed',
        usedBytesThisCycle: gbToBytes(54.2),
        lastSeenLabel: 'معاينة محلية — غير متصل براوتر',
        createdAt: '2026-12-03T12:00:00.000Z',
      },
      {
        id: 'dev-3',
        stableDeviceKey: 'dev-key-tv-living',
        label: 'تلفاز الصالة (مثال)',
        hostname: 'tv-preview-03',
        macAddress: 'AA:BB:CC:00:03:03',
        lastIp: '192.168.1.22 (مثال)',
        personId: 'person-family',
        isNewBonusGranted: true,
        bonusGBGranted: 3,
        accessState: 'bypass',
        usedBytesThisCycle: gbToBytes(53.0),
        lastSeenLabel: 'معاينة محلية — غير متصل براوتر',
        createdAt: '2026-12-04T15:00:00.000Z',
      },
      {
        id: 'dev-4',
        stableDeviceKey: 'dev-key-tablet-guest',
        label: 'تابلت ضيف (مثال)',
        hostname: 'tablet-preview-04',
        macAddress: 'AA:BB:CC:00:04:04',
        lastIp: '192.168.1.31 (مثال)',
        personId: 'person-karim',
        isNewBonusGranted: false,
        bonusGBGranted: 0,
        accessState: 'blocked',
        usedBytesThisCycle: gbToBytes(11.6),
        lastSeenLabel: 'معاينة محلية — غير متصل براوتر',
        createdAt: '2026-12-08T18:00:00.000Z',
      },
    ],
    quotaCycles: [
      {
        id: cycleId,
        personId: 'person-karim',
        baseQuotaGB: 80,
        addonQuotaGB: 10,
        deviceBonusGB: 3,
        usedBytes: gbToBytes(40.0),
        resetApplied: false,
        idempotencyKey: makeIdempotencyKey('person-karim', cycleId),
        updatedAt: nowIso,
      },
      {
        id: cycleId,
        personId: 'person-sara',
        baseQuotaGB: 60,
        addonQuotaGB: 0,
        deviceBonusGB: 3,
        usedBytes: gbToBytes(54.2),
        resetApplied: false,
        idempotencyKey: makeIdempotencyKey('person-sara', cycleId),
        updatedAt: nowIso,
      },
      {
        id: cycleId,
        personId: 'person-family',
        baseQuotaGB: 50,
        addonQuotaGB: 0,
        deviceBonusGB: 3,
        usedBytes: gbToBytes(53.0),
        resetApplied: false,
        idempotencyKey: makeIdempotencyKey('person-family', cycleId),
        updatedAt: nowIso,
      },
    ],
    quotaAddons: [
      {
        id: 'addon-seed-1',
        personId: 'person-karim',
        cycleId,
        addedGB: 10,
        addedBy: 'بيانات معاينة محلية',
        reason: 'مثال لإضافة يدوية تنتهي نهاية الشهر',
        expiresAtEndOfCycle: true,
        createdAt: '2026-12-12T09:00:00.000Z',
      },
    ],
    dailyUsagePreview: [
      { dateLabel: '16/12', downloadGB: 14.2, uploadGB: 2.1, totalGB: 16.3 },
      { dateLabel: '17/12', downloadGB: 18.6, uploadGB: 2.8, totalGB: 21.4 },
      { dateLabel: '18/12', downloadGB: 12.9, uploadGB: 1.9, totalGB: 14.8 },
      { dateLabel: '19/12', downloadGB: 22.1, uploadGB: 3.4, totalGB: 25.5 },
      { dateLabel: '20/12', downloadGB: 19.4, uploadGB: 2.9, totalGB: 22.3 },
      { dateLabel: '21/12', downloadGB: 24.0, uploadGB: 3.2, totalGB: 27.2 },
      { dateLabel: '22/12', downloadGB: 16.8, uploadGB: 2.9, totalGB: 19.7 },
    ],
    trafficCategoriesPreview: [
      {
        id: 'cat-video',
        category: 'بث فيديو',
        bytesGB: 54.2,
        confidence: 'medium',
        note: 'معاينة تقديرية — دقة nDPI الفعلية تقل مع TLS 1.3 / QUIC.',
      },
      {
        id: 'cat-web',
        category: 'تصفح وعمل',
        bytesGB: 38.6,
        confidence: 'medium',
        note: 'معاينة تقديرية — لا تُجمع أي عناوين أو محتوى صفحات.',
      },
      {
        id: 'cat-games',
        category: 'ألعاب وتحديثات',
        bytesGB: 21.8,
        confidence: 'low',
        note: 'معاينة تقديرية — تتطلب اختبار Gateway فعلي في المرحلة 6.',
      },
      {
        id: 'cat-unknown',
        category: 'Unknown Traffic (غير مصنّف)',
        bytesGB: 32.6,
        confidence: 'unknown',
        note: 'حركة مشفّرة/VPN أو غير معروفة — يُسجَّل Unknown صراحةً دون ادعاء كشف كل التطبيقات.',
      },
    ],
    auditLogs: [
      {
        id: 'log-seed-1',
        actor: 'نظام المعاينة المحلية',
        action: 'ADDON_ADDED',
        targetLabel: 'كريم',
        detail: 'مثال أولي: إضافة يدوية +10 GB (تنتهي نهاية 2026-12 ولا تصفر الاستهلاك).',
        createdAt: '2026-12-12T09:00:00.000Z',
      },
    ],
    settings: {
      exhaustionBehavior: 'block_internet',
      countUploadAndDownload: true,
      countUsageDuringBypass: false,
      newDeviceBonusGB: 3,
      lowQuotaAlertPercent: 85,
      dataSourceNotice:
        'جميع الأرقام في صفحات الإدارة هذه هي بيانات معاينة محلية للاختبار فقط، وليست قراءات حقيقية من راوتر أو Firestore.',
    },
  };
}

export function loadSandboxState(): RouterControlSandboxState {
  if (typeof window === 'undefined') {
    return createInitialSandboxState();
  }
  try {
    const raw = window.localStorage.getItem(SANDBOX_STORAGE_KEY);
    if (!raw) {
      return createInitialSandboxState();
    }
    const parsed = JSON.parse(raw) as RouterControlSandboxState;
    if (
      !parsed ||
      parsed.schemaVersion !== 1 ||
      !Array.isArray(parsed.persons) ||
      !Array.isArray(parsed.devices)
    ) {
      return createInitialSandboxState();
    }
    return parsed;
  } catch {
    return createInitialSandboxState();
  }
}

export function saveSandboxState(state: RouterControlSandboxState): void {
  if (typeof window === 'undefined') {
    return;
  }
  try {
    window.localStorage.setItem(SANDBOX_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in sandbox preview
  }
}
