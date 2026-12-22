import { Cloud, CloudOff, Database, LogIn, LogOut, RefreshCw, Shield, UserCheck } from 'lucide-react';
import { useFirebase } from '../../services/firebase/auth';

interface CloudControlBannerProps {
  syncBusy: boolean;
  syncError: string | null;
  lastSyncedIso: string | null;
  onSyncNow: () => void;
  onClearSyncError: () => void;
}

const ENV_LABELS_AR: Record<string, string> = {
  development: 'Development',
  emulator: 'Firebase Emulator',
  production: 'Production Config',
};

export function CloudControlBanner({
  syncBusy,
  syncError,
  lastSyncedIso,
  onSyncNow,
  onClearSyncError,
}: CloudControlBannerProps) {
  const {
    authReady,
    user,
    role,
    isAdmin,
    dataMode,
    setDataMode,
    appEnv,
    connection,
    authBusy,
    authError,
    clearAuthError,
    signInWithGoogle,
    signOutUser,
    recheckConnection,
    firebaseProjectId,
  } = useFirebase();

  const isCloudMode = dataMode === 'firebase';

  const connectionLabel =
    connection.status === 'online'
      ? 'متصل بـ Firestore'
      : connection.status === 'offline'
        ? 'Firestore غير متصل'
        : connection.status === 'permission_denied'
          ? 'رفض صلاحيات'
          : 'فحص الاتصال متعذر';

  const connectionTone =
    connection.status === 'online'
      ? 'text-[#047857]'
      : connection.status === 'offline' || connection.status === 'permission_denied'
        ? 'text-[#B91C1C]'
        : 'text-[#B45309]';

  return (
    <section
      aria-label="حالة الربط السحابي وFirebase"
      className="mb-6 bg-white border border-[#E2E8F0] rounded-lg p-4 space-y-3"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F172A]">
              {isCloudMode ? (
                <Cloud className="w-4 h-4 text-[#1D4ED8] shrink-0" aria-hidden="true" />
              ) : (
                <Database className="w-4 h-4 text-[#475569] shrink-0" aria-hidden="true" />
              )}
              {isCloudMode
                ? 'المصدر النشط: Cloud Firestore (سحابي)'
                : 'المصدر النشط: معاينة محلية معزولة (Local Sandbox)'}
            </span>
            <span className="text-[#CBD5E1]" aria-hidden="true">
              ·
            </span>
            <span className={`font-medium ${connectionTone}`}>{connectionLabel}</span>
            <span className="text-[#CBD5E1]" aria-hidden="true">
              ·
            </span>
            <span className="text-[#475569] font-mono text-[11px]" dir="ltr">
              {ENV_LABELS_AR[appEnv]} · {firebaseProjectId}
            </span>
          </div>

          <p className="text-xs text-[#64748B] leading-relaxed">
            {isCloudMode ? (
              <>
                البيانات تُقرأ وتُكتب ذريًا داخل{' '}
                <bdi dir="ltr" className="inline-block font-mono">
                  Cloud Firestore
                </bdi>{' '}
                ضمن الخطة المجانية فقط (بدون Billing). لا يوجد تحكم فعلي في الإنترنت قبل المرحلة 5.
                {lastSyncedIso && (
                  <>
                    {' '}
                    · آخر مزامنة:{' '}
                    <span className="font-mono inline-block" dir="ltr">
                      {lastSyncedIso.slice(11, 19)} UTC
                    </span>
                  </>
                )}
              </>
            ) : (
              <>
                وضع التطوير المعزول محفوظ داخل المتصفح فقط ولا يُرفع تلقائيًا إلى{' '}
                <bdi dir="ltr" className="inline-block font-mono">
                  Firestore
                </bdi>
                . سجّل الدخول بحساب Google للتبديل إلى السحابة الحقيقية.
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {authReady && user ? (
            <>
              <div className="inline-flex items-center gap-1.5 text-xs text-[#334155] border border-[#E2E8F0] rounded-md px-2.5 py-1.5 bg-[#F8FAFC]">
                {isAdmin ? (
                  <Shield className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" aria-hidden="true" />
                ) : (
                  <UserCheck className="w-3.5 h-3.5 text-[#475569] shrink-0" aria-hidden="true" />
                )}
                <span className="font-mono text-[11px] max-w-[160px] truncate" dir="ltr">
                  {user.email}
                </span>
                <span className="text-[#CBD5E1]" aria-hidden="true">
                  |
                </span>
                <span className="font-semibold text-[#0F172A]">
                  {role === 'admin' ? 'مسؤول' : 'مستخدم'}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setDataMode(isCloudMode ? 'local_preview' : 'firebase')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#CBD5E1] text-[#0F172A] bg-white rounded-md hover:bg-[#F8FAFC] transition-colors"
              >
                {isCloudMode ? (
                  <>
                    <CloudOff className="w-3.5 h-3.5" aria-hidden="true" />
                    معاينة محلية
                  </>
                ) : (
                  <>
                    <Cloud className="w-3.5 h-3.5 text-[#1D4ED8]" aria-hidden="true" />
                    عرض Firestore
                  </>
                )}
              </button>

              {isCloudMode && (
                <button
                  type="button"
                  disabled={syncBusy}
                  onClick={onSyncNow}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#CBD5E1] text-[#0F172A] bg-white rounded-md hover:bg-[#F8FAFC] disabled:opacity-50"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${syncBusy ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  {syncBusy ? 'جاري المزامنة…' : 'مزامنة'}
                </button>
              )}

              <button
                type="button"
                disabled={authBusy}
                onClick={() => void signOutUser()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#334155] border border-[#E2E8F0] rounded-md hover:bg-[#F1F5F9] disabled:opacity-50"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                خروج
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => void recheckConnection()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[#CBD5E1] text-[#334155] bg-white rounded-md hover:bg-[#F8FAFC]"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                فحص الاتصال
              </button>
              <button
                type="button"
                disabled={authBusy || !authReady}
                onClick={() => void signInWithGoogle()}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#1D4ED8] rounded-md hover:bg-[#1E40AF] disabled:opacity-50 transition-colors"
              >
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                {authBusy ? 'جاري الدخول…' : 'تسجيل الدخول بـ Google'}
              </button>
            </>
          )}
        </div>
      </div>

      {authError && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-md px-3 py-2"
        >
          <span>{authError}</span>
          <button
            type="button"
            onClick={clearAuthError}
            className="text-[11px] font-semibold underline shrink-0"
          >
            إخفاء
          </button>
        </div>
      )}

      {syncError && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 text-xs text-[#991B1B] bg-[#FEF2F2] border border-[#FECACA] rounded-md px-3 py-2"
        >
          <span>{syncError}</span>
          <button
            type="button"
            onClick={onClearSyncError}
            className="text-[11px] font-semibold underline shrink-0"
          >
            إخفاء
          </button>
        </div>
      )}

      {isCloudMode && user && !isAdmin && (
        <div className="text-xs text-[#92400E] bg-[#FFFBEB] border border-[#FDE68A] rounded-md px-3 py-2">
          حسابك مسجّل بدور <strong>مستخدم عادي (Member)</strong>: ترى فقط البيانات المرتبطة بـ{' '}
          <bdi dir="ltr" className="inline-block font-mono">
            ownerUid
          </bdi>{' '}
          الخاص بك، ولا تملك صلاحية تعديل الحصص أو الخطوط أو تنفيذ التجديد الشهري.
        </div>
      )}
    </section>
  );
}
