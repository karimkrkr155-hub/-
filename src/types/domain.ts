export type DeviceAccessState = 'allowed' | 'blocked' | 'bypass';
export type GatewayModePolicy = 'managed' | 'bypass';
export type TrafficConfidence = 'high' | 'medium' | 'low' | 'unknown';
export type ExhaustionBehavior = 'block_internet' | 'throttle_minimal' | 'alert_only';

export interface PersonRecord {
  id: string;
  name: string;
  roleLabel: string;
  monthlyBaseQuotaGB: number;
  status: 'active' | 'paused';
  activeLineId: string;
  createdAt: string;
}

export interface DeviceRecord {
  id: string;
  stableDeviceKey: string;
  label: string;
  hostname: string;
  macAddress: string;
  lastIp: string;
  personId: string;
  isNewBonusGranted: boolean;
  bonusGBGranted: number;
  accessState: DeviceAccessState;
  usedBytesThisCycle: number;
  lastSeenLabel: string;
  createdAt: string;
}

export interface LineRecord {
  id: string;
  name: string;
  provider: string;
  wanInterface: string;
  routerModel: string;
  hardwareChecked: boolean;
  gatewayConnected: boolean;
  modePolicy: GatewayModePolicy;
  monthlyPlanGB: number;
  status: 'planned' | 'disconnected';
}

export interface QuotaCycleRecord {
  id: string; // YYYY-MM
  personId: string;
  baseQuotaGB: number;
  addonQuotaGB: number;
  deviceBonusGB: number;
  usedBytes: number;
  resetApplied: boolean;
  idempotencyKey: string; // `${personId}__${cycleId}`
  updatedAt: string;
}

export interface QuotaAddonRecord {
  id: string;
  personId: string;
  cycleId: string;
  addedGB: number;
  addedBy: string;
  reason: string;
  expiresAtEndOfCycle: boolean;
  createdAt: string;
}

export interface UsageDayPoint {
  dateLabel: string;
  downloadGB: number;
  uploadGB: number;
  totalGB: number;
}

export interface TrafficCategoryPoint {
  id: string;
  category: string;
  bytesGB: number;
  confidence: TrafficConfidence;
  note: string;
}

export interface AuditLogEntry {
  id: string;
  actor: string;
  action:
    | 'PERSON_ADDED'
    | 'PERSON_QUOTA_UPDATED'
    | 'DEVICE_ADDED'
    | 'DEVICE_BONUS_GRANTED'
    | 'DEVICE_BONUS_SKIPPED'
    | 'DEVICE_ACCESS_CHANGED'
    | 'DEVICE_REASSIGNED'
    | 'ADDON_ADDED'
    | 'MONTHLY_RENEWAL_EXECUTED'
    | 'MONTHLY_RENEWAL_SKIPPED_DUPLICATE'
    | 'LINE_ADDED'
    | 'LINE_MODE_POLICY_CHANGED'
    | 'SETTINGS_UPDATED'
    | 'SANDBOX_RESET';
  targetLabel: string;
  detail: string;
  createdAt: string;
}

export interface SystemPolicySettings {
  exhaustionBehavior: ExhaustionBehavior;
  countUploadAndDownload: boolean;
  countUsageDuringBypass: boolean;
  newDeviceBonusGB: number;
  lowQuotaAlertPercent: number;
  dataSourceNotice: string;
}

export interface RouterControlSandboxState {
  schemaVersion: number;
  isDemoPreview: true;
  currentCycleId: string; // YYYY-MM
  executedRenewalCycles: string[];
  grantedBonusDeviceKeys: string[];
  persons: PersonRecord[];
  devices: DeviceRecord[];
  lines: LineRecord[];
  quotaCycles: QuotaCycleRecord[];
  quotaAddons: QuotaAddonRecord[];
  dailyUsagePreview: UsageDayPoint[];
  trafficCategoriesPreview: TrafficCategoryPoint[];
  auditLogs: AuditLogEntry[];
  settings: SystemPolicySettings;
}

export interface PersonQuotaSnapshot {
  personId: string;
  cycleId: string;
  baseQuotaGB: number;
  addonQuotaGB: number;
  deviceBonusGB: number;
  totalAllowedGB: number;
  usedGB: number;
  remainingGB: number;
  usagePercent: number;
  isExhausted: boolean;
  isLowQuota: boolean;
}
