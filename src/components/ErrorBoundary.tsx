import React from 'react';
import { ShieldAlert, RotateCcw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'حدث خطأ غير متوقع في التطبيق.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('Transport Dz ErrorBoundary:', error);
  }

  render() {
    if (this.state.hasError) {
      let friendlyText = 'حدث خطأ تقني مؤقت أثناء الاتصال بقاعدة البيانات.';
      if (this.state.message.includes('Missing or insufficient permissions')) {
        friendlyText =
          'تم حجب العملية لحماية البيانات (صلاحيات غير كافية). يرجى تسجيل الدخول بحسابك والمحاولة مجدداً.';
      } else if (this.state.message.includes('Quota exceeded')) {
        friendlyText = 'تم الوصول إلى الحد اليومي المجاني لقاعدة البيانات، يرجى المحاولة لاحقاً.';
      }

      return (
        <div
          dir="rtl"
          className="min-h-screen bg-[#F7F8FA] flex items-center justify-center p-6"
        >
          <div className="max-w-md w-full bg-white border border-slate-200 rounded-xl p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-700 flex items-center justify-center mx-auto">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              تنبيه أمني / تقني
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">{friendlyText}</p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                window.location.reload();
              }}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0B6E4F] text-white text-sm font-semibold hover:bg-[#09583F] transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              إعادة تحميل المنصة
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
