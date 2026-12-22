import type {
  EngineeringTask,
  ExecutionStatus,
  ExecutionSummary,
  ToolAvailability,
  ToolCategory,
  ToolIntegrationItem,
} from '../types/engineering';

export interface TaskFilterOptions {
  search: string;
  status: ExecutionStatus | 'all';
  phase: number | 'all';
}

export interface ToolFilterOptions {
  search: string;
  category: ToolCategory | 'all';
  availability: ToolAvailability | 'all';
}

function normalize(value: string): string {
  return value.trim().toLocaleLowerCase('ar');
}

export function filterTasks(
  tasks: EngineeringTask[],
  options: TaskFilterOptions
): EngineeringTask[] {
  const query = normalize(options.search);
  return tasks.filter((item) => {
    if (options.status !== 'all' && item.status !== options.status) {
      return false;
    }
    if (options.phase !== 'all' && item.phase !== options.phase) {
      return false;
    }
    if (!query) {
      return true;
    }
    const haystack = [
      item.id,
      item.task,
      item.tool,
      item.reason,
      item.scope,
      item.evidence,
      item.verificationTest,
    ]
      .join(' ')
      .toLocaleLowerCase('ar');
    return haystack.includes(query);
  });
}

export function filterTools(
  tools: ToolIntegrationItem[],
  options: ToolFilterOptions
): ToolIntegrationItem[] {
  const query = normalize(options.search);
  return tools.filter((tool) => {
    if (options.category !== 'all' && tool.category !== options.category) {
      return false;
    }
    if (options.availability !== 'all' && tool.availability !== options.availability) {
      return false;
    }
    if (!query) {
      return true;
    }
    const haystack = [
      String(tool.id),
      tool.name,
      tool.category,
      tool.role,
      tool.integrationPoint,
      tool.evidence,
      tool.requirements,
    ]
      .join(' ')
      .toLocaleLowerCase('ar');
    return haystack.includes(query);
  });
}

export function computeExecutionSummary(
  tasks: EngineeringTask[],
  tools: ToolIntegrationItem[]
): ExecutionSummary {
  let completedTasks = 0;
  let inProgressTasks = 0;
  let notStartedTasks = 0;
  let requiresConfigTasks = 0;
  let requiresHardwareTasks = 0;
  let blockedOrFailedTasks = 0;

  let implementedCount = 0;
  let plannedCount = 0;
  let externalDependencyCount = 0;

  for (const task of tasks) {
    if (task.status === 'Completed') completedTasks += 1;
    else if (task.status === 'In Progress') inProgressTasks += 1;
    else if (task.status === 'Not Started') notStartedTasks += 1;
    else if (task.status === 'Requires Configuration') requiresConfigTasks += 1;
    else if (task.status === 'Requires Hardware') requiresHardwareTasks += 1;
    else if (task.status === 'Blocked' || task.status === 'Failed') blockedOrFailedTasks += 1;

    if (task.workKind === 'implemented') implementedCount += 1;
    else if (task.workKind === 'planned') plannedCount += 1;
    else externalDependencyCount += 1;
  }

  let availableToolsCount = 0;
  let hardwareToolsCount = 0;
  let configToolsCount = 0;

  for (const tool of tools) {
    if (tool.availability === 'available_now' || tool.availability === 'cli_only') {
      availableToolsCount += 1;
    } else if (tool.availability === 'requires_hardware') {
      hardwareToolsCount += 1;
    } else if (
      tool.availability === 'needs_install_or_config' ||
      tool.availability === 'needs_account_or_billing_review'
    ) {
      configToolsCount += 1;
    }
  }

  return {
    totalTasks: tasks.length,
    completedTasks,
    inProgressTasks,
    notStartedTasks,
    requiresConfigTasks,
    requiresHardwareTasks,
    blockedOrFailedTasks,
    implementedCount,
    plannedCount,
    externalDependencyCount,
    totalTools: tools.length,
    availableToolsCount,
    hardwareToolsCount,
    configToolsCount,
  };
}

export function buildPhaseOneMarkdownReport(
  tasks: EngineeringTask[],
  tools: ToolIntegrationItem[]
): string {
  const summary = computeExecutionSummary(tasks, tools);
  const completedList = tasks
    .filter((t) => t.status === 'Completed')
    .map((t) => `- [${t.id}] ${t.task} (${t.tool}) — ${t.evidence}`)
    .join('\n');
  const pendingList = tasks
    .filter((t) => t.status !== 'Completed')
    .map((t) => `- [${t.id}] ${t.task} — الحالة: ${t.status}`)
    .join('\n');

  return `# Router Control — Phase 3 Engineering Report

## ملخص الحالات الفعلي (محسوب تلقائيًا من السجل)
- إجمالي المهام المسجلة: ${summary.totalTasks}
- مكتملة بدليل: ${summary.completedTasks}
- قيد التنفيذ: ${summary.inProgressTasks}
- لم تبدأ: ${summary.notStartedTasks}
- تحتاج إعداد/حساب: ${summary.requiresConfigTasks}
- تحتاج Hardware: ${summary.requiresHardwareTasks}
- إجمالي الأدوات الموثقة: ${summary.totalTools} (متاحة الآن/CLI: ${summary.availableToolsCount} | تحتاج إعداد/حساب: ${summary.configToolsCount} | تحتاج Hardware: ${summary.hardwareToolsCount})

## المهام المكتملة بدليل
${completedList || '- لا توجد مهام مكتملة بعد.'}

## المهام المؤجلة أو المعتمدة على إعداد/Hardware
${pendingList || '- لا يوجد.'}

## الخدمات السحابية المربوطة
- Firebase Authentication (Google Sign-In) + Cloud Firestore (Enterprise Free Tier — بدون Billing) + Security Rules منشورة.
- لا يوجد Cloud Functions أو Cloud Scheduler أو Network Engine أو Gateway فعلي حتى الآن.

## الخطوة التالية
- انتظار مراجعة المسؤول وموافقته الصريحة قبل بدء المرحلة 4 أو حسم قرارات الهاردوير للمرحلة 5.
`;
}
