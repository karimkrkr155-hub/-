import { ArrowLeft } from 'lucide-react';
import {
  ENVIRONMENT_FACTS,
  ROADMAP_PHASES,
} from '../data/engineeringData';
import type { ExecutionSummary } from '../types/engineering';
import { StatusText } from './StatusText';
import type { SectionId } from './TopNav';

interface OverviewSectionProps {
  summary: ExecutionSummary;
  onNavigate: (section: SectionId) => void;
}

export function OverviewSection({ summary, onNavigate }: OverviewSectionProps) {
  return (
    <div className="space-y-10">
      <section className="pt-2 border-b border-[#E2E8F0] pb-8">
        <div className="max-w-3xl space-y-3">
          <p className="text-xs font-medium text-[#475569]">
            المرحلة 3 من 10 · <bdi dir="ltr" className="inline-block">Firebase Auth + Cloud Firestore + Security Rules</bdi> · بدون Billing أو Gateway فعلي
          </p>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0F172A]">
            Engineering Execution Center
          </h1>
          <p className="text-[15px] leading-relaxed text-[#334155]">
            مركز متابعة هندسي حقيقي لمشروع{' '}
            <strong dir="ltr" className="inline-block">Router Control</strong>. يفصل هذا المركز
            بوضوح بين ما تم تنفيذه وإثباته فعليًا في المراحل 1 إلى 3، وما تم التخطيط له فقط، وما
            يتطلب إعداد حسابات أو أجهزة Gateway حقيقية قبل بدء التحكم في الشبكة.
          </p>
          <p className="text-xs text-[#64748B]">
            حالة الربط السحابي: <bdi dir="ltr" className="inline-block">Firebase</bdi> مربوط (خطة مجانية بدون Billing) · المراحل 4–10 مقفلة لحين الموافقة
          </p>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onNavigate('tasks')}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2"
          >
            <span>مراجعة سجل المهام</span>
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate('architecture')}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-[#0F172A] bg-white border border-[#CBD5E1] rounded-md hover:bg-[#F8FAFC] transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8]"
          >
            قرارات قبل Network Engine
          </button>
        </div>
      </section>

      <section aria-label="ملخص الحالة الفعلي المحسوب من السجل">
        <div className="grid grid-cols-2 lg:grid-cols-4 border border-[#E2E8F0] bg-white rounded-lg divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-[#E2E8F0]">
          <div className="p-5 space-y-1">
            <p className="text-xs text-[#475569]">مهام مكتملة بدليل</p>
            <p className="text-2xl font-bold text-[#0F172A] tabular-nums" dir="ltr">
              <span className="inline-block text-right w-full" dir="rtl">
                <span dir="ltr" className="inline-block">
                  {summary.completedTasks}{' '}
                  <span className="text-sm font-normal text-[#64748B]">/ {summary.totalTasks}</span>
                </span>
              </span>
            </p>
            <p className="text-xs text-[#64748B]">عبر المراحل 1 إلى 3</p>
          </div>
          <div className="p-5 space-y-1">
            <p className="text-xs text-[#475569]">الأدوات المتاحة الآن / CLI</p>
            <p className="text-2xl font-bold text-[#0F172A] tabular-nums">
              <span dir="ltr" className="inline-block">
                {summary.availableToolsCount}{' '}
                <span className="text-sm font-normal text-[#64748B]">/ {summary.totalTools}</span>
              </span>
            </p>
            <p className="text-xs text-[#64748B]">بناءً على الفحص الفعلي للحاوية</p>
          </div>
          <div className="p-5 space-y-1">
            <p className="text-xs text-[#475569]">أدوات تحتاج إعداد أو حساب</p>
            <p className="text-2xl font-bold text-[#B45309] tabular-nums">
              {summary.configToolsCount}
            </p>
            <p className="text-xs text-[#64748B]">GitHub / Firebase / GCP / QA</p>
          </div>
          <div className="p-5 space-y-1">
            <p className="text-xs text-[#475569]">أدوات تحتاج Hardware فعلي</p>
            <p className="text-2xl font-bold text-[#9A3412] tabular-nums">
              {summary.hardwareToolsCount}
            </p>
            <p className="text-xs text-[#64748B]">OpenWrt / nftables / tc / WireGuard</p>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-6 space-y-2">
          <p className="text-xs font-medium text-[#15803D]">تم تنفيذه فعليًا</p>
          <p className="text-2xl font-bold text-[#0F172A] tabular-nums">
            {summary.implementedCount} مهام
          </p>
          <p className="text-sm text-[#475569] leading-relaxed">
            فحص البيئة، التوثيق المعماري، واجهة الإدارة المحلية، ربط{' '}
            <bdi dir="ltr" className="inline-block font-mono text-xs">Firebase Auth</bdi> و
            <bdi dir="ltr" className="inline-block font-mono text-xs">Firestore</bdi> ونشر قواعد الأمان.
          </p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-lg p-6 space-y-2">
          <p className="text-xs font-medium text-[#475569]">مخطط له فقط (غير منفّذ)</p>
          <p className="text-2xl font-bold text-[#0F172A] tabular-nums">
            {summary.plannedCount} مهام
          </p>
          <p className="text-sm text-[#475569] leading-relaxed">
            منطق الحصص السحابي (<bdi dir="ltr" className="inline-block">Cloud Functions / Scheduler</bdi> بالمرحلة 4) والاختبارات النهائية الشاملة (المرحلة 9).
          </p>
        </div>

        <div className="bg-white border border-[#E2E8F0] rounded-lg p-6 space-y-2">
          <p className="text-xs font-medium text-[#9A3412]">يحتاج Hardware أو إعداد مستقبلي</p>
          <p className="text-2xl font-bold text-[#0F172A] tabular-nums">
            {summary.externalDependencyCount} مهام
          </p>
          <p className="text-sm text-[#475569] leading-relaxed">
            ربط GitHub وJava للـ Emulator وGCP (بعد الموافقة)، وجهاز Gateway بـ OpenWrt/Linux لتنفيذ nftables وtc وSQM وTraffic Accounting وWireGuard.
          </p>
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E2E8F0]">
            <h2 className="text-base font-semibold text-[#0F172A]">
              نتيجة الفحص الفعلي لبيئة التطوير
            </h2>
            <p className="text-xs text-[#64748B] mt-0.5">
              بيانات مباشرة تم قراءتها بأوامر فحص محلية في 2026-12-22
            </p>
          </div>
          <div className="divide-y divide-[#E2E8F0]">
            {ENVIRONMENT_FACTS.map((fact) => (
              <div key={fact.label} className="px-5 py-3.5 space-y-1">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-[#0F172A]">{fact.label}</span>
                  <span
                    className={`text-xs font-medium whitespace-nowrap ${
                      fact.tone === 'neutral'
                        ? 'text-[#475569]'
                        : fact.available
                          ? 'text-[#15803D]'
                          : 'text-[#B45309]'
                    }`}
                  >
                    {fact.statusLabel ?? (fact.available ? 'متاح' : 'غير مهيأ')}
                  </span>
                </div>
                <p className="text-xs font-mono text-[#334155]" dir="ltr">
                  {fact.value}
                </p>
                <p className="text-xs text-[#64748B] leading-relaxed">{fact.detail}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-7 bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E2E8F0] flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-[#0F172A]">خارطة المراحل الـ 10</h2>
              <p className="text-xs text-[#64748B] mt-0.5">
                المراحل 1 إلى 3 مكتملة — المراحل 4 إلى 10 مقفلة لحين الموافقة
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-right">
              <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569] border-b border-[#E2E8F0]">
                <tr>
                  <th className="py-2.5 px-4 whitespace-nowrap">المرحلة</th>
                  <th className="py-2.5 px-4">الهدف</th>
                  <th className="py-2.5 px-4 whitespace-nowrap">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {ROADMAP_PHASES.map((phase) => (
                  <tr
                    key={phase.phase}
                    className={
                      phase.phase === 3
                        ? 'bg-[#EFF6FF]/50'
                        : 'hover:bg-[#F8FAFC] transition-colors'
                    }
                  >
                    <td className="py-3 px-4 align-top whitespace-nowrap font-mono text-xs text-[#334155] tabular-nums">
                      {phase.phase.toString().padStart(2, '0')}
                    </td>
                    <td className="py-3 px-4 align-top space-y-0.5">
                      <p className="font-semibold text-[#0F172A]">{phase.title}</p>
                      <p className="text-xs text-[#475569] leading-relaxed">{phase.goal}</p>
                      <p className="text-[11px] text-[#64748B]">{phase.note}</p>
                    </td>
                    <td className="py-3 px-4 align-top text-xs whitespace-nowrap">
                      <StatusText status={phase.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
