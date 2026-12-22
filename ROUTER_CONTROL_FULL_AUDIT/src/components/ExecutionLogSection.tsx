import { useMemo, useState } from 'react';
import { ChevronDown, RotateCcw, Search, X } from 'lucide-react';
import { STATUS_LABELS_AR } from '../data/engineeringData';
import type { EngineeringTask, ExecutionStatus } from '../types/engineering';
import { filterTasks } from '../utils/engineeringFilters';
import { StatusText } from './StatusText';

interface ExecutionLogSectionProps {
  tasks: EngineeringTask[];
}

const STATUS_FILTER_OPTIONS: Array<ExecutionStatus | 'all'> = [
  'all',
  'Completed',
  'In Progress',
  'Not Started',
  'Requires Configuration',
  'Requires Hardware',
];

export function ExecutionLogSection({ tasks }: ExecutionLogSectionProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<ExecutionStatus | 'all'>('all');
  const [phaseFilter, setPhaseFilter] = useState<number | 'all'>('all');
  const [selectedTask, setSelectedTask] = useState<EngineeringTask | null>(null);

  const filteredTasks = useMemo(
    () => filterTasks(tasks, { search, status: statusFilter, phase: phaseFilter }),
    [tasks, search, statusFilter, phaseFilter]
  );

  const hasFilters = search.trim() !== '' || statusFilter !== 'all' || phaseFilter !== 'all';

  const resetFilters = () => {
    setSearch('');
    setStatusFilter('all');
    setPhaseFilter('all');
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold text-[#0F172A]">سجل المهام الهندسية</h1>
        <p className="text-sm text-[#475569]">
          لا تتحول أي مهمة إلى <strong>مكتملة بدليل</strong> لمجرد كتابة الكود — اضغط على أي
          مهمة لعرض الأداة، سبب الاستخدام، نطاق العمل، طريقة الربط، النتيجة المتوقعة، واختبار
          التحقق الفعلي.
        </p>
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-7 relative">
            <label htmlFor="task-search" className="sr-only">
              بحث في المهام الهندسية
            </label>
            <Search
              className="w-4 h-4 text-[#64748B] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="task-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث باسم المهمة أو الأداة (مثل: nftables, Firestore, GitHub)..."
              className="w-full pr-9 pl-3 py-2 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-md text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:bg-white"
            />
          </div>

          <div className="md:col-span-3 relative">
            <label htmlFor="phase-select" className="sr-only">
              تصفية حسب المرحلة
            </label>
            <select
              id="phase-select"
              value={phaseFilter === 'all' ? 'all' : String(phaseFilter)}
              onChange={(e) =>
                setPhaseFilter(e.target.value === 'all' ? 'all' : Number(e.target.value))
              }
              className="w-full appearance-none pl-9 pr-3 py-2 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-md text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:bg-white"
            >
              <option value="all">جميع المراحل (1–10)</option>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                <option key={num} value={num}>
                  المرحلة {num}
                </option>
              ))}
            </select>
            <ChevronDown
              className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
          </div>

          <div className="md:col-span-2 flex items-center justify-end">
            <button
              type="button"
              onClick={resetFilters}
              disabled={!hasFilters}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[#334155] border border-[#CBD5E1] rounded-md hover:bg-[#F8FAFC] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>إعادة ضبط</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="تصفية حسب الحالة">
          {STATUS_FILTER_OPTIONS.map((option) => {
            const active = statusFilter === option;
            const label = option === 'all' ? 'الكل' : STATUS_LABELS_AR[option];
            return (
              <button
                key={option}
                type="button"
                onClick={() => setStatusFilter(option)}
                aria-pressed={active}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-[#0F172A] text-white'
                    : 'bg-[#F1F5F9] text-[#334155] hover:bg-[#E2E8F0]'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        <p className="text-xs text-[#64748B] tabular-nums">
          عرض {filteredTasks.length} من أصل {tasks.length} مهمة هندسية
        </p>
      </div>

      {filteredTasks.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-10 text-center space-y-3">
          <p className="text-sm font-medium text-[#0F172A]">لا توجد مهام تطابق معايير البحث الحالية.</p>
          <p className="text-xs text-[#64748B]">جرّب تغيير كلمة البحث أو إعادة ضبط الفلاتر.</p>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF]"
          >
            إعادة ضبط الفلاتر
          </button>
        </div>
      ) : (
        <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-right">
              <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569] border-b border-[#E2E8F0]">
                <tr>
                  <th className="py-3 px-4 w-[24%]">المهمة</th>
                  <th className="py-3 px-3 w-[16%]">الأداة</th>
                  <th className="py-3 px-3 w-[23%]">سبب الاستخدام</th>
                  <th className="py-3 px-3 w-[12%] whitespace-nowrap">حالة التنفيذ</th>
                  <th className="py-3 px-3 w-[16%]">الاختبار</th>
                  <th className="py-3 px-3 w-[9%] whitespace-nowrap">تفاصيل</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filteredTasks.map((task) => (
                  <tr
                    key={task.id}
                    className="hover:bg-[#F8FAFC] transition-colors align-top"
                  >
                    <td className="py-3.5 px-4 min-w-[200px]">
                      <p className="font-semibold text-[#0F172A] leading-snug">{task.task}</p>
                      <p className="text-[11px] font-mono text-[#64748B] mt-1 inline-block" dir="ltr">
                        P{task.phase} · {task.id}
                      </p>
                    </td>
                    <td className="py-3.5 px-3 text-xs text-[#334155] leading-relaxed min-w-[130px]">
                      {task.tool}
                    </td>
                    <td className="py-3.5 px-3 text-xs text-[#475569] leading-relaxed min-w-[180px]">
                      {task.reason}
                    </td>
                    <td className="py-3.5 px-3 text-xs whitespace-nowrap">
                      <StatusText status={task.status} />
                    </td>
                    <td className="py-3.5 px-3 text-xs text-[#334155] leading-relaxed min-w-[130px]">
                      {task.verificationTest}
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setSelectedTask(task)}
                        aria-label={`عرض تفاصيل المهمة ${task.task}`}
                        className="text-xs font-semibold text-[#1D4ED8] hover:text-[#1E40AF] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded px-1 py-0.5"
                      >
                        عرض الدليل
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {selectedTask && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="task-detail-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F172A]/45"
          onClick={() => setSelectedTask(null)}
        >
          <div
            className="w-full max-w-2xl bg-white border border-[#E2E8F0] rounded-lg overflow-hidden max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-[#E2E8F0] flex items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-mono text-[#64748B]" dir="ltr">
                  {selectedTask.id} · Phase {selectedTask.phase}
                </p>
                <h2 id="task-detail-title" className="text-lg font-bold text-[#0F172A]">
                  {selectedTask.task}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTask(null)}
                aria-label="إغلاق نافذة التفاصيل"
                className="p-2 rounded-md text-[#475569] hover:bg-[#F1F5F9] hover:text-[#0F172A]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4 border-b border-[#E2E8F0]">
                <div>
                  <p className="text-xs text-[#64748B]">الحالة الحالية</p>
                  <div className="mt-1">
                    <StatusText status={selectedTask.status} />
                  </div>
                </div>
                <div>
                  <p className="text-xs text-[#64748B]">الأداة المستخدمة</p>
                  <p className="font-medium text-[#0F172A] mt-1">{selectedTask.tool}</p>
                </div>
              </div>

              <dl className="space-y-3">
                <div>
                  <dt className="text-xs font-semibold text-[#475569]">سبب استخدام الأداة</dt>
                  <dd className="text-[#0F172A] mt-0.5 leading-relaxed">{selectedTask.reason}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-[#475569]">الجزء الذي تعمل عليه</dt>
                  <dd className="text-[#0F172A] mt-0.5">{selectedTask.scope}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-[#475569]">طريقة ربطها بباقي النظام</dt>
                  <dd className="text-[#0F172A] mt-0.5 leading-relaxed">{selectedTask.integration}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-[#475569]">النتيجة المتوقعة</dt>
                  <dd className="text-[#0F172A] mt-0.5 leading-relaxed">{selectedTask.expectedOutcome}</dd>
                </div>
                <div>
                  <dt className="text-xs font-semibold text-[#475569]">اختبار التحقق</dt>
                  <dd className="text-[#0F172A] mt-0.5 font-mono text-xs" dir="ltr">
                    {selectedTask.verificationTest}
                  </dd>
                </div>
                <div className="pt-3 border-t border-[#E2E8F0]">
                  <dt className="text-xs font-semibold text-[#475569]">دليل التنفيذ الفعلي</dt>
                  <dd className="text-[#334155] mt-1 bg-[#F8FAFC] border border-[#E2E8F0] rounded-md p-3 text-xs leading-relaxed">
                    {selectedTask.evidence}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="px-6 py-3 bg-[#F8FAFC] border-t border-[#E2E8F0] flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedTask(null)}
                className="px-4 py-2 text-xs font-semibold text-white bg-[#0F172A] rounded-md hover:bg-[#1E293B]"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
