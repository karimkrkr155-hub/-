import { useCallback, useEffect, useState } from 'react';
import { DashboardPage } from './components/phase2/DashboardPage';
import { DevicesPage } from './components/phase2/DevicesPage';
import { EngineeringCenterWrapper } from './components/phase2/EngineeringCenterWrapper';
import { LinesPage } from './components/phase2/LinesPage';
import { PersonsPage } from './components/phase2/PersonsPage';
import { QuotasPage } from './components/phase2/QuotasPage';
import { ReportsPage } from './components/phase2/ReportsPage';
import { SettingsPage } from './components/phase2/SettingsPage';
import { SidebarLayout, type AppPageId } from './components/phase2/SidebarLayout';
import { CloudControlBanner } from './components/phase3/CloudControlBanner';
import { ENGINEERING_TASKS, TOOLS_MAP } from './data/engineeringData';
import {
  createInitialSandboxState,
  loadSandboxState,
  saveSandboxState,
} from './data/sandboxSeed';
import {
  addLine,
  addPerson,
  addQuotaAddon,
  registerDevice,
  runMonthlyRenewal,
  setDeviceAccessState,
  setLineModePolicy,
  updatePersonBaseQuota,
} from './domain/quota';
import { useFirebase } from './services/firebase/auth';
import { formatReadableFirebaseErrorAr } from './services/firebase/errors';
import {
  addLineTransaction,
  addPersonTransaction,
  addQuotaAddonTransaction,
  fetchCloudRouterControlSnapshot,
  registerDeviceTransaction,
  runMonthlyRenewalTransaction,
  setDeviceAccessStateTransaction,
  setLineModePolicyTransaction,
  updatePersonBaseQuotaTransaction,
  upsertSystemSettingsTransaction,
} from './services/firebase/repository';
import type {
  DeviceAccessState,
  GatewayModePolicy,
  RouterControlSandboxState,
} from './types/domain';
import { buildPhaseOneMarkdownReport } from './utils/engineeringFilters';
import { ChatWidget } from './components/ChatWidget';

function downloadTextFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function createEmptyCloudState(): RouterControlSandboxState {
  const now = new Date();
  const cycleId = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  return {
    schemaVersion: 3,
    isDemoPreview: true,
    currentCycleId: cycleId,
    executedRenewalCycles: [],
    grantedBonusDeviceKeys: [],
    persons: [],
    devices: [],
    lines: [],
    quotaCycles: [],
    quotaAddons: [],
    dailyUsagePreview: [],
    trafficCategoriesPreview: [],
    auditLogs: [],
    settings: {
      exhaustionBehavior: 'block_internet',
      countUploadAndDownload: true,
      countUsageDuringBypass: false,
      newDeviceBonusGB: 3,
      lowQuotaAlertPercent: 85,
      dataSourceNotice:
        'حالة سحابية فارغة من Cloud Firestore — أضف بياناتك الحقيقية أو عد إلى وضع المعاينة المحلية.',
    },
  };
}

