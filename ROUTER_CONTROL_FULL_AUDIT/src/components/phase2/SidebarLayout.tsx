import { useState, type ReactNode } from 'react';
import {
  BarChart3,
  Cpu,
  Download,
  Gauge,
  LayoutDashboard,
  Menu,
  Network,
  Settings,
  Users,
  Wrench,
  X,
} from 'lucide-react';

export type AppPageId =
  | 'dashboard'
  | 'persons'
  | 'devices'
  | 'lines'
  | 'quotas'
  | 'reports'
  | 'settings'
  | 'engineering';

interface NavEntry {
  id: AppPageId;
  label: string;
  icon: typeof LayoutDashboard;
  group: 'control' | 'engineering';
}

const NAV_ENTRIES: NavEntry[] = [
  { id: 'dashboard', label: 'لوحة التحكم', icon: LayoutDashboard, group: 'control' },
  { id: 'persons', label: 'الأشخاص', icon: Users, group: 'control' },
  { id: 'devices', label: 'الأجهزة', icon: Cpu, group: 'control' },
  { id: 'lines', label: 'الخطوط والراوترات', icon: Network, group: 'control' },
  { id: 'quotas', label: 'الحصص والإضافات', icon: Gauge, group: 'control' },
  { id: 'reports', label: 'التقارير والتحليلات', icon: BarChart3, group: 'control' },
  { id: 'settings', label: 'الإعدادات', icon: Settings, group: 'control' },
  { id: 'engineering', label: 'Engineering Execution Center', icon: Wrench, group: 'engineering' },
];

const PAGE_TITLES: Record<AppPageId, string> = {
  dashboard: 'لوحة التحكم',
  persons: 'إدارة الأشخاص',
  devices: 'إدارة الأجهزة',
  lines: 'الخطوط والراوترات',
  quotas: 'الحصص والإضافات والتجديد الشهري',
  reports: 'التقارير والتحليلات',
  settings: 'إعدادات النظام والسياسات',
  engineering: 'Engineering Execution Center',
};

interface SidebarLayoutProps {
  activePage: AppPageId;
  onSelectPage: (page: AppPageId) => void;
  currentCycleId: string;
  onExportReport: () => void;
  children: ReactNode;
}

export function SidebarLayout({
  activePage,
  onSelectPage,
  currentCycleId,
  onExportReport,
  children,
}: SidebarLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNav = (page: AppPageId) => {
    onSelectPage(page);
    setMobileMenuOpen(false);
  };

  const controlItems = NAV_ENTRIES.filter((item) => item.group === 'control');
  const engineeringItems = NAV_ENTRIES.filter((item) => item.group === 'engineering');

  const renderNavList = () => (
    <div className="flex flex-col h-full">
      <div className="h-14 px-5 flex items-center justify-between border-b border-[#E2E8F0] shrink-0">
        <button
          type="button"
          onClick={() => handleNav('dashboard')}
          className="text-lg font-bold tracking-tight text-[#0F172A] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] rounded"
        >
          Router Control
        </button>
        <button
          type="button"
          onClick={() => setMobileMenuOpen(false)}
          aria-label="إغلاق القائمة"
          className="lg:hidden p-2 rounded-md text-[#475569] hover:bg-[#F1F5F9]"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav aria-label="التنقل الرئيسي" className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <div className="space-y-1">
          <p className="px-3 text-[11px] font-medium text-[#64748B] mb-2">
            إدارة النظام (المرحلة 3 — Firebase)
          </p>
          {controlItems.map((entry) => {
            const Icon = entry.icon;
            const active = activePage === entry.id;
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => handleNav(entry.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full min-h-[42px] px-3 py-2 flex items-center gap-3 text-sm font-medium rounded-md transition-colors text-right ${
                  active
                    ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                    : 'text-[#334155] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{entry.label}</span>
              </button>
            );
          })}
        </div>

        <div className="space-y-1 pt-4 border-t border-[#E2E8F0]">
          <p className="px-3 text-[11px] font-medium text-[#64748B] mb-2">
            التوثيق والتنفيذ الهندسي
          </p>
          {engineeringItems.map((entry) => {
            const Icon = entry.icon;
            const active = activePage === entry.id;
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => handleNav(entry.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full min-h-[42px] px-3 py-2 flex items-center gap-3 text-sm font-medium rounded-md transition-colors text-right ${
                  active
                    ? 'bg-[#0F172A] text-white'
                    : 'text-[#334155] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate text-xs" dir="ltr">
                  {entry.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      <div className="p-4 border-t border-[#E2E8F0] space-y-1.5 text-[11px] text-[#64748B]">
        <p className="font-medium text-[#334155]">
          الدورة النشطة:{' '}
          <span className="font-mono inline-block" dir="ltr">
            {currentCycleId}
          </span>
        </p>
        <p>Firebase مهيّأ (بدون Billing) · لا يوجد Gateway فعلي.</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#0F172A]">
      <aside className="hidden lg:block w-64 shrink-0 bg-white border-l border-[#E2E8F0] sticky top-0 h-screen">
        {renderNavList()}
      </aside>

      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="قائمة التنقل"
        >
          <div className="w-72 max-w-[85vw] bg-white h-full border-l border-[#E2E8F0] shadow-xl">
            {renderNavList()}
          </div>
          <button
            type="button"
            aria-label="إغلاق خلفية القائمة"
            className="flex-1 bg-[#0F172A]/40"
            onClick={() => setMobileMenuOpen(false)}
          />
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-sm border-b border-[#E2E8F0] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="فتح القائمة"
              className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-md text-[#0F172A] hover:bg-[#F1F5F9] shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0 flex items-center gap-2">
              <span className="text-sm font-semibold text-[#0F172A] truncate">
                {PAGE_TITLES[activePage]}
              </span>
              <span className="hidden md:inline text-[#CBD5E1]" aria-hidden="true">
                ·
              </span>
              <span className="hidden md:inline text-xs text-[#64748B] whitespace-nowrap">
                المرحلة 3 (Firebase مهيّأ بدون Billing · لا يوجد Gateway فعلي)
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onExportReport}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F172A] rounded-md hover:bg-[#1E293B] transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">تصدير التقرير</span>
            <span className="sm:hidden">التقرير</span>
          </button>
        </header>

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
          {children}
        </main>

        <footer className="border-t border-[#E2E8F0] bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-[#64748B]">
            <p>
              <bdi dir="ltr" className="inline-block">Router Control</bdi> · المرحلة 3 (Auth + Firestore + Security Rules)
            </p>
            <p>المعاينة المحلية معزولة عن السحابة — لم يُفعّل Billing أو التحكم الفعلي في الإنترنت.</p>
          </div>
        </footer>
      </div>
    </div>
  );
}
