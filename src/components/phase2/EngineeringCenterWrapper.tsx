import { useMemo, useState } from 'react';
import { ENGINEERING_TASKS, TOOLS_MAP } from '../../data/engineeringData';
import { computeExecutionSummary } from '../../utils/engineeringFilters';
import { ArchitectureDecisionsSection } from '../ArchitectureDecisionsSection';
import { ExecutionLogSection } from '../ExecutionLogSection';
import { OverviewSection } from '../OverviewSection';
import { PhaseReportSection } from '../PhaseReportSection';
import { ToolsMapSection } from '../ToolsMapSection';
import type { SectionId } from '../TopNav';

interface EngineeringCenterWrapperProps {
  onExportReport: () => void;
}

const TABS: Array<{ id: SectionId; label: string }> = [
  { id: 'overview', label: 'نظرة عامة' },
  { id: 'tasks', label: 'سجل المهام' },
  { id: 'tools', label: 'خريطة الأدوات' },
  { id: 'architecture', label: 'المعمارية والقرارات' },
  { id: 'report', label: 'التقرير الهندسي' },
];

export function EngineeringCenterWrapper({ onExportReport }: EngineeringCenterWrapperProps) {
  const [activeTab, setActiveTab] = useState<SectionId>('overview');
  const summary = useMemo(
    () => computeExecutionSummary(ENGINEERING_TASKS, TOOLS_MAP),
    []
  );

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E2E8F0] overflow-x-auto">
        <div className="flex items-center gap-1 min-w-max" role="tablist" aria-label="أقسام مركز المتابعة الهندسي">
          {TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`relative px-4 py-3 text-sm font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'text-[#0F172A] after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-[#1D4ED8]'
                    : 'text-[#475569] hover:text-[#0F172A]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {activeTab === 'overview' && (
        <OverviewSection summary={summary} onNavigate={setActiveTab} />
      )}
      {activeTab === 'tasks' && <ExecutionLogSection tasks={ENGINEERING_TASKS} />}
      {activeTab === 'tools' && <ToolsMapSection tools={TOOLS_MAP} />}
      {activeTab === 'architecture' && <ArchitectureDecisionsSection />}
      {activeTab === 'report' && (
        <PhaseReportSection summary={summary} onExportReport={onExportReport} />
      )}
    </div>
  );
}