export default function App() {
  const { authReady, user, isAdmin, dataMode } = useFirebase();

  const [activePage, setActivePage] = useState<AppPageId>('dashboard');
  const [localState, setLocalState] = useState<RouterControlSandboxState>(() => loadSandboxState());
  const [cloudState, setCloudState] = useState<RouterControlSandboxState>(() => createEmptyCloudState());
  const [syncBusy, setSyncBusy] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [cloudNotice, setCloudNotice] = useState<{ ok: boolean; message: string } | null>(null);
  const [lastSyncedIso, setLastSyncedIso] = useState<string | null>(null);

  const isCloudMode = dataMode === 'firebase' && Boolean(user);
  const activeState = isCloudMode ? cloudState : localState;

  useEffect(() => {
    saveSandboxState(localState);
  }, [localState]);

  const syncCloudSnapshot = useCallback(async () => {
    if (!authReady || !user) return;
    setSyncBusy(true);
    setSyncError(null);
    try {
      const snapshot = await fetchCloudRouterControlSnapshot(isAdmin);
      setCloudState(snapshot.state);
      setLastSyncedIso(snapshot.fetchedAtIso);
    } catch (error) {
      setSyncError(formatReadableFirebaseErrorAr(error));
    } finally {
      setSyncBusy(false);
    }
  }, [authReady, user, isAdmin]);

  useEffect(() => {
    if (isCloudMode) {
      void syncCloudSnapshot();
    }
  }, [isCloudMode, syncCloudSnapshot]);

  const runCloudMutation = (
    task: () => Promise<{ ok: boolean; message: string }>,
    pendingMessage: string
  ): { ok: boolean; message: string } => {
    if (!isAdmin) {
      const msg = 'هذه العملية متاحة للمسؤول (Admin) فقط وفق قواعد أمان Firestore.';
      setCloudNotice({ ok: false, message: msg });
      return { ok: false, message: msg };
    }
    setSyncBusy(true);
    setSyncError(null);
    setCloudNotice({ ok: true, message: pendingMessage });

    void (async () => {
      try {
        const res = await task();
        setCloudNotice({ ok: res.ok, message: res.message });
        if (res.ok) {
          await syncCloudSnapshot();
        }
      } catch (err) {
        const readable = formatReadableFirebaseErrorAr(err);
        setSyncError(readable);
        setCloudNotice({ ok: false, message: readable });
      } finally {
        setSyncBusy(false);
      }
    })();

    return { ok: true, message: pendingMessage };
  };

  const applyLocalResult = (result: {
    state: RouterControlSandboxState;
    ok: boolean;
    message: string;
  }) => {
    setLocalState(result.state);
    return { ok: result.ok, message: result.message };
  };

  const handleAddPerson = (input: {
    name: string;
    roleLabel: string;
    monthlyBaseQuotaGB: number;
    activeLineId: string;
  }) => {
    if (isCloudMode) {
      return runCloudMutation(
        () => addPersonTransaction(cloudState.currentCycleId, input),
        'جاري حفظ الشخص ودورة الحصة ذريًا في Cloud Firestore…'
      );
    }
    return applyLocalResult(addPerson(localState, input));
  };

  const handleUpdateBaseQuota = (personId: string, newBaseGB: number) => {
    if (isCloudMode) {
      return runCloudMutation(
        () => updatePersonBaseQuotaTransaction(personId, cloudState.currentCycleId, newBaseGB),
        'جاري تحديث الحصة الأساسية في Firestore دون تصفير الاستهلاك…'
      );
    }
    return applyLocalResult(updatePersonBaseQuota(localState, personId, newBaseGB));
  };

  const handleRegisterDevice = (input: {
    label: string;
    stableDeviceKey: string;
    hostname: string;
    macAddress: string;
    lastIp: string;
    personId: string;
  }) => {
    if (isCloudMode) {
      return runCloudMutation(
        () =>
          registerDeviceTransaction(
            cloudState.currentCycleId,
            cloudState.settings.newDeviceBonusGB,
            input
          ),
        'جاري تسجيل الجهاز والتحقق من سجل منحة 3GB في Firestore…'
      );
    }
    return applyLocalResult(registerDevice(localState, input));
  };

  const handleChangeDeviceAccess = (deviceId: string, nextState: DeviceAccessState) => {
    if (isCloudMode) {
      return runCloudMutation(
        () => setDeviceAccessStateTransaction(deviceId, nextState),
        'جاري تحديث سياسة الجهاز في Firestore…'
      );
    }
    return applyLocalResult(setDeviceAccessState(localState, deviceId, nextState));
  };

  const handleAddAddon = (input: { personId: string; addedGB: number; reason: string }) => {
    if (isCloudMode) {
      return runCloudMutation(
        () => addQuotaAddonTransaction(cloudState.currentCycleId, input),
        'جاري تسجيل الإضافة اليدوية في Firestore دون تصفير الاستهلاك…'
      );
    }
    return applyLocalResult(addQuotaAddon(localState, input));
  };

  const handleRunRenewal = (targetCycleId: string) => {
    if (isCloudMode) {
      return runCloudMutation(
        () => runMonthlyRenewalTransaction(cloudState.currentCycleId, targetCycleId),
        `جاري تنفيذ التجديد الشهري الذري للدورة ${targetCycleId}…`
      );
    }
    return applyLocalResult(runMonthlyRenewal(localState, targetCycleId));
  };

  const handleAddLine = (input: {
    name: string;
    provider: string;
    routerModel: string;
    monthlyPlanGB: number;
  }) => {
    if (isCloudMode) {
      return runCloudMutation(
        () => addLineTransaction(input),
        'جاري حفظ الخط في Firestore كإعداد مخطط…'
      );
    }
    return applyLocalResult(addLine(localState, input));
  };

  const handleChangeLineMode = (lineId: string, mode: GatewayModePolicy) => {
    if (isCloudMode) {
      return runCloudMutation(
        () => setLineModePolicyTransaction(lineId, mode),
        'جاري تحديث سياسة الخط في Firestore…'
      );
    }
    return applyLocalResult(setLineModePolicy(localState, lineId, mode));
  };

  const handleUpdateSettings = (patch: Partial<RouterControlSandboxState['settings']>) => {
    if (isCloudMode) {
      const merged = { ...cloudState.settings, ...patch };
      void runCloudMutation(
        () => upsertSystemSettingsTransaction(merged),
        'جاري حفظ السياسات في Firestore…'
      );
      return;
    }
    setLocalState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
      auditLogs: [
        {
          id: `log-${Date.now()}-set`,
          actor: 'مسؤول محلي (معاينة)',
          action: 'SETTINGS_UPDATED',
          targetLabel: 'إعدادات السياسة',
          detail: 'تم تحديث إعدادات المعاينة المحلية المعزولة (لا تُرفع لـ Firestore).',
          createdAt: new Date().toISOString(),
        },
        ...prev.auditLogs,
      ],
    }));
  };

  const handleResetSandbox = () => {
    if (isCloudMode) {
      setCloudNotice({
        ok: false,
        message: 'لا يُسمح بإعادة ضبط قاعدة بيانات Cloud Firestore من زر المعاينة المحلية.',
      });
      return;
    }
    const fresh = createInitialSandboxState();
    setLocalState({
      ...fresh,
      auditLogs: [
        {
          id: `log-${Date.now()}-rst`,
          actor: 'مسؤول محلي (معاينة)',
          action: 'SANDBOX_RESET',
          targetLabel: 'بيانات المعاينة',
          detail: 'تمت إعادة ضبط بيانات المعاينة المحلية إلى الحالة الافتراضية.',
          createdAt: new Date().toISOString(),
        },
        ...fresh.auditLogs,
      ],
    });
  };

  const handleExportReport = () => {
    const markdown = buildPhaseOneMarkdownReport(ENGINEERING_TASKS, TOOLS_MAP);
    downloadTextFile('router-control-engineering-report.md', markdown, 'text/markdown;charset=utf-8');
  };

  const handleExportSandboxJson = () => {
    downloadTextFile(
      isCloudMode
        ? 'router-control-cloud-snapshot.json'
        : 'router-control-phase2-local-snapshot.json',
      JSON.stringify(activeState, null, 2),
      'application/json;charset=utf-8'
    );
  };

  return (
    <>
      <SidebarLayout
        activePage={activePage}
        onSelectPage={setActivePage}
        currentCycleId={activeState.currentCycleId}
        onExportReport={handleExportReport}
      >
        <CloudControlBanner
          syncBusy={syncBusy}
          syncError={syncError}
          lastSyncedIso={lastSyncedIso}
          onSyncNow={() => void syncCloudSnapshot()}
          onClearSyncError={() => setSyncError(null)}
        />

        {isCloudMode && cloudNotice && (
          <div
            role="status"
            className={`mb-6 flex items-start justify-between gap-3 text-xs border rounded-md px-3.5 py-2.5 ${
              cloudNotice.ok
                ? 'bg-[#EFF6FF] border-[#BFDBFE] text-[#1E3A8A]'
                : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
            }`}
          >
            <span>{cloudNotice.message}</span>
            <button
              type="button"
              onClick={() => setCloudNotice(null)}
              className="text-[11px] font-semibold underline shrink-0"
            >
              إغلاق
            </button>
          </div>
        )}

        {activePage === 'dashboard' && (
          <DashboardPage state={activeState} onNavigate={setActivePage} />
        )}
        {activePage === 'persons' && (
          <PersonsPage
            state={activeState}
            onAddPerson={handleAddPerson}
            onUpdateBaseQuota={handleUpdateBaseQuota}
          />
        )}
        {activePage === 'devices' && (
          <DevicesPage
            state={activeState}
            onRegisterDevice={handleRegisterDevice}
            onChangeAccess={handleChangeDeviceAccess}
          />
        )}
        {activePage === 'lines' && (
          <LinesPage
            state={activeState}
            onAddLine={handleAddLine}
            onChangeModePolicy={handleChangeLineMode}
          />
        )}
        {activePage === 'quotas' && (
          <QuotasPage
            state={activeState}
            onAddAddon={handleAddAddon}
            onRunRenewal={handleRunRenewal}
          />
        )}
        {activePage === 'reports' && <ReportsPage state={activeState} />}
        {activePage === 'settings' && (
          <SettingsPage
            state={activeState}
            onUpdateSettings={handleUpdateSettings}
            onResetSandbox={handleResetSandbox}
            onExportSandboxJson={handleExportSandboxJson}
          />
        )}
        {activePage === 'engineering' && (
          <EngineeringCenterWrapper onExportReport={handleExportReport} />
        )}
      </SidebarLayout>
      <ChatWidget />
    </>
  );
}
