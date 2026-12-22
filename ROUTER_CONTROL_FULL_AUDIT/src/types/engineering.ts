export type ExecutionStatus =
  | 'Not Started'
  | 'In Progress'
  | 'Completed'
  | 'Failed'
  | 'Blocked'
  | 'Requires Hardware'
  | 'Requires Configuration';

export type ToolCategory =
  | 'التطوير وبناء التطبيق'
  | 'السحابة وقاعدة البيانات'
  | 'محرك الشبكة والتحكم الفعلي'
  | 'الاختبار والمراقبة'
  | 'الواجهة والتنبيهات';

export type WorkKind = 'implemented' | 'planned' | 'hardware_or_config';

export type ToolAvailability =
  | 'available_now'
  | 'cli_only'
  | 'needs_install_or_config'
  | 'needs_account_or_billing_review'
  | 'requires_hardware'
  | 'not_started';

export interface EngineeringTask {
  id: string;
  phase: number;
  task: string;
  tool: string;
  reason: string;
  scope: string;
  integration: string;
  expectedOutcome: string;
  verificationTest: string;
  status: ExecutionStatus;
  workKind: WorkKind;
  evidence: string;
  category: ToolCategory;
}

export interface ToolIntegrationItem {
  id: number;
  name: string;
  category: ToolCategory;
  role: string;
  integrationPoint: string;
  phaseTarget: string;
  status: ExecutionStatus;
  availability: ToolAvailability;
  evidence: string;
  requirements: string;
  unifiedWithId?: number;
  costNote?: string;
}

export interface RoadmapPhase {
  phase: number;
  title: string;
  goal: string;
  toolsSummary: string;
  status: ExecutionStatus;
  note: string;
}

export interface ArchitectureLayer {
  order: number;
  title: string;
  location: string;
  responsibility: string;
  statusLabel: string;
  currentState: WorkKind;
}

export interface FirestoreCollectionSpec {
  name: string;
  purpose: string;
  keyFields: string;
  securityPolicy: string;
}

export interface NetworkDecisionItem {
  id: string;
  title: string;
  requirement: string;
  technicalDetail: string;
  status: ExecutionStatus;
  blockerLevel: 'عالي' | 'متوسط';
}

export interface EnvironmentFact {
  label: string;
  value: string;
  detail: string;
  available: boolean;
  statusLabel?: string;
  tone?: 'ok' | 'warn' | 'neutral';
}

export interface ExecutionSummary {
  totalTasks: number;
  completedTasks: number;
  inProgressTasks: number;
  notStartedTasks: number;
  requiresConfigTasks: number;
  requiresHardwareTasks: number;
  blockedOrFailedTasks: number;
  implementedCount: number;
  plannedCount: number;
  externalDependencyCount: number;
  totalTools: number;
  availableToolsCount: number;
  hardwareToolsCount: number;
  configToolsCount: number;
}
