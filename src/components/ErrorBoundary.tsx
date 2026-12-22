import { Component, type ErrorInfo, type ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

function extractSafeErrorMessage(error: Error): string {
  try {
    const parsed = JSON.parse(error.message) as {
      error?: string;
      operationType?: string;
      path?: string | null;
    };
    if (parsed && parsed.operationType) {
      return `فشلت عملية قاعدة البيانات (${parsed.operationType}) على المسار ${parsed.path || 'غير محدد'}: ${parsed.error || 'خطأ غير معروف'}`;
    }
  } catch {
    // Plain error message
  }
  return error.message || 'حدث خطأ غير متوقع في واجهة التطبيق.';
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, errorMessage: extractSafeErrorMessage(error) };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Application ErrorBoundary:', error.message, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          dir="rtl"
          className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6 text-[#0F172A]"
        >
          <div className="max-w-lg w-full bg-white border border-[#E2E8F0] rounded-lg p-6 space-y-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-[#B91C1C] shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <h1 className="text-base font-bold text-[#0F172A]">
                  تعذر استكمال العملية داخل الواجهة
                </h1>
                <p className="text-xs text-[#475569] leading-relaxed">
                  {this.state.errorMessage}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#0F172A] rounded-md hover:bg-[#1E293B]"
            >
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              إعادة تحميل الصفحة
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
