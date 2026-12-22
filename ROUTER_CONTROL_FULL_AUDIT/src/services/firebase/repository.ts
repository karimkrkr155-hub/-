import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { getNextCycleId, NEW_DEVICE_BONUS_GB } from '../../domain/quota';
import type {
  AuditLogEntry,
  DeviceAccessState,
  DeviceRecord,
  GatewayModePolicy,
  LineRecord,
  PersonRecord,
  QuotaAddonRecord,
  QuotaCycleRecord,
  RouterControlSandboxState,
  SystemPolicySettings,
} from '../../types/domain';
import { auth, db } from './config';
import { handleFirestoreError, OperationType } from './errors';
import {
  isValidCycleIdFormat,
  isValidFirestoreId,
  makeQuotaDocKey,
  makeSafeFirestoreId,
  validateAddonInput,
  validateDeviceInput,
  validatePersonInput,
} from './validation';

const DEFAULT_SETTINGS_ID = 'default';
const MAX_LIST_LIMIT = 100;

export interface RouterNodeRecord {
  id: string;
  name: string;
  role: 'gateway' | 'isp_modem' | 'access_point';
  model: string;
  lineId: string;
  openwrtSupported: boolean;
  online: boolean;
  mode: GatewayModePolicy;
  pendingSyncCount: number;
  lastHeartbeatLabel: string;
  createdAt: string;
  updatedAt: string;
}

export interface MonthlyCycleMeta {
  id: string;
  cycleId: string;
  status: 'active' | 'closed';
  renewedByUid: string;
  peopleProcessedCount: number;
  executedAt: string;
}

export interface CloudSnapshotResult {
  state: RouterControlSandboxState;
  routerNodes: RouterNodeRecord[];
  monthlyCycles: MonthlyCycleMeta[];
  fetchedAtIso: string;
}

export function timestampToIso(value: unknown): string {
  if (!value) return new Date().toISOString();
  if (typeof value === 'string') return value;
  const maybeTs = value as Timestamp;
  if (typeof maybeTs.toDate === 'function') {
    return maybeTs.toDate().toISOString();
  }
  return new Date().toISOString();
}

function getCurrentCycleIdFallback(): string {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function requireCurrentUser(): { uid: string; label: string } {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('يجب تسجيل الدخول بحساب Google مُوثّق أولًا.');
  }
  return {
    uid: user.uid,
    label: (user.displayName || user.email || user.uid).slice(0, 120),
  };
}

/**
 * Loads all scoped Firestore collections using bounded getDocs queries (no unbounded listeners).
 * Admin reads full collections; standard member reads only documents matching ownerUid == uid.
 */
