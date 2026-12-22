import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { calculatePersonQuotaSnapshot } from '../../domain/quota';
import type { RouterControlSandboxState } from '../../types/domain';
import type { AppPageId } from './SidebarLayout';

interface DashboardPageProps {
  state: RouterControlSandboxState;
  onNavigate: (page: AppPageId) => void;
}

export function DashboardPage({ state, onNavigate }: DashboardPageProps) {
  const snapshots = state.persons.map((person) => {
    const cycle = state.quotaCycles.find(
      (c) => c.personId === person.id && c.id === state.currentCycleId
    );
    return {
      person,
      snap: calculatePersonQuotaSnapshot(cycle, person, state.settings.lowQuotaAlertPercent),
    };
  });

  const totalAllowedGB = Math.round(
    snapshots.reduce((sum, x) => sum + x.snap.totalAllowedGB, 0) * 100
  ) / 100;
  const totalUsedGB = Math.round(
    snapshots.reduce((sum, x) => sum + x.snap.usedGB, 0) * 100
  ) / 100;
  const exhaustedCount = snapshots.filter((x) => x.snap.isExhausted).length;
  const blockedPolicyCount = state.devices.filter((d) => d.accessState === 'blocked').length;

  return (
    <div className="space-y-8">
      <section className="bg-[#FFFBEB] border border-[#FDE68A] rounded-lg px-5 py-3.5 text-sm text-[#78350F] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <p className="leading-relaxed">
          <strong>بيانات معاينة محلية للاختبار فقط:</strong> الأرقام والأجهزة أدناه محفوظة محليًا
          في المتصفح لاختبار منطق الحصص والواجهات، وليست قراءات راوتر حقيقية أو متصلة بـ{' '}
          <bdi dir="ltr" className="inline-block">Firebase</bdi> أو{' '}
          <bdi dir="ltr" className="inline-block">Gateway</bdi>.
        </p>
        <button
          type="button"
          onClick={() => onNavigate('engineering')}
          className="text-xs font-semibold text-[#92400E] hover:underline whitespace-nowrap shrink-0 text-right sm:text-left"
        >
          راجع حالة التنفيذ الفعلية
        </button>
      </section>

      <section aria-label="ملخص المعاينة المحلية">
        <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#E2E8F0] bg-white rounded-lg divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-[#E2E8F0]">
          <div className="p-5 space-y-1">
            <p className="text-xs text-[#475569]">إجمالي الحصص المخصصة (معاينة)</p>
            <p className="text-2xl font-bold text-[#0F172A] tabular-nums">
              <span dir="ltr" className="inline-block">
                {totalAllowedGB} GB
              </span>
            </p>
            <p className="text-xs text-[#64748B]">
              للدورة <span className="font-mono inline-block" dir="ltr">{state.currentCycleId}</span> ·{' '}
              {state.persons.length} أشخاص
            </p>
          </div>
          <div className="p-5 space-y-1">
            <p className="text-xs text-[#475569]">الاستهلاك المحسوب (معاينة)</p>
            <p className="text-2xl font-bold text-[#1D4ED8] tabular-nums">
              <span dir="ltr" className="inline-block">
                {totalUsedGB} GB
              </span>
            </p>
            <p className="text-xs text-[#64748B]">بيانات محاكاة وليست من راوتر فعلي</p>
          </div>
          <div className="p-5 space-y-1">
            <p className="text-xs text-[#475569]">حسابات منتهية الحصة</p>
            <p className="text-2xl font-bold text-[#B91C1C] tabular-nums">{exhaustedCount}</p>
            <p className="text-xs text-[#64748B]">وفق سياسة الإيقاف عند النفاد</p>
          </div>
          <div className="p-5 space-y-1">
            <p className="text-xs text-[#475569]">أجهزة مسجلة (معاينة)</p>
            <p className="text-2xl font-bold text-[#0F172A] tabular-nums">
              {state.devices.length}
            </p>
            <p className="text-xs text-[#64748B]">{blockedPolicyCount} محظور بالسياسة فقط</p>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-lg p-5 flex flex-col">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">
                الاستهلاك اليومي (معاينة تجريبية)
              </h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                عرض عبر Recharts لاختبار التقارير — الأرقام غير مقروءة من شبكة حقيقية
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="text-xs font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap shrink-0"
            >
              كل التقارير
            </button>
          </div>
          <div className="w-full h-64 min-h-[240px]" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={state.dailyUsagePreview}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="dateLabel" tick={{ fill: '#475569', fontSize: 12 }} />
                <YAxis tick={{ fill: '#475569', fontSize: 12 }} unit="G" />
                <Tooltip
                  formatter={(value) => [`${String(value)} GB`, '']}
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid #E2E8F0',
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="downloadGB" name="تنزيل (معاينة)" fill="#1D4ED8" radius={[3, 3, 0, 0]} />
                <Bar dataKey="uploadGB" name="رفع (معاينة)" fill="#64748B" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-lg overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">حالة الحصص الحالية</h2>
              <p className="text-xs text-[#64748B] mt-0.5">محسوبة مباشرةً من محرك الحصص</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('quotas')}
              className="text-xs font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap shrink-0"
            >
              إدارة الحصص
            </button>
          </div>
          <div className="divide-y divide-[#E2E8F0] flex-1">
            {snapshots.map(({ person, snap }) => (
              <div key={person.id} className="px-5 py-4 space-y-2">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[#0F172A]">{person.name}</p>
                    <p className="text-xs text-[#64748B]">{person.roleLabel}</p>
                  </div>
                  <div className="text-left text-xs tabular-nums">
                    <p className="font-semibold text-[#0F172A]" dir="ltr">
                      {snap.usedGB} / {snap.totalAllowedGB} GB
                    </p>
                    <p
                      className={
                        snap.isExhausted
                          ? 'text-[#B91C1C] font-medium'
                          : snap.isLowQuota
                            ? 'text-[#B45309] font-medium'
                            : 'text-[#15803D]'
                      }
                    >
                      {snap.isExhausted ? (
                        'منتهية الحصة'
                      ) : snap.isLowQuota ? (
                        <>
                          قرب النفاد (<span dir="ltr" className="inline-block">{snap.usagePercent}%</span>)
                        </>
                      ) : (
                        <>
                          متاح <span dir="ltr" className="inline-block">{snap.remainingGB} GB</span>
                        </>
                      )}
                    </p>
                  </div>
                </div>
                <div className="w-full h-1.5 bg-[#E2E8F0] rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all ${
                      snap.isExhausted
                        ? 'bg-[#B91C1C]'
                        : snap.isLowQuota
                          ? 'bg-[#D97706]'
                          : 'bg-[#1D4ED8]'
                    }`}
                    style={{ width: `${snap.usagePercent}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between">
          <h2 className="text-base font-semibold text-[#0F172A]">آخر العمليات المسجلة محليًا</h2>
          <button
            type="button"
            onClick={() => onNavigate('quotas')}
            className="text-xs font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap"
          >
            السجل الكامل
          </button>
        </div>
        <div className="divide-y divide-[#E2E8F0]">
          {state.auditLogs.slice(0, 5).map((log) => (
            <div key={log.id} className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
              <div className="space-y-0.5">
                <p className="font-medium text-[#0F172A]">
                  {log.targetLabel} <span className="text-[#94A3B8]">·</span>{' '}
                  <span className="font-normal text-[#475569]">{log.detail}</span>
                </p>
              </div>
              <span className="font-mono text-[11px] text-[#64748B] whitespace-nowrap" dir="ltr">
                {log.action}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
