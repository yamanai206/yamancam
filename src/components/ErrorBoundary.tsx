import React from 'react';

interface Props { children: React.ReactNode; fallback?: React.ReactNode; }
interface State { hasError: boolean; error?: Error; }

export class ErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false };
  static getDerivedStateFromError(error: Error): State { return { hasError: true, error }; }
  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('[ErrorBoundary]', error, info.componentStack);
  }
  render() {
    if (this.state.hasError) {
      return this.props.fallback ?? (
        <div dir="rtl" className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
          <div className="max-w-md text-center bg-white border border-slate-200 rounded-xl p-8 shadow-sm">
            <h1 className="text-lg font-bold text-slate-900 mb-2">حدث خطأ غير متوقع</h1>
            <p className="text-sm text-slate-600 mb-4">Unexpected error. Please reload the page.</p>
            <pre className="text-[10px] text-left bg-slate-50 border border-slate-200 rounded p-2 overflow-auto max-h-32 text-red-700">
              {this.state.error?.message}
            </pre>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 bg-blue-700 hover:bg-blue-800 text-white text-sm font-bold px-4 py-2 rounded-md cursor-pointer"
            >
              إعادة التحميل / Reload
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}