export async function fetchCloudRouterControlSnapshot(
  isAdmin: boolean
): Promise<CloudSnapshotResult> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('يجب تسجيل الدخول أولًا لتحميل بيانات Firestore.');
  }
  const uid = user.uid;

  try {
    const scopeConstraint = (colName: string) =>
      isAdmin
        ? query(collection(db, colName), limit(MAX_LIST_LIMIT))
        : query(collection(db, colName), where('ownerUid', '==', uid), limit(MAX_LIST_LIMIT));

    const [
      peopleSnap,
      devicesSnap,
      quotasSnap,
      addonsSnap,
      settingsSnap,
    ] = await Promise.all([
      getDocs(scopeConstraint('people')),
      getDocs(scopeConstraint('devices')),
      getDocs(scopeConstraint('quotas')),
      getDocs(scopeConstraint('quotaAdditions')),
      getDoc(doc(db, 'systemSettings', DEFAULT_SETTINGS_ID)),
    ]);

    let linesSnapDocs: LineRecord[] = [];
    let auditLogs: AuditLogEntry[] = [];
    let routerNodes: RouterNodeRecord[] = [];
    let monthlyCycles: MonthlyCycleMeta[] = [];
    let grantedBonusDeviceKeys: string[] = [];

    if (isAdmin) {
      const [linesSnap, logsSnap, nodesSnap, cyclesSnap, bonusesSnap] = await Promise.all([
        getDocs(query(collection(db, 'lines'), limit(MAX_LIST_LIMIT))),
        getDocs(query(collection(db, 'auditLogs'), limit(MAX_LIST_LIMIT))),
        getDocs(query(collection(db, 'routerNodes'), limit(MAX_LIST_LIMIT))),
        getDocs(query(collection(db, 'monthlyCycles'), limit(MAX_LIST_LIMIT))),
        getDocs(query(collection(db, 'deviceBonuses'), limit(MAX_LIST_LIMIT))),
      ]);

      linesSnapDocs = linesSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: String(data.id ?? d.id),
          name: String(data.name ?? ''),
          provider: String(data.provider ?? ''),
          wanInterface: String(data.wanInterface ?? ''),
          routerModel: String(data.routerModel ?? ''),
          hardwareChecked: Boolean(data.hardwareChecked),
          gatewayConnected: Boolean(data.gatewayConnected),
          modePolicy: data.modePolicy === 'bypass' ? 'bypass' : 'managed',
          monthlyPlanGB: Number(data.monthlyPlanGB ?? 0),
          status:
            data.status === 'disconnected' ? 'disconnected' : 'planned',
        };
      });

      auditLogs = logsSnap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: String(data.id ?? d.id),
            actor: String(data.actorLabel ?? data.actorUid ?? ''),
            action: String(data.action ?? 'SETTINGS_UPDATED') as AuditLogEntry['action'],
            targetLabel: String(data.targetLabel ?? ''),
            detail: String(data.detail ?? ''),
            createdAt: timestampToIso(data.createdAt),
          };
        })
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

      routerNodes = nodesSnap.docs.map((d) => {
        const data = d.data();
        return {
          id: String(data.id ?? d.id),
          name: String(data.name ?? ''),
          role:
            data.role === 'gateway' || data.role === 'isp_modem' || data.role === 'access_point'
              ? data.role
              : 'gateway',
          model: String(data.model ?? ''),
          lineId: String(data.lineId ?? ''),
          openwrtSupported: Boolean(data.openwrtSupported),
          online: Boolean(data.online),
          mode: data.mode === 'bypass' ? 'bypass' : 'managed',
          pendingSyncCount: Number(data.pendingSyncCount ?? 0),
          lastHeartbeatLabel: String(data.lastHeartbeatLabel ?? ''),
          createdAt: timestampToIso(data.createdAt),
          updatedAt: timestampToIso(data.updatedAt),
        };
      });

      monthlyCycles = cyclesSnap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: String(data.id ?? d.id),
            cycleId: String(data.cycleId ?? d.id),
            status: data.status === 'closed' ? 'closed' : 'active',
            renewedByUid: String(data.renewedByUid ?? ''),
            peopleProcessedCount: Number(data.peopleProcessedCount ?? 0),
            executedAt: timestampToIso(data.executedAt),
          } as MonthlyCycleMeta;
        })
        .sort((a, b) => b.cycleId.localeCompare(a.cycleId));

      grantedBonusDeviceKeys = bonusesSnap.docs.map((d) => String(d.id));
    }

    const persons: PersonRecord[] = peopleSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id ?? d.id),
        name: String(data.name ?? ''),
        roleLabel: String(data.roleLabel ?? 'عضو'),
        monthlyBaseQuotaGB: Number(data.monthlyBaseQuotaGB ?? 0),
        status: data.status === 'paused' ? 'paused' : 'active',
        activeLineId: String(data.activeLineId ?? ''),
        createdAt: timestampToIso(data.createdAt),
      };
    });

    const devices: DeviceRecord[] = devicesSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.id ?? d.id),
        stableDeviceKey: String(data.stableDeviceKey ?? ''),
        label: String(data.label ?? ''),
        hostname: String(data.hostname ?? ''),
        macAddress: String(data.macAddress ?? ''),
        lastIp: String(data.lastIp ?? ''),
        personId: String(data.personId ?? ''),
        isNewBonusGranted: Boolean(data.isNewBonusGranted),
        bonusGBGranted: Number(data.bonusGBGranted ?? 0),
        accessState:
          data.accessState === 'blocked' || data.accessState === 'bypass'
            ? data.accessState
            : 'allowed',
        usedBytesThisCycle: Number(data.usedBytesThisCycle ?? 0),
        lastSeenLabel: String(data.lastSeenLabel ?? ''),
        createdAt: timestampToIso(data.createdAt),
      };
    });

    const quotaCycles: QuotaCycleRecord[] = quotasSnap.docs.map((d) => {
      const data = d.data();
      return {
        id: String(data.cycleId ?? ''),
        personId: String(data.personId ?? ''),
        baseQuotaGB: Number(data.baseQuotaGB ?? 0),
        addonQuotaGB: Number(data.addonQuotaGB ?? 0),
        deviceBonusGB: Number(data.deviceBonusGB ?? 0),
        usedBytes: Number(data.usedBytes ?? 0),
        resetApplied: Boolean(data.resetApplied),
        idempotencyKey: String(data.idempotencyKey ?? d.id),
        updatedAt: timestampToIso(data.updatedAt),
      };
    });

    const quotaAddons: QuotaAddonRecord[] = addonsSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: String(data.id ?? d.id),
          personId: String(data.personId ?? ''),
          cycleId: String(data.cycleId ?? ''),
          addedGB: Number(data.addedGB ?? 0),
          addedBy: String(data.addedByLabel ?? data.addedByUid ?? ''),
          reason: String(data.reason ?? ''),
          expiresAtEndOfCycle: Boolean(data.expiresAtEndOfCycle),
          createdAt: timestampToIso(data.createdAt),
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const settingsData = settingsSnap.exists() ? settingsSnap.data() : null;
    const settings: SystemPolicySettings = settingsData
      ? {
          exhaustionBehavior:
            settingsData.exhaustionBehavior === 'throttle_minimal' ||
            settingsData.exhaustionBehavior === 'alert_only'
              ? settingsData.exhaustionBehavior
              : 'block_internet',
          countUploadAndDownload: Boolean(settingsData.countUploadAndDownload),
          countUsageDuringBypass: Boolean(settingsData.countUsageDuringBypass),
          newDeviceBonusGB: Number(settingsData.newDeviceBonusGB ?? NEW_DEVICE_BONUS_GB),
          lowQuotaAlertPercent: Number(settingsData.lowQuotaAlertPercent ?? 85),
          dataSourceNotice: String(
            settingsData.dataSourceNotice ??
              'بيانات سحابية من Cloud Firestore — لا يوجد تحكم فعلي في الشبكة حتى المرحلة 5.'
          ),
        }
      : {
          exhaustionBehavior: 'block_internet',
          countUploadAndDownload: true,
          countUsageDuringBypass: false,
          newDeviceBonusGB: NEW_DEVICE_BONUS_GB,
          lowQuotaAlertPercent: 85,
          dataSourceNotice:
            'بيانات سحابية من Cloud Firestore — لم تُضف قراءات Gateway حقيقية بعد.',
        };

    const activeCycleFromCycles = monthlyCycles.find((c) => c.status === 'active')?.cycleId;
    const latestQuotaCycle = quotaCycles.map((q) => q.id).sort().pop();
    const currentCycleId =
      activeCycleFromCycles || latestQuotaCycle || getCurrentCycleIdFallback();

    return {
      fetchedAtIso: new Date().toISOString(),
      routerNodes,
      monthlyCycles,
      state: {
        schemaVersion: 3,
        isDemoPreview: true, // Note: Cloud view keeps UI contract compatible; UI labels clearly distinguish Firebase vs Local Preview.
        currentCycleId,
        executedRenewalCycles: monthlyCycles.map((c) => c.cycleId),
        grantedBonusDeviceKeys,
        persons,
        devices,
        lines: linesSnapDocs,
        quotaCycles,
        quotaAddons,
        dailyUsagePreview: [],
        trafficCategoriesPreview: [],
        auditLogs,
        settings,
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'cloud_snapshot');
  }
}

