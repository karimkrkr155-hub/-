import { useState, type FormEvent } from 'react';
import { ChevronDown, Plus } from 'lucide-react';
import { calculatePersonQuotaSnapshot } from '../../domain/quota';
import type { RouterControlSandboxState } from '../../types/domain';

interface PersonsPageProps {
  state: RouterControlSandboxState;
  onAddPerson: (input: {
    name: string;
    roleLabel: string;
    monthlyBaseQuotaGB: number;
    activeLineId: string;
  }) => { ok: boolean; message: string };
  onUpdateBaseQuota: (personId: string, newBaseGB: number) => { ok: boolean; message: string };
}

export function PersonsPage({ state, onAddPerson, onUpdateBaseQuota }: PersonsPageProps) {
  const [name, setName] = useState('');
  const [roleLabel, setRoleLabel] = useState('عضو');
  const [baseQuota, setBaseQuota] = useState('40');
  const [lineId, setLineId] = useState(state.lines[0]?.id ?? 'line-home-main');
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const result = onAddPerson({
      name,
      roleLabel,
      monthlyBaseQuotaGB: Number(baseQuota),
      activeLineId: lineId,
    });
    setFeedback(result);
    if (result.ok) {
      setName('');
      setBaseQuota('40');
    }
  };

  const handleSaveQuota = (personId: string) => {
    const result = onUpdateBaseQuota(personId, Number(editValue));
    setFeedback(result);
    if (result.ok) {
      setEditingId(null);
      setEditValue('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-[#0F172A]">الأشخاص والحصص الأساسية</h1>
        <p className="text-sm text-[#475569]">
          بيانات معاينة محلية محفوظة في المتصفح فقط (جاهزة للربط مع Collection{' '}
          <bdi dir="ltr" className="font-mono text-xs inline-block">persons</bdi> في المرحلة 3).
          الحصة الأساسية المتبقية <strong>لا تُرحّل</strong> للشهر التالي.
        </p>
      </div>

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

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-4"
      >
        <h2 className="text-base font-semibold text-[#0F172A]">إضافة شخص جديد (محليًا)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="space-y-1">
            <label htmlFor="person-name" className="block text-xs font-medium text-[#334155]">
              الاسم
            </label>
            <input
              id="person-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: عمر"
              className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:bg-white"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="person-role" className="block text-xs font-medium text-[#334155]">
              الصفة
            </label>
            <input
              id="person-role"
              type="text"
              value={roleLabel}
              onChange={(e) => setRoleLabel(e.target.value)}
              placeholder="عضو / ضيف / عائلة"
              className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:bg-white"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="person-quota" className="block text-xs font-medium text-[#334155]">
              الحصة الأساسية الشهرية (GB)
            </label>
            <input
              id="person-quota"
              type="number"
              min="1"
              step="0.5"
              required
              value={baseQuota}
              onChange={(e) => setBaseQuota(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-md tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:bg-white"
            />
          </div>
          <div className="space-y-1 relative">
            <label htmlFor="person-line" className="block text-xs font-medium text-[#334155]">
              الخط المرتبط
            </label>
            <div className="relative">
              <select
                id="person-line"
                value={lineId}
                onChange={(e) => setLineId(e.target.value)}
                className="w-full appearance-none pl-9 pr-3 py-2 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:bg-white"
              >
                {state.lines.map((line) => (
                  <option key={line.id} value={line.id}>
                    {line.name}
                  </option>
                ))}
              </select>
              <ChevronDown
                className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
            </div>
          </div>
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] transition-colors"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>إضافة الشخص</span>
        </button>
      </form>

      <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-right">
            <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569] border-b border-[#E2E8F0]">
              <tr>
                <th className="py-3 px-4">الشخص</th>
                <th className="py-3 px-3">الأجهزة</th>
                <th className="py-3 px-3 whitespace-nowrap">الأساسية</th>
                <th className="py-3 px-3 whitespace-nowrap">الإضافات / 3GB</th>
                <th className="py-3 px-3 whitespace-nowrap">المستهلك / الإجمالي</th>
                <th className="py-3 px-3 whitespace-nowrap">الحالة</th>
                <th className="py-3 px-3 whitespace-nowrap">تعديل الأساسية</th>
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
                const deviceCount = state.devices.filter((d) => d.personId === person.id).length;
                const isEditing = editingId === person.id;

                return (
                  <tr key={person.id} className="hover:bg-[#F8FAFC] align-middle">
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-[#0F172A]">{person.name}</p>
                      <p className="text-xs text-[#64748B]">{person.roleLabel}</p>
                    </td>
                    <td className="py-3.5 px-3 text-xs text-[#334155] tabular-nums">
                      {deviceCount} أجهزة
                    </td>
                    <td className="py-3.5 px-3 text-xs font-mono text-[#0F172A] tabular-nums" dir="ltr">
                      {snap.baseQuotaGB} GB
                    </td>
                    <td className="py-3.5 px-3 text-xs font-mono text-[#475569] tabular-nums" dir="ltr">
                      +{snap.addonQuotaGB} / +{snap.deviceBonusGB} GB
                    </td>
                    <td className="py-3.5 px-3 text-xs font-mono text-[#0F172A] tabular-nums" dir="ltr">
                      {snap.usedGB} / {snap.totalAllowedGB} GB
                    </td>
                    <td className="py-3.5 px-3 text-xs whitespace-nowrap font-medium">
                      <span
                        className={
                          snap.isExhausted
                            ? 'text-[#B91C1C]'
                            : snap.isLowQuota
                              ? 'text-[#B45309]'
                              : 'text-[#15803D]'
                        }
                      >
                        {snap.isExhausted
                          ? 'منتهية الحصة'
                          : snap.isLowQuota
                            ? 'قرب النفاد'
                            : 'ضمن الحصة'}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      {isEditing ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min="1"
                            step="0.5"
                            aria-label={`الحصة الجديدة لـ ${person.name}`}
                            value={editValue}
                            onChange={(e) => setEditValue(e.target.value)}
                            className="w-20 px-2 py-1 text-xs border border-[#CBD5E1] rounded tabular-nums"
                          />
                          <button
                            type="button"
                            onClick={() => handleSaveQuota(person.id)}
                            className="px-2.5 py-1 text-xs font-semibold text-white bg-[#0F172A] rounded"
                          >
                            حفظ
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="px-2 py-1 text-xs text-[#475569] hover:underline"
                          >
                            إلغاء
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(person.id);
                            setEditValue(String(person.monthlyBaseQuotaGB));
                          }}
                          className="text-xs font-semibold text-[#1D4ED8] hover:underline"
                        >
                          تعديل
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
