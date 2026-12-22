import { useState, type FormEvent } from 'react';
import { ChevronDown, Plus } from 'lucide-react';
import { bytesToGB } from '../../domain/quota';
import type { DeviceAccessState, RouterControlSandboxState } from '../../types/domain';

interface DevicesPageProps {
  state: RouterControlSandboxState;
  onRegisterDevice: (input: {
    label: string;
    stableDeviceKey: string;
    hostname: string;
    macAddress: string;
    lastIp: string;
    personId: string;
  }) => { ok: boolean; message: string };
  onChangeAccess: (deviceId: string, nextState: DeviceAccessState) => { ok: boolean; message: string };
}

const ACCESS_LABELS: Record<DeviceAccessState, string> = {
  allowed: 'مسموح (سياسة)',
  blocked: 'محظور (سياسة)',
  bypass: 'Bypass (سياسة)',
};

export function DevicesPage({ state, onRegisterDevice, onChangeAccess }: DevicesPageProps) {
  const [label, setLabel] = useState('');
  const [stableDeviceKey, setStableDeviceKey] = useState('');
  const [macAddress, setMacAddress] = useState('');
  const [personId, setPersonId] = useState(state.persons[0]?.id ?? 'person-karim');
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const result = onRegisterDevice({
      label,
      stableDeviceKey,
      hostname: label,
      macAddress,
      lastIp: 'غير مسند (معاينة)',
      personId,
    });
    setFeedback(result);
    if (result.ok) {
      setLabel('');
      setStableDeviceKey('');
      setMacAddress('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-[#0F172A]">الأجهزة والهوية المستقرة</h1>
        <p className="text-sm text-[#475569]">
          لا نعتمد على IP وحده. يحصل كل جهاز جديد على منحة <strong>3GB مرة واحدة فقط</strong>{' '}
          مرتبطة بمعرفه المستقر (<bdi dir="ltr" className="font-mono text-xs inline-block">stableDeviceKey</bdi>).
          أزرار الحظر/الـ Bypass هنا تغير <strong>حالة السياسة فقط</strong> ولا تقطع الإنترنت
          قبل بناء <bdi dir="ltr" className="inline-block">Gateway</bdi> في المرحلة 5.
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
        <h2 className="text-base font-semibold text-[#0F172A]">تسجيل جهاز جديد (اختبار قاعدة 3GB)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="space-y-1">
            <label htmlFor="dev-label" className="block text-xs font-medium text-[#334155]">
              اسم الجهاز
            </label>
            <input
              id="dev-label"
              type="text"
              required
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="مثال: هاتف اختبار"
              className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:bg-white"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="dev-key" className="block text-xs font-medium text-[#334155]">
              المعرف المستقر (stableDeviceKey)
            </label>
            <input
              id="dev-key"
              type="text"
              required
              dir="ltr"
              value={stableDeviceKey}
              onChange={(e) => setStableDeviceKey(e.target.value)}
              placeholder="dev-key-test-01"
              className="w-full px-3 py-2 text-sm font-mono bg-[#F8FAFC] border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:bg-white"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="dev-mac" className="block text-xs font-medium text-[#334155]">
              عنوان MAC (اختياري)
            </label>
            <input
              id="dev-mac"
              type="text"
              dir="ltr"
              value={macAddress}
              onChange={(e) => setMacAddress(e.target.value)}
              placeholder="AA:BB:CC:DD:EE:01"
              className="w-full px-3 py-2 text-sm font-mono bg-[#F8FAFC] border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:bg-white"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="dev-person" className="block text-xs font-medium text-[#334155]">
              الشخص المرتبط
            </label>
            <div className="relative">
              <select
                id="dev-person"
                value={personId}
                onChange={(e) => setPersonId(e.target.value)}
                className="w-full appearance-none pl-9 pr-3 py-2 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:bg-white"
              >
                {state.persons.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name}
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
          <span>تسجيل الجهاز</span>
        </button>
      </form>

      <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-right">
            <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569] border-b border-[#E2E8F0]">
              <tr>
                <th className="py-3 px-4">الجهاز والهوية</th>
                <th className="py-3 px-3">الشخص</th>
                <th className="py-3 px-3 whitespace-nowrap">منحة 3GB</th>
                <th className="py-3 px-3 whitespace-nowrap">الاستهلاك (معاينة)</th>
                <th className="py-3 px-3 whitespace-nowrap">حالة السياسة (غير مُنفّذة بالشبكة)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {state.devices.map((device) => {
                const owner = state.persons.find((p) => p.id === device.personId);
                return (
                  <tr key={device.id} className="hover:bg-[#F8FAFC] align-top">
                    <td className="py-3.5 px-4 min-w-[200px]">
                      <p className="font-semibold text-[#0F172A]">{device.label}</p>
                      <p className="text-[11px] font-mono text-[#64748B] mt-0.5" dir="ltr">
                        {device.stableDeviceKey} · {device.macAddress}
                      </p>
                      <p className="text-[11px] text-[#64748B] mt-0.5">{device.lastSeenLabel}</p>
                    </td>
                    <td className="py-3.5 px-3 text-xs text-[#334155] whitespace-nowrap">
                      {owner?.name ?? 'غير معيّن'}
                    </td>
                    <td className="py-3.5 px-3 text-xs whitespace-nowrap">
                      {device.isNewBonusGranted ? (
                        <span className="text-[#15803D] font-medium">
                          مُنحت (+{device.bonusGBGranted} GB)
                        </span>
                      ) : (
                        <span className="text-[#64748B]">غير مستحقة / سبق منحها</span>
                      )}
                    </td>
                    <td className="py-3.5 px-3 text-xs font-mono text-[#0F172A] tabular-nums whitespace-nowrap" dir="ltr">
                      {bytesToGB(device.usedBytesThisCycle)} GB
                    </td>
                    <td className="py-3.5 px-3 whitespace-nowrap">
                      <div className="inline-flex items-center gap-1 p-0.5 bg-[#F1F5F9] rounded-md" role="group" aria-label={`سياسة الوصول لـ ${device.label}`}>
                        {(['allowed', 'blocked', 'bypass'] as DeviceAccessState[]).map((mode) => {
                          const active = device.accessState === mode;
                          return (
                            <button
                              key={mode}
                              type="button"
                              aria-pressed={active}
                              onClick={() => setFeedback(onChangeAccess(device.id, mode))}
                              className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors ${
                                active
                                  ? mode === 'blocked'
                                    ? 'bg-[#B91C1C] text-white'
                                    : mode === 'bypass'
                                      ? 'bg-[#B45309] text-white'
                                      : 'bg-[#0F172A] text-white'
                                  : 'text-[#475569] hover:text-[#0F172A]'
                              }`}
                            >
                              {ACCESS_LABELS[mode]}
                            </button>
                          );
                        })}
                      </div>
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
