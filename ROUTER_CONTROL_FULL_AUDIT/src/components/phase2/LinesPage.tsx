import { useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import type { GatewayModePolicy, RouterControlSandboxState } from '../../types/domain';

interface LinesPageProps {
  state: RouterControlSandboxState;
  onAddLine: (input: {
    name: string;
    provider: string;
    routerModel: string;
    monthlyPlanGB: number;
  }) => { ok: boolean; message: string };
  onChangeModePolicy: (
    lineId: string,
    mode: GatewayModePolicy
  ) => { ok: boolean; message: string };
}

export function LinesPage({ state, onAddLine, onChangeModePolicy }: LinesPageProps) {
  const [name, setName] = useState('');
  const [provider, setProvider] = useState('');
  const [routerModel, setRouterModel] = useState('');
  const [monthlyPlanGB, setMonthlyPlanGB] = useState('250');
  const [feedback, setFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const res = onAddLine({
      name,
      provider,
      routerModel,
      monthlyPlanGB: Number(monthlyPlanGB),
    });
    setFeedback(res);
    if (res.ok) {
      setName('');
      setProvider('');
      setRouterModel('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-[#0F172A]">الخطوط والراوترات</h1>
        <p className="text-sm text-[#475569]">
          لا نفترض دعم أي موديل راوتر قبل فحصه فعليًا في المرحلة 7. تغيير وضع{' '}
          <bdi dir="ltr" className="inline-block">Managed / Bypass</bdi> هنا يسجل السياسة فقط
          ولا يغيّر توجيه الترافيك حتى يُبنى <bdi dir="ltr" className="inline-block">Gateway</bdi> في المرحلة 5.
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

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {state.lines.map((line) => (
          <article
            key={line.id}
            className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[#0F172A]">{line.name}</h2>
                <p className="text-xs text-[#64748B] mt-0.5">{line.provider}</p>
              </div>
              <span className="text-xs font-medium text-[#9A3412] whitespace-nowrap">
                غير متصل بـ Gateway
              </span>
            </div>

            <dl className="grid grid-cols-2 gap-3 text-xs border-y border-[#F1F5F9] py-3">
              <div>
                <dt className="text-[#64748B]">موديل الراوتر</dt>
                <dd className="text-[#0F172A] font-medium mt-0.5">{line.routerModel}</dd>
              </div>
              <div>
                <dt className="text-[#64748B]">حالة فحص الهاردوير</dt>
                <dd className="text-[#B45309] font-medium mt-0.5">
                  {line.hardwareChecked ? 'تم الفحص' : 'لم يُفحص فعليًا بعد'}
                </dd>
              </div>
              <div>
                <dt className="text-[#64748B]">واجهة WAN</dt>
                <dd className="text-[#334155] mt-0.5">{line.wanInterface}</dd>
              </div>
              <div>
                <dt className="text-[#64748B]">سعة الباقة (تقديرية)</dt>
                <dd className="text-[#0F172A] font-mono tabular-nums mt-0.5" dir="ltr">
                  {line.monthlyPlanGB} GB
                </dd>
              </div>
            </dl>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="text-[11px] text-[#64748B]">سياسة الوضع (تهيئة واجهة فقط)</p>
                <div
                  className="inline-flex items-center gap-1 p-0.5 bg-[#F1F5F9] rounded-md"
                  role="group"
                  aria-label={`وضع الخط ${line.name}`}
                >
                  {(['managed', 'bypass'] as GatewayModePolicy[]).map((mode) => {
                    const active = line.modePolicy === mode;
                    return (
                      <button
                        key={mode}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setFeedback(onChangeModePolicy(line.id, mode))}
                        className={`px-3 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                          active
                            ? mode === 'bypass'
                              ? 'bg-[#B45309] text-white'
                              : 'bg-[#0F172A] text-white'
                            : 'text-[#475569] hover:text-[#0F172A]'
                        }`}
                      >
                        {mode === 'managed' ? 'Managed Mode' : 'Bypass Mode'}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                disabled
                title="غير متاح قبل ربط راوتر فعلي واختباره في المرحلة 7"
                className="px-3 py-2 text-xs font-medium text-[#64748B] border border-[#CBD5E1] rounded-md bg-[#F8FAFC] cursor-not-allowed whitespace-nowrap"
              >
                إعادة تشغيل الراوتر (يتطلب Hardware)
              </button>
            </div>
          </article>
        ))}
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-4"
      >
        <h2 className="text-base font-semibold text-[#0F172A]">إضافة خط جديد (تخطيط مسبق)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="space-y-1">
            <label htmlFor="line-name" className="block text-xs font-medium text-[#334155]">
              اسم الخط
            </label>
            <input
              id="line-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="مثال: خط الطابق العلوي"
              className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:bg-white"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="line-provider" className="block text-xs font-medium text-[#334155]">
              مزود الخدمة
            </label>
            <input
              id="line-provider"
              type="text"
              value={provider}
              onChange={(e) => setProvider(e.target.value)}
              placeholder="اختياري"
              className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:bg-white"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="line-model" className="block text-xs font-medium text-[#334155]">
              موديل الراوتر (إن عُرف)
            </label>
            <input
              id="line-model"
              type="text"
              value={routerModel}
              onChange={(e) => setRouterModel(e.target.value)}
              placeholder="غير مفحوص فعليًا"
              className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-md focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:bg-white"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="line-plan" className="block text-xs font-medium text-[#334155]">
              سعة الباقة الشهرية (GB)
            </label>
            <input
              id="line-plan"
              type="number"
              min="0"
              value={monthlyPlanGB}
              onChange={(e) => setMonthlyPlanGB(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-md tabular-nums focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:bg-white"
            />
          </div>
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] transition-colors"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>إضافة الخط كإعداد مخطط</span>
        </button>
      </form>
    </div>
  );
}
