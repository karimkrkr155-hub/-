import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { bytesToGB, calculatePersonQuotaSnapshot } from '../../domain/quota';
import type { RouterControlSandboxState, TrafficConfidence } from '../../types/domain';

interface ReportsPageProps {
  state: RouterControlSandboxState;
}

const PIE_COLORS = ['#1D4ED8', '#334155', '#0F766E', '#B45309'];

const CONFIDENCE_LABELS: Record<TrafficConfidence, string> = {
  high: 'ثقة عالية',
  medium: 'ثقة متوسطة',
  low: 'ثقة منخفضة',
  unknown: 'غير مصنّف (Unknown)',
};

export function ReportsPage({ state }: ReportsPageProps) {
  const byPersonData = state.persons.map((person) => {
    const cycle = state.quotaCycles.find(
      (c) => c.personId === person.id && c.id === state.currentCycleId
    );
    const snap = calculatePersonQuotaSnapshot(
      cycle,
      person,
      state.settings.lowQuotaAlertPercent
    );
    return {
      name: person.name,
      usedGB: snap.usedGB,
      allowedGB: snap.totalAllowedGB,
    };
  });

  const byDeviceData = state.devices.map((device) => ({
    name: device.label.replace(' (مثال)', ''),
    usedGB: bytesToGB(device.usedBytesThisCycle),
  }));

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-[#0F172A]">التقارير والتحليلات (Recharts)</h1>
        <p className="text-sm text-[#475569]">
          <strong>تنبيه شفافية:</strong> جميع الرسوم البيانية أدناه تعتمد على{' '}
          <strong>بيانات معاينة محلية للاختبار فقط</strong> وليست قراءات من راوتر فعلي. تصنيف
          التطبيقات في المرحلة 6 سيسجّل دائمًا <bdi dir="ltr" className="inline-block">Unknown Traffic</bdi>{' '}
          ومستوى الثقة بسبب قيود التشفير (<bdi dir="ltr" className="inline-block">TLS 1.3 / DoH / VPN</bdi>).
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-3">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">الاستهلاك اليومي (معاينة)</h2>
            <p className="text-xs text-[#64748B]">الإجمالي مقابل التنزيل والرفع خلال 7 أيام تجريبية</p>
          </div>
          <div className="w-full h-64 min-h-[240px]" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={state.dailyUsagePreview}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="dateLabel" tick={{ fill: '#475569', fontSize: 12 }} />
                <YAxis tick={{ fill: '#475569', fontSize: 12 }} unit="G" />
                <Tooltip formatter={(value) => [`${String(value)} GB`, '']} />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="totalGB"
                  name="الإجمالي"
                  stroke="#0F172A"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="downloadGB"
                  name="تنزيل"
                  stroke="#1D4ED8"
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
                <Line
                  type="monotone"
                  dataKey="uploadGB"
                  name="رفع"
                  stroke="#64748B"
                  strokeWidth={1.5}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-3">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">الاستهلاك حسب الشخص (معاينة)</h2>
            <p className="text-xs text-[#64748B]">مقارنة المستهلك مع السقف الإجمالي للدورة {state.currentCycleId}</p>
          </div>
          <div className="w-full h-64 min-h-[240px]" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byPersonData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="name" tick={{ fill: '#475569', fontSize: 12 }} />
                <YAxis tick={{ fill: '#475569', fontSize: 12 }} unit="G" />
                <Tooltip formatter={(value) => [`${String(value)} GB`, '']} />
                <Legend />
                <Bar dataKey="usedGB" name="مستهلك" fill="#1D4ED8" radius={[3, 3, 0, 0]} />
                <Bar dataKey="allowedGB" name="السقف المسموح" fill="#CBD5E1" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-3">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">الاستهلاك حسب الجهاز (معاينة)</h2>
            <p className="text-xs text-[#64748B]">مقارنة الأجهزة المسجلة في وضع المعاينة</p>
          </div>
          <div className="w-full h-64 min-h-[240px]" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byDeviceData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis type="number" tick={{ fill: '#475569', fontSize: 12 }} unit="G" />
                <YAxis type="category" dataKey="name" width={110} tick={{ fill: '#475569', fontSize: 11 }} />
                <Tooltip formatter={(value) => [`${String(value)} GB`, '']} />
                <Bar dataKey="usedGB" name="مستهلك (GB)" fill="#0F172A" radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-3">
          <div>
            <h2 className="text-base font-semibold text-[#0F172A]">
              تصنيف النشاط مع <bdi dir="ltr" className="inline-block">Unknown Traffic</bdi>
            </h2>
            <p className="text-xs text-[#64748B]">
              توضيح حدود التصنيف — لا ندّعي كشف كل التطبيقات المشفّرة
            </p>
          </div>
          <div className="w-full h-56 min-h-[220px]" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={state.trafficCategoriesPreview}
                  dataKey="bytesGB"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  outerRadius={78}
                  innerRadius={44}
                  isAnimationActive={false}
                >
                  {state.trafficCategoriesPreview.map((entry, idx) => (
                    <Cell key={entry.id} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(value) => [`${String(value)} GB`, '']} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="divide-y divide-[#F1F5F9] border-t border-[#E2E8F0] pt-2">
            {state.trafficCategoriesPreview.map((cat) => (
              <div key={cat.id} className="py-2 flex items-start justify-between gap-3 text-xs">
                <div>
                  <p className="font-medium text-[#0F172A]">{cat.category}</p>
                  <p className="text-[11px] text-[#64748B]">{cat.note}</p>
                </div>
                <span
                  className={`whitespace-nowrap font-medium ${
                    cat.confidence === 'unknown' ? 'text-[#B45309]' : 'text-[#475569]'
                  }`}
                >
                  {CONFIDENCE_LABELS[cat.confidence]}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
