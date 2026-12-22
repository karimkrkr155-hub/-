import { useState } from 'react';
import { Download, RotateCcw } from 'lucide-react';
import type { ExhaustionBehavior, RouterControlSandboxState } from '../../types/domain';

interface SettingsPageProps {
  state: RouterControlSandboxState;
  onUpdateSettings: (patch: Partial<RouterControlSandboxState['settings']>) => void;
  onResetSandbox: () => void;
  onExportSandboxJson: () => void;
}

export function SettingsPage({
  state,
  onUpdateSettings,
  onResetSandbox,
  onExportSandboxJson,
}: SettingsPageProps) {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold text-[#0F172A]">إعدادات النظام والسياسات</h1>
        <p className="text-sm text-[#475569]">
          إعدادات محفوظة محليًا في المتصفح تمهيدًا لنقلها إلى{' '}
          <bdi dir="ltr" className="font-mono text-xs inline-block">systemSettings</bdi> في
          Firestore بالمرحلة 3. لا توجد مفاتيح API أو أسرار Firebase داخل التطبيق.
        </p>
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-lg p-6 space-y-5">
        <h2 className="text-base font-semibold text-[#0F172A]">سياسات الحصص والاستهلاك</h2>

        <div className="space-y-2">
          <label htmlFor="exhaustion-policy" className="block text-sm font-medium text-[#0F172A]">
            التصرف عند نفاد الحصة الشهرية
          </label>
          <select
            id="exhaustion-policy"
            value={state.settings.exhaustionBehavior}
            onChange={(e) =>
              onUpdateSettings({ exhaustionBehavior: e.target.value as ExhaustionBehavior })
            }
            className="w-full max-w-md px-3 py-2 text-sm bg-[#F8FAFC] border border-[#CBD5E1] rounded-md"
          >
            <option value="block_internet">إيقاف الإنترنت وفق سياسة النظام (عبر Gateway بالمرحلة 5)</option>
            <option value="throttle_minimal">تخفيض السرعة إلى الحد الأدنى (tc/SQM بالمرحلة 5)</option>
            <option value="alert_only">تنبيه فقط دون قطع الاتصال</option>
          </select>
        </div>

        <div className="space-y-3 pt-2 border-t border-[#F1F5F9]">
          <label className="flex items-start gap-3 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={state.settings.countUploadAndDownload}
              onChange={(e) => onUpdateSettings({ countUploadAndDownload: e.target.checked })}
              className="mt-1"
            />
            <span>
              <span className="font-medium text-[#0F172A] block">
                احتساب الرفع + التنزيل معًا ضمن الحصة
              </span>
              <span className="text-xs text-[#64748B]">
                وفق سياسة أغلب مزودي الخدمة — يُراجع قبل تفعيل Gateway الفعلي.
              </span>
            </span>
          </label>

          <label className="flex items-start gap-3 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={state.settings.countUsageDuringBypass}
              onChange={(e) => onUpdateSettings({ countUsageDuringBypass: e.target.checked })}
              className="mt-1"
            />
            <span>
              <span className="font-medium text-[#0F172A] block">
                احتساب الاستهلاك أثناء Bypass Mode
              </span>
              <span className="text-xs text-[#64748B]">
                قرار معماري يُحسم قبل المرحلة 5 (افتراضيًا غير مفعّل عند التجاوز الطارئ).
              </span>
            </span>
          </label>
        </div>

        <div className="space-y-2 pt-2 border-t border-[#F1F5F9]">
          <label htmlFor="alert-threshold" className="block text-sm font-medium text-[#0F172A]">
            نسبة تنبيه اقتراب انتهاء الحصة ({state.settings.lowQuotaAlertPercent}%)
          </label>
          <input
            id="alert-threshold"
            type="range"
            min="50"
            max="95"
            step="5"
            value={state.settings.lowQuotaAlertPercent}
            onChange={(e) => onUpdateSettings({ lowQuotaAlertPercent: Number(e.target.value) })}
            className="w-full max-w-md"
          />
        </div>
      </div>

      <div className="bg-white border border-[#E2E8F0] rounded-lg p-6 space-y-4">
        <h2 className="text-base font-semibold text-[#0F172A]">بيانات المعاينة المحلية (جاهزة للترحيل)</h2>
        <p className="text-xs text-[#475569] leading-relaxed">
          يمكنك تصدير بنية البيانات الحالية كملف JSON للمراجعة قبل ربط Firestore في المرحلة 3، أو
          إعادة ضبط بيانات المعاينة المحلية إلى حالتها الافتراضية.
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onExportSandboxJson}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#0F172A] rounded-md hover:bg-[#1E293B]"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>تصدير Snapshot (JSON)</span>
          </button>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#B91C1C] border border-[#FECACA] rounded-md hover:bg-[#FEF2F2]"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              <span>إعادة ضبط بيانات المعاينة</span>
            </button>
          ) : (
            <div className="inline-flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetSandbox();
                  setConfirmReset(false);
                }}
                className="px-4 py-2 text-sm font-semibold text-white bg-[#B91C1C] rounded-md hover:bg-[#991B1B]"
              >
                تأكيد إعادة الضبط
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-3 py-2 text-sm text-[#475569] hover:underline"
              >
                إلغاء
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
