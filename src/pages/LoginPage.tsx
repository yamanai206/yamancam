import React, { useState } from 'react';
import { Lock, Mail, AlertCircle, Loader2, Globe } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { YamanCamLogo } from '../components/YamanCamLogo';
import { useLanguage } from '../i18n/LanguageContext';

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const { tr, dir, lang, setLang } = useLanguage();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsSubmitting(true);
    try {
      const result = await login(email, password);
      if (!result.ok) {
        // ترجمة رسائل الخطأ الشائعة من Supabase
        if (result.error?.includes('Invalid login credentials')) {
          setError(tr('البريد الإلكتروني أو كلمة المرور غير صحيحة.', 'Invalid email or password.'));
        } else {
          setError(result.error || tr('فشل تسجيل الدخول.', 'Login failed.'));
        }
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div dir={dir} className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100 flex items-center justify-center p-4 relative">
      
      {/* زر تبديل اللغة */}
      <div className="absolute top-6 right-6 rtl:left-6 rtl:right-auto">
        <button
          type="button"
          onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-200 rounded-md shadow-sm hover:bg-slate-50 transition-colors"
        >
          <Globe className="w-4 h-4 text-slate-500" />
          <span>{lang === 'ar' ? 'English' : 'عربي'}</span>
        </button>
      </div>

      <div className="w-full max-w-md">
        <form
          onSubmit={onSubmit}
          className="bg-white border border-slate-200 rounded-2xl shadow-xl p-8 space-y-6"
        >
          <div className="flex flex-col items-center gap-3">
            <YamanCamLogo heightClass="h-14" />
            <div className="text-center">
              <h1 className="text-xl font-extrabold text-slate-900">
                {tr('تسجيل الدخول', 'Sign In')}
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                {tr('نظام إدارة التقارير الفنية — أم القيوين', 'UAQ Technical Reporting Suite')}
              </p>
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <label className="block">
            <span className="text-xs font-bold text-slate-700">{tr('البريد الإلكتروني', 'Email Address')}</span>
            <div className="relative mt-1">
              <Mail className={`w-4 h-4 text-slate-400 absolute ${dir === 'rtl' ? 'right-3' : 'left-3'} top-1/2 -translate-y-1/2 pointer-events-none`} />
              <input
                type="email" required autoComplete="email" value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`w-full ${dir === 'rtl' ? 'pr-9 pl-3' : 'pl-9 pr-3'} py-2.5 text-sm rounded-lg border border-slate-200 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100`}
                dir="ltr" placeholder="name@example.com"
              />
            </div>
          </label>

          <label className="block">
            <span className="text-xs font-bold text-slate-700">{tr('كلمة المرور', 'Password')}</span>
            <div className="relative mt-1">
              <Lock className={`w-4 h-4 text-slate-400 absolute ${dir === 'rtl' ? 'right-3' : 'left-3'} top-1/2 -translate-y-1/2 pointer-events-none`} />
              <input
                type="password" required autoComplete="current-password" value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`w-full ${dir === 'rtl' ? 'pr-9 pl-3' : 'pl-9 pr-3'} py-2.5 text-sm rounded-lg border border-slate-200 focus:outline-none focus:border-blue-600 focus:ring-2 focus:ring-blue-100`}
                dir="ltr" placeholder="••••••••"
              />
            </div>
          </label>

          <button
            type="submit" disabled={isSubmitting}
            className="w-full inline-flex items-center justify-center gap-2 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-bold text-sm py-2.5 rounded-lg transition-colors cursor-pointer"
          >
            {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {isSubmitting ? tr('جارٍ التحقق...', 'Verifying...') : tr('دخول', 'Sign In')}
          </button>

          <div className="pt-2 text-center text-[10px] text-slate-400">
            {tr('للدخول، يرجى استخدام الحساب الذي تم إنشاؤه في لوحة تحكم Supabase.', 'Use the account created in your Supabase dashboard to sign in.')}
          </div>
        </form>
      </div>
    </div>
  );
};