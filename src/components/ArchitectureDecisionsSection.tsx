import {
  ARCHITECTURE_LAYERS,
  FIRESTORE_SCHEMA_SPECS,
  NETWORK_DECISIONS_REQUIRED,
} from '../data/engineeringData';
import { StatusText } from './StatusText';

export function ArchitectureDecisionsSection() {
  return (
    <div className="space-y-10">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold text-[#0F172A]">المعمارية والقرارات الحاسمة</h1>
        <p className="text-sm text-[#475569] max-w-3xl">
          فصل صريح بين طبقة البيانات السحابية (<strong>Cloud Control Plane</strong>) ومحرك الشبكة
          المنزلي الفعلي (<strong>Local Gateway Data Plane</strong>). Firestore وCloud Run ليست
          بديلًا لـ Gateway يمر منه الترافيك.
        </p>
      </div>

      <section aria-labelledby="topology-heading" className="bg-white border border-[#E2E8F0] rounded-lg p-6 space-y-5">
        <div>
          <h2 id="topology-heading" className="text-base font-semibold text-[#0F172A]">
            مخطط تدفق البيانات والتحكم الفعلي
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            تعمل المرحلة الأولى حاليًا في المتصفح فقط — باقي الطبقات مخططة أو تتطلب Hardware
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-stretch">
          <div className="border border-[#E2E8F0] bg-[#EFF6FF]/60 rounded-md p-4 space-y-1.5">
            <p className="text-xs font-mono text-[#1D4ED8]" dir="ltr">01 · Browser / PWA</p>
            <p className="text-sm font-semibold text-[#0F172A]">واجهة الإدارة</p>
            <p className="text-xs text-[#475569] leading-relaxed">
              تعمل حاليًا كـ Engineering Execution Center فقط. لا تتصل براوتر حقيقي بعد.
            </p>
          </div>

          <div className="border border-[#E2E8F0] bg-[#F8FAFC] rounded-md p-4 space-y-1.5">
            <p className="text-xs font-mono text-[#475569]" dir="ltr">02 · Cloud (Planned)</p>
            <p className="text-sm font-semibold text-[#0F172A]">Firestore & Functions</p>
            <p className="text-xs text-[#475569] leading-relaxed">
              بيانات، صلاحيات، تجديد شهري آمن من التكرار، وإشعارات. لا تقطع الإنترنت وحدها.
            </p>
          </div>

          <div className="border border-[#E2E8F0] bg-[#FFFBEB]/60 rounded-md p-4 space-y-1.5">
            <p className="text-xs font-mono text-[#B45309]" dir="ltr">03 · WireGuard Tunnel</p>
            <p className="text-sm font-semibold text-[#0F172A]">قناة ربط مشفّرة</p>
            <p className="text-xs text-[#475569] leading-relaxed">
              مزامنة السياسات والقراءات مع طابور محلي (
              <bdi dir="ltr" className="inline-block">Store-and-Forward</bdi>) عند انقطاع السحابة.
            </p>
          </div>

          <div className="border border-[#E2E8F0] bg-[#FFF7ED]/70 rounded-md p-4 space-y-1.5">
            <p className="text-xs font-mono text-[#9A3412]" dir="ltr">04 · Home Gateway</p>
            <p className="text-sm font-semibold text-[#0F172A]">OpenWrt / Linux Engine</p>
            <p className="text-xs text-[#475569] leading-relaxed">
              الحظر الفعلي (nftables)، السرعات (tc/SQM)، DHCP، وBypass الحقيقي لكل نقاط الوصول.
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="decisions-heading" className="space-y-4">
        <div className="space-y-1 text-right">
          <h2 id="decisions-heading" className="text-xl font-bold text-[#0F172A]">
            <bdi dir="ltr" className="inline-block">
              Decisions Required Before Network Engine Development
            </bdi>
          </h2>
          <p className="text-sm text-[#475569]">
            قرارات ومعلومات إلزامية لا يجوز تجاوزها أو شراء Hardware قبل حسمها مع المسؤول.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {NETWORK_DECISIONS_REQUIRED.map((item) => (
            <article
              key={item.id}
              className="bg-white border border-[#E2E8F0] rounded-lg p-5 space-y-2"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-mono text-[#64748B]" dir="ltr">
                  {item.id}
                </span>
                <span className="flex items-center gap-2">
                  <span
                    className={
                      item.blockerLevel === 'عالي'
                        ? 'text-[#B91C1C] font-medium'
                        : 'text-[#B45309] font-medium'
                    }
                  >
                    أولوية: {item.blockerLevel}
                  </span>
                  <span className="text-[#CBD5E1]" aria-hidden="true">·</span>
                  <StatusText status={item.status} />
                </span>
              </div>
              <h3 className="text-base font-semibold text-[#0F172A]">{item.title}</h3>
              <p className="text-sm text-[#334155] leading-relaxed">{item.requirement}</p>
              <p className="text-xs text-[#64748B] leading-relaxed pt-2 border-t border-[#F1F5F9]">
                {item.technicalDetail}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section aria-labelledby="layers-heading" className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0]">
          <h2 id="layers-heading" className="text-base font-semibold text-[#0F172A]">
            الطبقات الهندسية الست للنظام
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-right">
            <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569] border-b border-[#E2E8F0]">
              <tr>
                <th className="py-3 px-4 whitespace-nowrap">#</th>
                <th className="py-3 px-4 whitespace-nowrap">الطبقة</th>
                <th className="py-3 px-4 whitespace-nowrap">مكان التشغيل</th>
                <th className="py-3 px-4">المسؤولية</th>
                <th className="py-3 px-4 whitespace-nowrap">الحالة الآن</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {ARCHITECTURE_LAYERS.map((layer) => (
                <tr key={layer.order} className="align-top hover:bg-[#F8FAFC]">
                  <td className="py-3 px-4 font-mono text-xs text-[#64748B] tabular-nums">
                    {layer.order}
                  </td>
                  <td className="py-3 px-4 font-semibold text-[#0F172A] whitespace-nowrap">
                    {layer.title}
                  </td>
                  <td className="py-3 px-4 text-xs text-[#334155] whitespace-nowrap">
                    {layer.location}
                  </td>
                  <td className="py-3 px-4 text-xs text-[#475569] leading-relaxed min-w-[240px]">
                    {layer.responsibility}
                  </td>
                  <td className="py-3 px-4 text-xs font-medium text-[#334155] whitespace-nowrap">
                    {layer.statusLabel}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="schema-heading" className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E2E8F0]">
          <h2 id="schema-heading" className="text-base font-semibold text-[#0F172A]">
            تصميم قاعدة البيانات المخطط له (Cloud Firestore — غير مربوط بعد)
          </h2>
          <p className="text-xs text-[#64748B] mt-0.5">
            توثيق مرجعي للمرحلة 3 فقط — لم يتم إنشاء أي مشروع Firebase أو Collection حتى الآن
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-right">
            <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569] border-b border-[#E2E8F0]">
              <tr>
                <th className="py-3 px-4 whitespace-nowrap">Collection</th>
                <th className="py-3 px-4">الغرض</th>
                <th className="py-3 px-4">الحقول الأساسية</th>
                <th className="py-3 px-4">سياسة الأمان</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0]">
              {FIRESTORE_SCHEMA_SPECS.map((col) => (
                <tr key={col.name} className="align-top hover:bg-[#F8FAFC]">
                  <td className="py-3 px-4 font-mono text-xs font-semibold text-[#1D4ED8] whitespace-nowrap" dir="ltr">
                    {col.name}
                  </td>
                  <td className="py-3 px-4 text-xs text-[#334155] leading-relaxed min-w-[180px]">
                    {col.purpose}
                  </td>
                  <td className="py-3 px-4 font-mono text-[11px] text-[#475569] min-w-[200px]" dir="ltr">
                    {col.keyFields}
                  </td>
                  <td className="py-3 px-4 text-xs text-[#475569] leading-relaxed min-w-[200px]">
                    {col.securityPolicy}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