export async function addPersonTransaction(
  cycleId: string,
  input: { name: string; roleLabel: string; monthlyBaseQuotaGB: number; activeLineId: string }
): Promise<{ ok: boolean; message: string }> {
  const actor = requireCurrentUser();
  const validated = validatePersonInput(input);
  if (!validated.ok) return { ok: false, message: validated.message };
  if (!isValidCycleIdFormat(cycleId)) {
    return { ok: false, message: 'صيغة الدورة الشهرية غير صحيحة.' };
  }

  const personId = makeSafeFirestoreId('person');
  const quotaKey = makeQuotaDocKey(personId, cycleId);
  const logId = makeSafeFirestoreId('log');

  try {
    await runTransaction(db, async (tx) => {
      const personRef = doc(db, 'people', personId);
      const quotaRef = doc(db, 'quotas', quotaKey);
      const logRef = doc(db, 'auditLogs', logId);

      tx.set(personRef, {
        id: personId,
        name: validated.value.name,
        roleLabel: validated.value.roleLabel,
        monthlyBaseQuotaGB: validated.value.monthlyBaseQuotaGB,
        status: 'active',
        activeLineId: validated.value.activeLineId,
        ownerUid: actor.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      tx.set(quotaRef, {
        id: quotaKey,
        cycleId,
        personId,
        ownerUid: actor.uid,
        baseQuotaGB: validated.value.monthlyBaseQuotaGB,
        addonQuotaGB: 0,
        deviceBonusGB: 0,
        usedBytes: 0,
        resetApplied: false,
        idempotencyKey: quotaKey,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      tx.set(logRef, {
        id: logId,
        actorUid: actor.uid,
        actorLabel: actor.label,
        action: 'PERSON_ADDED',
        targetLabel: validated.value.name,
        detail: `إضافة شخص في Firestore بحصة أساسية ${validated.value.monthlyBaseQuotaGB} GB للدورة ${cycleId}.`,
        createdAt: serverTimestamp(),
      });
    });

    return {
      ok: true,
      message: `تم حفظ "${validated.value.name}" ودورة ${cycleId} ذريًا في Firestore.`,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `people/${personId}`);
  }
}

export async function updatePersonBaseQuotaTransaction(
  personId: string,
  cycleId: string,
  newBaseQuotaGB: number
): Promise<{ ok: boolean; message: string }> {
  const actor = requireCurrentUser();
  if (!isValidFirestoreId(personId) || !isValidCycleIdFormat(cycleId)) {
    return { ok: false, message: 'معرف الشخص أو الدورة غير صالح.' };
  }
  if (!Number.isFinite(newBaseQuotaGB) || newBaseQuotaGB <= 0 || newBaseQuotaGB > 100000) {
    return { ok: false, message: 'يجب إدخال حصة أساسية صالحة أكبر من صفر.' };
  }
  const rounded = Math.round(newBaseQuotaGB * 100) / 100;
  const quotaKey = makeQuotaDocKey(personId, cycleId);
  const logId = makeSafeFirestoreId('log');

  try {
    await runTransaction(db, async (tx) => {
      const personRef = doc(db, 'people', personId);
      const quotaRef = doc(db, 'quotas', quotaKey);
      const logRef = doc(db, 'auditLogs', logId);

      const personSnap = await tx.get(personRef);
      if (!personSnap.exists()) {
        throw new Error('الشخص غير موجود في Firestore.');
      }
      const personData = personSnap.data();
      const quotaSnap = await tx.get(quotaRef);

      tx.update(personRef, {
        monthlyBaseQuotaGB: rounded,
        updatedAt: serverTimestamp(),
      });

      if (quotaSnap.exists()) {
        tx.update(quotaRef, {
          baseQuotaGB: rounded,
          updatedAt: serverTimestamp(),
        });
      }

      tx.set(logRef, {
        id: logId,
        actorUid: actor.uid,
        actorLabel: actor.label,
        action: 'PERSON_QUOTA_UPDATED',
        targetLabel: String(personData.name ?? personId),
        detail: `تعديل الحصة الأساسية إلى ${rounded} GB دون تصفير الاستهلاك السابق.`,
        createdAt: serverTimestamp(),
      });
    });

    return { ok: true, message: `تم تحديث الحصة الأساسية إلى ${rounded} GB دون تصفير الاستهلاك.` };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `people/${personId}`);
  }
}

/**
 * Atomic device registration with permanent once-only 3GB bonus ledger keyed by stableDeviceKey.
 * Even if a device doc is later deleted and re-created, deviceBonuses/{stableDeviceKey} blocks re-granting.
 */
export async function registerDeviceTransaction(
  cycleId: string,
  bonusAmountGB: number,
  input: {
    label: string;
    stableDeviceKey: string;
    hostname: string;
    macAddress: string;
    lastIp: string;
    personId: string;
  }
): Promise<{ ok: boolean; message: string; bonusGranted: boolean }> {
  const actor = requireCurrentUser();
  const validated = validateDeviceInput(input);
  if (!validated.ok) return { ok: false, message: validated.message, bonusGranted: false };
  if (!isValidCycleIdFormat(cycleId)) {
    return { ok: false, message: 'صيغة الدورة غير صالحة.', bonusGranted: false };
  }

  const deviceId = makeSafeFirestoreId('dev');
  const quotaKey = makeQuotaDocKey(validated.value.personId, cycleId);
  const logId = makeSafeFirestoreId('log');
  const safeBonus = Math.min(100, Math.max(1, Number(bonusAmountGB) || NEW_DEVICE_BONUS_GB));

  try {
    let bonusGranted = false;

    await runTransaction(db, async (tx) => {
      const personRef = doc(db, 'people', validated.value.personId);
      const bonusRef = doc(db, 'deviceBonuses', validated.value.stableDeviceKey);
      const quotaRef = doc(db, 'quotas', quotaKey);
      const deviceRef = doc(db, 'devices', deviceId);
      const logRef = doc(db, 'auditLogs', logId);

      const [personSnap, bonusSnap, quotaSnap] = await Promise.all([
        tx.get(personRef),
        tx.get(bonusRef),
        tx.get(quotaRef),
      ]);

      if (!personSnap.exists()) {
        throw new Error('الشخص المحدد غير موجود في Firestore.');
      }
      const personData = personSnap.data();
      const ownerUid = String(personData.ownerUid ?? actor.uid);

      bonusGranted = !bonusSnap.exists();
      const grantedGB = bonusGranted ? safeBonus : 0;

      if (bonusGranted) {
        tx.set(bonusRef, {
          stableDeviceKey: validated.value.stableDeviceKey,
          firstDeviceId: deviceId,
          firstPersonId: validated.value.personId,
          bonusGB: grantedGB,
          grantedByUid: actor.uid,
          grantedAt: serverTimestamp(),
        });

        if (quotaSnap.exists()) {
          const prevBonus = Number(quotaSnap.data().deviceBonusGB ?? 0);
          tx.update(quotaRef, {
            deviceBonusGB: Math.round((prevBonus + grantedGB) * 100) / 100,
            updatedAt: serverTimestamp(),
          });
        } else {
          tx.set(quotaRef, {
            id: quotaKey,
            cycleId,
            personId: validated.value.personId,
            ownerUid,
            baseQuotaGB: Number(personData.monthlyBaseQuotaGB ?? 0),
            addonQuotaGB: 0,
            deviceBonusGB: grantedGB,
            usedBytes: 0,
            resetApplied: false,
            idempotencyKey: quotaKey,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      }

      tx.set(deviceRef, {
        id: deviceId,
        stableDeviceKey: validated.value.stableDeviceKey,
        label: validated.value.label,
        hostname: validated.value.hostname,
        macAddress: validated.value.macAddress,
        lastIp: validated.value.lastIp,
        personId: validated.value.personId,
        ownerUid,
        isNewBonusGranted: bonusGranted,
        bonusGBGranted: grantedGB,
        accessState: 'allowed',
        usedBytesThisCycle: 0,
        lastSeenLabel: 'مسجّل في Firestore (بدون Gateway)',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      tx.set(logRef, {
        id: logId,
        actorUid: actor.uid,
        actorLabel: actor.label,
        action: bonusGranted ? 'DEVICE_BONUS_GRANTED' : 'DEVICE_BONUS_SKIPPED',
        targetLabel: validated.value.label,
        detail: bonusGranted
          ? `منحة ترحيبية +${grantedGB} GB مرة واحدة للمعرف ${validated.value.stableDeviceKey}.`
          : `لم تُمنح منحة 3GB لأن المعرف ${validated.value.stableDeviceKey} مسجّل مسبقًا في deviceBonuses.`,
        createdAt: serverTimestamp(),
      });
    });

    return {
      ok: true,
      bonusGranted,
      message: bonusGranted
        ? `تم تسجيل الجهاز ومنح ${safeBonus} GB مرة واحدة في Firestore.`
        : `تم تسجيل الجهاز بدون منحة جديدة لأن الهوية (${validated.value.stableDeviceKey}) استهلكت المنحة سابقًا.`,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `devices/${deviceId}`);
  }
}

export async function deleteDeviceKeepingBonusLedgerTransaction(
  deviceId: string
): Promise<{ ok: boolean; message: string }> {
  const actor = requireCurrentUser();
  if (!isValidFirestoreId(deviceId)) return { ok: false, message: 'معرف الجهاز غير صالح.' };
  const logId = makeSafeFirestoreId('log');

  try {
    await runTransaction(db, async (tx) => {
      const deviceRef = doc(db, 'devices', deviceId);
      const snap = await tx.get(deviceRef);
      if (!snap.exists()) {
        throw new Error('الجهاز غير موجود.');
      }
      const data = snap.data();
      // deviceBonuses/{stableDeviceKey} is intentionally untouched and delete-locked by rules!
      tx.delete(deviceRef);
      tx.set(doc(db, 'auditLogs', logId), {
        id: logId,
        actorUid: actor.uid,
        actorLabel: actor.label,
        action: 'DEVICE_ACCESS_CHANGED',
        targetLabel: String(data.label ?? deviceId),
        detail: `حذف سجل الجهاز مع الإبقاء على قيد المنحة (${String(data.stableDeviceKey ?? '')}) لمنع استلام 3GB مرتين.`,
        createdAt: serverTimestamp(),
      });
    });
    return {
      ok: true,
      message: 'تم حذف الجهاز مع حفظ سجل المنحة الدائم لمنع تكرار 3GB عند إعادة الإضافة.',
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `devices/${deviceId}`);
  }
}

export async function setDeviceAccessStateTransaction(
  deviceId: string,
  nextState: DeviceAccessState
): Promise<{ ok: boolean; message: string }> {
  const actor = requireCurrentUser();
  if (!isValidFirestoreId(deviceId)) return { ok: false, message: 'معرف الجهاز غير صالح.' };
  const logId = makeSafeFirestoreId('log');

  try {
    await runTransaction(db, async (tx) => {
      const deviceRef = doc(db, 'devices', deviceId);
      const snap = await tx.get(deviceRef);
      if (!snap.exists()) throw new Error('الجهاز غير موجود.');
      const data = snap.data();

      tx.update(deviceRef, {
        accessState: nextState,
        updatedAt: serverTimestamp(),
      });
      tx.set(doc(db, 'auditLogs', logId), {
        id: logId,
        actorUid: actor.uid,
        actorLabel: actor.label,
        action: 'DEVICE_ACCESS_CHANGED',
        targetLabel: String(data.label ?? deviceId),
        detail: `تغيير سياسة الجهاز في Firestore إلى ${nextState} (التنفيذ الشبكي في المرحلة 5).`,
        createdAt: serverTimestamp(),
      });
    });

    return {
      ok: true,
      message: `تم تحديث سياسة الجهاز في Firestore إلى ${nextState} — التنفيذ الفعلي يتطلب Gateway.`,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `devices/${deviceId}`);
  }
}

/**
 * Atomic manual quota add-on transaction:
 * - Never resets prior usedBytes.
 * - Marked expiresAtEndOfCycle: true.
 */
export async function addQuotaAddonTransaction(
  cycleId: string,
  input: { personId: string; addedGB: number; reason: string }
): Promise<{ ok: boolean; message: string }> {
  const actor = requireCurrentUser();
  const validated = validateAddonInput(input);
  if (!validated.ok) return { ok: false, message: validated.message };
  if (!isValidCycleIdFormat(cycleId)) return { ok: false, message: 'صيغة الدورة غير صالحة.' };

  const addonId = makeSafeFirestoreId('addon');
  const quotaKey = makeQuotaDocKey(validated.value.personId, cycleId);
  const logId = makeSafeFirestoreId('log');

  try {
    await runTransaction(db, async (tx) => {
      const personRef = doc(db, 'people', validated.value.personId);
      const quotaRef = doc(db, 'quotas', quotaKey);
      const addonRef = doc(db, 'quotaAdditions', addonId);
      const logRef = doc(db, 'auditLogs', logId);

      const [personSnap, quotaSnap] = await Promise.all([tx.get(personRef), tx.get(quotaRef)]);
      if (!personSnap.exists()) throw new Error('الشخص غير موجود في Firestore.');
      const personData = personSnap.data();
      const ownerUid = String(personData.ownerUid ?? actor.uid);

      if (quotaSnap.exists()) {
        const prevAddon = Number(quotaSnap.data().addonQuotaGB ?? 0);
        // CRITICAL: usedBytes is intentionally NOT touched!
        tx.update(quotaRef, {
          addonQuotaGB: Math.round((prevAddon + validated.value.addedGB) * 100) / 100,
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(quotaRef, {
          id: quotaKey,
          cycleId,
          personId: validated.value.personId,
          ownerUid,
          baseQuotaGB: Number(personData.monthlyBaseQuotaGB ?? 0),
          addonQuotaGB: validated.value.addedGB,
          deviceBonusGB: 0,
          usedBytes: 0,
          resetApplied: false,
          idempotencyKey: quotaKey,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      tx.set(addonRef, {
        id: addonId,
        personId: validated.value.personId,
        ownerUid,
        cycleId,
        addedGB: validated.value.addedGB,
        addedByUid: actor.uid,
        addedByLabel: actor.label,
        reason: validated.value.reason,
        expiresAtEndOfCycle: true,
        createdAt: serverTimestamp(),
      });

      tx.set(logRef, {
        id: logId,
        actorUid: actor.uid,
        actorLabel: actor.label,
        action: 'ADDON_ADDED',
        targetLabel: String(personData.name ?? validated.value.personId),
        detail: `إضافة يدوية +${validated.value.addedGB} GB (${validated.value.reason}) دون تصفير الاستهلاك.`,
        createdAt: serverTimestamp(),
      });
    });

    return {
      ok: true,
      message: `تمت إضافة ${validated.value.addedGB} GB في Firestore دون تصفير الاستهلاك السابق.`,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `quotaAdditions/${addonId}`);
  }
}

/**
 * Atomic idempotent monthly renewal transaction:
 * - Refuses to execute if monthlyCycles/{targetCycleId} already exists.
 * - Expires previous add-ons and bonuses (addonQuotaGB=0, deviceBonusGB=0).
 * - Does NOT roll over unused base quota.
 * - Resets usedBytes to 0 for the new cycle while keeping historical cycle docs intact.
 */
export async function runMonthlyRenewalTransaction(
  currentCycleId: string,
  targetCycleId: string
): Promise<{ ok: boolean; message: string }> {
  const actor = requireCurrentUser();
  if (!isValidCycleIdFormat(targetCycleId)) {
    return { ok: false, message: 'صيغة الدورة المستهدفة غير صحيحة (YYYY-MM).' };
  }
  if (targetCycleId === currentCycleId) {
    return { ok: false, message: `الدورة ${targetCycleId} هي الدورة النشطة بالفعل.` };
  }

  try {
    const peopleSnap = await getDocs(query(collection(db, 'people'), limit(MAX_LIST_LIMIT)));
    const devicesSnap = await getDocs(query(collection(db, 'devices'), limit(MAX_LIST_LIMIT)));

    const logId = makeSafeFirestoreId('log');
    let skippedDuplicate = false;

    await runTransaction(db, async (tx) => {
      const cycleRef = doc(db, 'monthlyCycles', targetCycleId);
      const cycleSnap = await tx.get(cycleRef);
      if (cycleSnap.exists()) {
        skippedDuplicate = true;
        tx.set(doc(db, 'auditLogs', logId), {
          id: logId,
          actorUid: actor.uid,
          actorLabel: actor.label,
          action: 'MONTHLY_RENEWAL_SKIPPED_DUPLICATE',
          targetLabel: targetCycleId,
          detail: `منع تنفيذ تجديد شهري مكرر لنفس الدورة (${targetCycleId}) عبر قفل monthlyCycles.`,
          createdAt: serverTimestamp(),
        });
        return;
      }

      tx.set(cycleRef, {
        id: targetCycleId,
        cycleId: targetCycleId,
        status: 'active',
        renewedByUid: actor.uid,
        peopleProcessedCount: peopleSnap.size,
        executedAt: serverTimestamp(),
      });

      for (const personDoc of peopleSnap.docs) {
        const pData = personDoc.data();
        const personId = String(pData.id ?? personDoc.id);
        const quotaKey = makeQuotaDocKey(personId, targetCycleId);
        tx.set(doc(db, 'quotas', quotaKey), {
          id: quotaKey,
          cycleId: targetCycleId,
          personId,
          ownerUid: String(pData.ownerUid ?? actor.uid),
          baseQuotaGB: Number(pData.monthlyBaseQuotaGB ?? 0),
          addonQuotaGB: 0, // Expired at end of previous month
          deviceBonusGB: 0, // Once-only bonus never re-grants or rolls over
          usedBytes: 0, // Fresh cycle starts at zero
          resetApplied: true,
          idempotencyKey: quotaKey,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      for (const deviceDoc of devicesSnap.docs) {
        tx.update(doc(db, 'devices', deviceDoc.id), {
          usedBytesThisCycle: 0,
          updatedAt: serverTimestamp(),
        });
      }

      tx.set(doc(db, 'auditLogs', logId), {
        id: logId,
        actorUid: actor.uid,
        actorLabel: actor.label,
        action: 'MONTHLY_RENEWAL_EXECUTED',
        targetLabel: targetCycleId,
        detail: `تجديد ذري آمن من التكرار لـ ${peopleSnap.size} أشخاص (لا ترحيل، إنهاء الإضافات، تصفير الاستهلاك).`,
        createdAt: serverTimestamp(),
      });
    });

    if (skippedDuplicate) {
      return {
        ok: false,
        message: `تم منع التكرار: الدورة ${targetCycleId} سبق تجديدها في monthlyCycles.`,
      };
    }

    return {
      ok: true,
      message: `تم التجديد الشهري الذري للدورة ${targetCycleId} في Firestore (${peopleSnap.size} أشخاص).`,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `monthlyCycles/${targetCycleId}`);
  }
}

export async function addLineTransaction(input: {
  name: string;
  provider: string;
  routerModel: string;
  monthlyPlanGB: number;
}): Promise<{ ok: boolean; message: string }> {
  const actor = requireCurrentUser();
  const name = input.name.trim().slice(0, 120);
  if (!name) return { ok: false, message: 'اسم الخط مطلوب.' };
  const lineId = makeSafeFirestoreId('line');
  const logId = makeSafeFirestoreId('log');

  try {
    await runTransaction(db, async (tx) => {
      tx.set(doc(db, 'lines', lineId), {
        id: lineId,
        name,
        provider: (input.provider || 'غير محدد').trim().slice(0, 120),
        wanInterface: 'غير مربوط (ينتظر Gateway)',
        routerModel: (input.routerModel || 'غير مفحوص فعليًا').trim().slice(0, 120),
        hardwareChecked: false,
        gatewayConnected: false,
        modePolicy: 'managed',
        monthlyPlanGB: Math.max(0, Math.min(1000000, Number(input.monthlyPlanGB) || 0)),
        status: 'planned',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      tx.set(doc(db, 'auditLogs', logId), {
        id: logId,
        actorUid: actor.uid,
        actorLabel: actor.label,
        action: 'LINE_ADDED',
        targetLabel: name,
        detail: `إضافة خط في Firestore (${input.provider || 'غير محدد'}) كإعداد مخطط.`,
        createdAt: serverTimestamp(),
      });
    });

    return { ok: true, message: `تم حفظ الخط "${name}" في Firestore (كإعداد مخطط).` };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `lines/${lineId}`);
  }
}

export async function setLineModePolicyTransaction(
  lineId: string,
  modePolicy: GatewayModePolicy
): Promise<{ ok: boolean; message: string }> {
  const actor = requireCurrentUser();
  if (!isValidFirestoreId(lineId)) return { ok: false, message: 'معرف الخط غير صالح.' };
  const logId = makeSafeFirestoreId('log');

  try {
    await runTransaction(db, async (tx) => {
      const ref = doc(db, 'lines', lineId);
      const snap = await tx.get(ref);
      if (!snap.exists()) throw new Error('الخط غير موجود.');

      tx.update(ref, {
        modePolicy,
        updatedAt: serverTimestamp(),
      });
      tx.set(doc(db, 'auditLogs', logId), {
        id: logId,
        actorUid: actor.uid,
        actorLabel: actor.label,
        action: 'LINE_MODE_POLICY_CHANGED',
        targetLabel: String(snap.data().name ?? lineId),
        detail: `تغيير سياسة الخط إلى ${modePolicy} (ينتظر Gateway في المرحلة 5).`,
        createdAt: serverTimestamp(),
      });
    });
    return {
      ok: true,
      message: `تم تحديث سياسة الخط إلى ${modePolicy === 'managed' ? 'Managed Mode' : 'Bypass Mode'}.`,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `lines/${lineId}`);
  }
}

export async function upsertSystemSettingsTransaction(
  nextSettings: SystemPolicySettings
): Promise<{ ok: boolean; message: string }> {
  const actor = requireCurrentUser();
  const ref = doc(db, 'systemSettings', DEFAULT_SETTINGS_ID);
  const logId = makeSafeFirestoreId('log');

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(ref);
      const payload = {
        id: DEFAULT_SETTINGS_ID,
        exhaustionBehavior: nextSettings.exhaustionBehavior,
        countUploadAndDownload: Boolean(nextSettings.countUploadAndDownload),
        countUsageDuringBypass: Boolean(nextSettings.countUsageDuringBypass),
        newDeviceBonusGB: Math.max(0, Math.min(100, Number(nextSettings.newDeviceBonusGB) || NEW_DEVICE_BONUS_GB)),
        lowQuotaAlertPercent: Math.max(0, Math.min(100, Number(nextSettings.lowQuotaAlertPercent) || 85)),
        dataSourceNotice: (nextSettings.dataSourceNotice || '').slice(0, 280),
        updatedByUid: actor.uid,
        updatedAt: serverTimestamp(),
      };
      if (snap.exists()) {
        tx.update(ref, {
          exhaustionBehavior: payload.exhaustionBehavior,
          countUploadAndDownload: payload.countUploadAndDownload,
          countUsageDuringBypass: payload.countUsageDuringBypass,
          newDeviceBonusGB: payload.newDeviceBonusGB,
          lowQuotaAlertPercent: payload.lowQuotaAlertPercent,
          dataSourceNotice: payload.dataSourceNotice,
          updatedByUid: payload.updatedByUid,
          updatedAt: payload.updatedAt,
        });
      } else {
        tx.set(ref, payload);
      }

      tx.set(doc(db, 'auditLogs', logId), {
        id: logId,
        actorUid: actor.uid,
        actorLabel: actor.label,
        action: 'SETTINGS_UPDATED',
        targetLabel: 'systemSettings/default',
        detail: 'تحديث سياسات النظام في Firestore.',
        createdAt: serverTimestamp(),
      });
    });

    return { ok: true, message: 'تم حفظ إعدادات السياسة في Firestore.' };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `systemSettings/${DEFAULT_SETTINGS_ID}`);
  }
}

/**
 * Helper exported for Phase 4/5 integration: computes next valid YYYY-MM cycle id.
 */
export { getNextCycleId };
