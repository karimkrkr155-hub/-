import { Download } from 'lucide-react';
import type { ExecutionSummary } from '../types/engineering';

interface PhaseReportSectionProps {
  summary: ExecutionSummary;
  onExportReport: () => void;
}

const REPORT_SECTIONS: Array<{ title: string; items: string[] }> = [
  {
    title: 'ما الذي تم إنجازه فعليًا في المرحلة 3 (P3-FB)؟',
    items: [
      'تهيئة مشروع Firebase (data-index-sc70r) وقاعدة Cloud Firestore Enterprise (ai-studio-702e0dc3-6c9e-4bb3-b35c-a7abfa76ea42) على الخطة المجانية بدون Billing.',
      'تفعيل Firebase Authentication عبر Google Sign-In (signInWithPopup) فقط مع التحقق من email_verified وفصل صلاحيات admin/member دون تخزين أي كلمات مرور.',
      'بناء المخطط الكامل في firebase-blueprint.json للـ 11 Collection المطلوبة + deviceBonuses + admins + test/connection.',
      'كتابة قواعد أمان مشدّدة (firestore.rules)، فحصها بـ @firebase/eslint-plugin-security-rules (0 أخطاء)، ونشرها فعليًا على قاعدة البيانات.',
      'تحويل عمليات الأشخاص والأجهزة والإضافات والتجديد الشهري إلى Firestore Transactions ذرية مع عزل وضع المعاينة المحلية عن السحابة.',
    ],
  },
  {
    title: 'الملفات الرئيسية المضافة أو المعدلة',
    items: [
      'firebase-applet-config.json · firebase.json · firebase-blueprint.json · security_spec.md · eslint.config.js · firestore.rules · firestore.rules.test.ts · .env.example',
      'src/services/firebase/ (config.ts, errors.ts, validation.ts, validation.test.ts, repository.ts, auth.tsx)',
      'src/components/ErrorBoundary.tsx · src/components/phase3/CloudControlBanner.tsx · src/components/phase2/SidebarLayout.tsx · src/App.tsx · src/main.tsx',
      'ARCHITECTURE.md · TOOLS_INTEGRATION_MAP.md · ENGINEERING_PROGRESS.md · src/data/engineeringData.ts',
    ],
  },
  {
    title: 'الأمان وعزل البيانات',
    items: [
      'Default-Deny Catch-All لكل مسار غير مصرّح به ومنع allow list: if isSignedIn() بالكامل.',
      'عزل PII في users/{uid} (للمالك أو المسؤول فقط) وعدم الثقة في Custom Claims القادمة من العميل.',
      'سجلات create-only غير قابلة للتعديل أو الحذف: deviceBonuses (لمنع إعادة منح 3GB بعد حذف الجهاز)، monthlyCycles (لمنع تكرار التجديد)، quotaAdditions، usageRecords، وauditLogs.',
      'بيانات localStorage للمعاينة المحلية معزولة تمامًا ولا تُرفع إلى Cloud Firestore تلقائيًا.',
    ],
  },
  {
    title: 'الخدمات المتصلة vs غير المتصلة',
    items: [
      'متصل فعليًا: Firebase Auth (Google)، Cloud Firestore (Enterprise Free Tier)، Security Rules المنشورة.',
      'غير متصل (خارج نطاق P3-FB): Cloud Functions، Cloud Scheduler، Cloud Run، Billing، GitHub، OpenWrt، nftables، tc/SQM، nDPI، WireGuard.',
    ],
  },
  {
    title: 'نتائج التحقق والقيود الصريحة',
    items: [
      'ESLint Security Rules على firestore.rules: 0 أخطاء / 0 تحذيرات.',
      'اختبارات الوحدات والبنية (node:test عبر tsx): 21/21 نجحت (7 قواعد أمان بنيوية + 5 محرك حصص + 4 تحقق Firebase + 5 فلاتر مركز التنفيذ).',
      'فحص الأنواع (tsc --noEmit) وبناء الإنتاج (vite build): نجحا بدون أخطاء.',
      'قيد بيئي صريح: أداة Java غير مثبتة داخل هذه الحاوية، لذلك لم يعمل JVM لتشغيل Firebase Emulator Suite محليًا هنا — الملفات جاهزة للتشغيل على أي جهاز به JDK 17+.',
    ],
  },
  {
    title: 'التكلفة والإعدادات اليدوية المطلوبة',
    items: [
      'التكلفة الحالية: 0$ (بدون تفعيل Billing أو خدمات مدفوعة؛ حدود Free Tier اليومية: 50k قراءة / 40k كتابة / 50k تحديث).',
      'إضافة أي نطاق نشر مستقبلي إلى Authorized Domains في Firebase Authentication.',
      'مراجعة firestore.rules وتشغيل اختبارات Emulator على جهاز محلي به Java قبل المشاركة العامة.',
      'انتظار موافقتك الصريحة قبل بدء المرحلة 4 (Cloud Functions / Scheduler) أو حسم قرارات الهاردوير للمرحلة 5.',
    ],
  },
];

export function PhaseReportSection({ summary, onExportReport }: PhaseReportSectionProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E2E8F0] pb-6">
        <div className="space-y-1.5">
          <p className="text-xs font-medium text-[#475569]">
            تقرير هندسي · المرحلة 3 (<bdi dir="ltr" className="inline-block">P3-FB</bdi>) · 2026-12-22
          </p>
          <h1 className="text-2xl font-bold text-[#0F172A]">تقرير المرحلة الثالثة (Firebase)</h1>
          <p className="text-sm text-[#475569] tabular-nums">
            {summary.completedTasks} مهام مكتملة بدليل · {summary.totalTools} أداة موثقة ·{' '}
            {summary.hardwareToolsCount} أداة تحتاج Hardware · 0$ تكلفة / بدون Billing
          </p>
        </div>

        <button
          type="button"
          onClick={onExportReport}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0F172A] rounded-md hover:bg-[#1E293B] transition-colors whitespace-nowrap shrink-0"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>تنزيل التقرير (Markdown)</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {REPORT_SECTIONS.map((section) => (
          <section
            key={section.title}
            className="bg-white border border-[#E2E8F0] rounded-lg p-6 space-y-3"
          >
            <h2 className="text-base font-semibold text-[#0F172A]">{section.title}</h2>
            <ul className="space-y-2 text-sm text-[#334155] leading-relaxed list-disc pr-5 marker:text-[#64748B]">
              {section.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
