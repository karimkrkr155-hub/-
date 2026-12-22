import { useMemo, useState } from 'react';
import { ChevronDown, RotateCcw, Search } from 'lucide-react';
import { AVAILABILITY_LABELS_AR } from '../data/engineeringData';
import type { ToolAvailability, ToolCategory, ToolIntegrationItem } from '../types/engineering';
import { filterTools } from '../utils/engineeringFilters';
import { AvailabilityText } from './StatusText';

interface ToolsMapSectionProps {
  tools: ToolIntegrationItem[];
}

const CATEGORIES: Array<ToolCategory | 'all'> = [
  'all',
  'التطوير وبناء التطبيق',
  'السحابة وقاعدة البيانات',
  'محرك الشبكة والتحكم الفعلي',
  'الاختبار والمراقبة',
  'الواجهة والتنبيهات',
];

const AVAILABILITY_OPTIONS: Array<ToolAvailability | 'all'> = [
  'all',
  'available_now',
  'cli_only',
  'needs_install_or_config',
  'needs_account_or_billing_review',
  'requires_hardware',
  'not_started',
];

export function ToolsMapSection({ tools }: ToolsMapSectionProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<ToolCategory | 'all'>('all');
  const [availability, setAvailability] = useState<ToolAvailability | 'all'>('all');

  const filteredTools = useMemo(
    () => filterTools(tools, { search, category, availability }),
    [tools, search, category, availability]
  );

  const hasFilters = search.trim() !== '' || category !== 'all' || availability !== 'all';

  const resetFilters = () => {
    setSearch('');
    setCategory('all');
    setAvailability('all');
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1.5">
        <h1 className="text-2xl font-bold text-[#0F172A]">خريطة الأدوات الـ 37</h1>
        <p className="text-sm text-[#475569]">
          توثيق فعلي لكل أداة، دورها، مكان ربطها بالنظام، الدليل على توفرها أو غيابها في البيئة
          الحالية، وهل تحتاج تثبيتًا أو حسابًا أو موافقة مالية أو Hardware. تم توحيد{' '}
          <strong>Firebase Cloud Messaging</strong> (#12 و#36) في تكامل واحد دون تكرار.
        </p>
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-lg p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <label htmlFor="tool-search" className="sr-only">
              بحث في الأدوات الـ 37
            </label>
            <Search
              className="w-4 h-4 text-[#64748B] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="tool-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث باسم الأداة أو الدور (مثل: OpenWrt, WireGuard, FCM)..."
              className="w-full pr-9 pl-3 py-2 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-md text-[#0F172A] placeholder:text-[#64748B] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:bg-white"
            />
          </div>

          <div className="md:col-span-3 relative">
            <label htmlFor="tool-category" className="sr-only">
              تصفية حسب التصنيف
            </label>
            <select
              id="tool-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as ToolCategory | 'all')}
              className="w-full appearance-none pl-9 pr-3 py-2 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-md text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:bg-white"
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'all' ? 'جميع التصنيفات' : cat}
                </option>
              ))}
            </select>
            <ChevronDown
              className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
          </div>

          <div className="md:col-span-2 relative">
            <label htmlFor="tool-availability" className="sr-only">
              تصفية حسب التوفر الفعلي
            </label>
            <select
              id="tool-availability"
              value={availability}
              onChange={(e) => setAvailability(e.target.value as ToolAvailability | 'all')}
              className="w-full appearance-none pl-9 pr-3 py-2 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-md text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] focus:bg-white"
            >
              {AVAILABILITY_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt === 'all' ? 'كل حالات التوفر' : AVAILABILITY_LABELS_AR[opt]}
                </option>
              ))}
            </select>
            <ChevronDown
              className="w-4 h-4 text-[#64748B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
          </div>

          <div className="md:col-span-2 flex items-center justify-end">
            <button
              type="button"
              onClick={resetFilters}
              disabled={!hasFilters}
              className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[#334155] border border-[#CBD5E1] rounded-md hover:bg-[#F8FAFC] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span>إعادة ضبط</span>
            </button>
          </div>
        </div>

        <p className="text-xs text-[#64748B] tabular-nums">
          عرض {filteredTools.length} من أصل {tools.length} أداة موثقة
        </p>
      </div>

      {filteredTools.length === 0 ? (
        <div className="bg-white border border-[#E2E8F0] rounded-lg p-10 text-center space-y-3">
          <p className="text-sm font-medium text-[#0F172A]">لا توجد أدوات تطابق البحث الحالي.</p>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF]"
          >
            عرض جميع الأدوات الـ 37
          </button>
        </div>
      ) : (
        <div className="bg-white border border-[#E2E8F0] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-right">
              <thead className="bg-[#F8FAFC] text-xs font-semibold text-[#475569] border-b border-[#E2E8F0]">
                <tr>
                  <th className="py-3 px-4 whitespace-nowrap">#</th>
                  <th className="py-3 px-4 whitespace-nowrap">الأداة</th>
                  <th className="py-3 px-4 whitespace-nowrap">التوفر الفعلي</th>
                  <th className="py-3 px-4">الدور ومكان الربط</th>
                  <th className="py-3 px-4">الدليل / المتطلبات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filteredTools.map((tool) => (
                  <tr
                    key={tool.id}
                    className="hover:bg-[#F8FAFC] transition-colors align-top"
                  >
                    <td className="py-3 px-4 font-mono text-xs text-[#64748B] tabular-nums whitespace-nowrap">
                      {tool.id.toString().padStart(2, '0')}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <p className="font-semibold text-[#0F172A]">{tool.name}</p>
                      <p className="text-[11px] text-[#64748B] mt-0.5">
                        {tool.category} · {tool.phaseTarget}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs whitespace-nowrap">
                      <AvailabilityText availability={tool.availability} />
                      {tool.costNote && (
                        <p className="text-[11px] text-[#B45309] mt-0.5">{tool.costNote}</p>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-[#334155] leading-relaxed min-w-[230px]">
                      <p>{tool.role}</p>
                      <p className="text-[11px] text-[#64748B] mt-1">
                        مكان الربط: {tool.integrationPoint}
                      </p>
                    </td>
                    <td className="py-3 px-4 text-xs text-[#475569] leading-relaxed min-w-[230px]">
                      <p>{tool.evidence}</p>
                      <p className="text-[11px] text-[#64748B] mt-1">
                        المطلوب: {tool.requirements}
                      </p>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
