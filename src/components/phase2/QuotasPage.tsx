import { useState, type FormEvent } from 'react';
import { ChevronDown, Plus, RefreshCw } from 'lucide-react';
import { calculatePersonQuotaSnapshot, getNextCycleId } from '../../domain/quota';
import type { RouterControlSandboxState } from '../../types/domain';

interface QuotasPageProps {
  state: RouterControlSandboxState;
  onAddAddon: (input: {
    personId: string;
    addedGB: number;
    reason: string;
  }) => { ok: boolean; message: string };
  onRunRenewal: (targetCycleId: string) => { ok: boolean; message: string };
}

export function QuotasPage({ state, onAddAddon, onRunRenewal }: QuotasPageProps) {
  const [personId, setPersonId] = useState(state.persons[0]?.id ?? 'person-karim');
  const [addedGB, setAddedGB] = useState('10');
  const [reason, setReason] = useState('');
  const [targetCycleId, setTargetCycleId] = useState(() => getNextCycleId(state.currentCycleId));
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const handleAddon = (e: FormEvent) => {
    e.preventDefault();
    const res = onAddAddon({
      personId,
      addedGB: Number(addedGB),
      reason,
    });
    setFeedback(res);
    if (res.ok) {
      setReason('');
    }
  };

  const handleRenewal = () => {
    const res = onRunRenewal(targetCycleId.trim());
    setFeedback(res);
    if (res.ok) {
      setTargetCycleId(getNextCycleId(targetCycleId.trim()));
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-[#0F172A]">الحصص والإضافات والتجديد الشهري</h1>
        <p className="text-sm text-[#475569]">
          تطبيق محلي مختبر لجميع السياسات المتفق عليها قبل ربطها بـ{' '}
          <bdi dir="ltr" className="inline-block">Cloud Functions</bdi> و{' '}
          <bdi dir="ltr" className="inline-block">Cloud Scheduler</bdi> في المرحلة 4.
        </p>
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 space-y-1">
          <p className="font-semibold text-[#0F172A]">لا ترحيل للمتبقي</p>
          <p className="text-[#475569] leading-relaxed">
            الحصة الأساسية المتبقية في نهاية الشهر لا تُرحّل للدورة التالية.
          </p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 space-y-1">
          <p className="font-semibold text-[#0F172A]">الإضافات لا تصفر الاستهلاك</p>
          <p className="text-[#475569] leading-relaxed">
            إضافة جيجابايت يدوية تزيد السقف المتاح وتنتهي بنهاية الشهر الحالي.
          </p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 space-y-1">
          <p className="font-semibold text-[#0F172A]">تجديد آمن من التكرار</p>
          <p className="text-[#475569] leading-relaxed">
            محمي بمفتاح <span className="font-mono inline-block" dir="ltr">idempotencyKey</span> يمنع
            التنفيذ مرتين لنفس الشهر.
          </p>
        </div>
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 space-y-1">
          <p className="font-semibold text-[#0F172A]">منحة 3GB مرة واحدة</p>
          <p className="text-[#475569] leading-relaxed">
            مرتبطة بالهوية المستقرة للجهاز ولا تُعاد عند التجديد الشهري.
          </p>
        </div>
      </section>

      {feedback && (
        <div
          role="status"
          className={`px-4 py-3 rounded-md border text-sm ${
            feedback.ok
              ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'
              : 'bg-[#FEF2F2] border-[#FECACA] text-[#991B1B]'
          }`}
        >
          {feedback.message}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleAddon}
          className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-4"
        >
          <h2 className="text-base font-semibold text-[#0F172A]">
            إضافة رصيد يدوي (تنتهي بنهاية{' '}
            <span className="font-mono text-sm inline-block" dir="ltr">
              {state.currentCycleId}
            </span>
            )
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1">
              <label htmlFor="addon-person" className="block text-xs font-medium text-[#334155]">
                الشخص
              </label>
              <div className="relative">
                <select
                  id="addon-person"
                  value={personId}
                  onChange={(e) => setPersonId(e.target.value)}
                  className="w-full appearance-none pl-9 pr-3 py-2 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:bg-white"
                >
                  {state.persons.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
                <ChevronDown
                  className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
              </div>
            </div>
            <div className="space-y-1">
              <label htmlFor="addon-gb" className="block text-xs font-medium text-[#334155]">
                الكمية (GB)
              </label>
              <input
                id="addon-gb"
                type="number"
                min="0.5"
                step="0.5"
                required
                value={addedGB}
                onChange={(e) => setAddedGB(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-md tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:bg-white"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="addon-reason" className="block text-xs font-medium text-[#334155]">
                السبب (اختياري)
              </label>
              <input
                id="addon-reason"
                type="text"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="مثال: رصيد دراسة"
                className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:bg-white"
              />
            </div>
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] transition-colors"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>تطبيق الإضافة اليدوية</span>
          </button>
        </form>

        <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-4">
          <h2 className="text-base font-semibold text-[#0F172A]">محاكاة التجديد الشهري الآمن</h2>
          <p className="text-xs text-[#475569] leading-relaxed">
            يعيد عداد الاستهلاك إلى صفر، ينهي الإضافات السابقة، ولا يرحّل المتبقي من الحصة
            الأساسية. جرّب إدخال نفس الدورة مرتين للتحقق من منع التكرار.
          </p>
          <div className="space-y-1">
            <label htmlFor="renewal-cycle" className="block text-xs font-medium text-[#334155]">
              الدورة المستهدفة (YYYY-MM)
            </label>
            <input
              id="renewal-cycle"
              type="text"
              dir="ltr"
              value={targetCycleId}
              onChange={(e) => setTargetCycleId(e.target.value)}
              placeholder="2027-01"
              className="w-full px-3 py-2 text-sm font-mono bg-[#F8FAFC] border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:bg-white"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRenewal}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#0F172A] rounded-md hover:bg-[#1E293B] transition-colors"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>تنفيذ التجديد الشهري</span>
            </button>
            <button
              type="button"
              onClick={() => setFeedback(onRunRenewal(state.currentCycleId))}
              className="px-3 py-2 text-xs font-medium text-[#475569] border border-[#CBD5E1] rounded-md hover:bg-[#F8FAFC]"
            >
              اختبار منع التكرار ({state.currentCycleId})
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0]">
          <h2 className="text-base font-semibold text-[#0F172A]">
            تفاصيل الدورة النشطة (<span className="font-mono text-sm inline-block" dir="ltr">{state.currentCycleId}</span>)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-right">
            <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569] border-b border-[#E2E8F0]">
              <tr>
                <th className="py-3 px-4">الشخص</th>
                <th className="py-3 px-3 whitespace-nowrap">أساسية</th>
                <th className="py-3 px-3 whitespace-nowrap">إضافات (تنتهي شهريًا)</th>
                <th className="py-3 px-3 whitespace-nowrap">منح 3GB</th>
                <th className="py-3 px-3 whitespace-nowrap">مستهلك / إجمالي</th>
                <th className="py-3 px-3 whitespace-nowrap">مفتاح منع التكرار</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {state.persons.map((person) => {
                const cycle = state.quotaCycles.find(
                  (c) => c.personId === person.id && c.id === state.currentCycleId
                );
                const snap = calculatePersonQuotaSnapshot(
                  cycle,
                  person,
                  state.settings.lowQuotaAlertPercent
                );
                return (
                  <tr key={person.id} className="hover:bg-[#F8FAFC]">
                    <td className="py-3 px-4 font-semibold text-[#0F172A]">{person.name}</td>
                    <td className="py-3 px-3 font-mono text-xs tabular-nums" dir="ltr">
                      {snap.baseQuotaGB} GB
                    </td>
                    <td className="py-3 px-3 font-mono text-xs tabular-nums text-[#1D4ED8]" dir="ltr">
                      +{snap.addonQuotaGB} GB
                    </td>
                    <td className="py-3 px-3 font-mono text-xs tabular-nums text-[#15803D]" dir="ltr">
                      +{snap.deviceBonusGB} GB
                    </td>
                    <td className="py-3 px-3 font-mono text-xs tabular-nums" dir="ltr">
                      {snap.usedGB} / {snap.totalAllowedGB} GB
                    </td>
                    <td className="py-3 px-3 font-mono text-[11px] text-[#64748B]" dir="ltr">
                      {cycle?.idempotencyKey ?? `${person.id}__${state.currentCycleId}`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0]">
          <h2 className="text-base font-semibold text-[#0F172A]">
            السجل التاريخي للعمليات (Audit Log — Append-Only)
          </h2>
        </div>
        <div className="divide-y divide-[#E2E8F0] max-h-80 overflow-y-auto">
          {state.auditLogs.map((log) => (
            <div key={log.id} className="px-5 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <div className="space-y-0.5">
                <p className="font-semibold text-[#0F172A]">{log.targetLabel}</p>
                <p className="text-[#475569]">{log.detail}</p>
              </div>
              <div className="text-left shrink-0">
                <p className="font-mono text-[11px] text-[#334155]" dir="ltr">
                  {log.action}
                </p>
                <p className="text-[11px] text-[#64748B]">{log.actor}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
