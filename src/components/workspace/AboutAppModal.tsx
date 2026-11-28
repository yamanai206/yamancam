import React, { useEffect } from 'react';
import { Mail, Phone, ShieldCheck, User, X } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import { YamanCamLogo } from '../YamanCamLogo';

export const DEVELOPER_INFO = {
  nameAr: 'بهاء ناصر',
  nameEn: 'Bahaa Nasser',
  email: 'bahaa.it2020@gmail.com',
  phone: '0586692733',
};

export const AboutDeveloperCard: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { tr } = useLanguage();
  const currentYear = new Date().getFullYear();

  return (
    <div className={`bg-white border border-slate-200 rounded-lg ${compact ? 'p-5' : 'p-6'} space-y-5`}>
      <div className="flex flex-col sm:flex-row items-center gap-5">
        <div className="bg-slate-50 border border-slate-100 rounded-lg px-5 py-3 flex items-center justify-center shrink-0">
          <YamanCamLogo heightClass={compact ? 'h-16' : 'h-20'} />
        </div>

        <div className="space-y-1.5 text-center sm:text-start">
          <h3 className="text-base font-extrabold text-slate-950">
            {tr('حول برنامج YamanCam', 'About YamanCam')}
          </h3>
          <p className="text-xs text-slate-600 leading-relaxed max-w-xl">
            {tr(
              'نظام متخصص لتجهيز وإعداد الملفات التقنية، تقارير التفتيش والصيانة، القوائم الفنية، والمخططات الهندسية لمشاريع كاميرات المراقبة في إمارة أم القيوين وفق المعايير المعتمدة.',
              'Dedicated engineering suite for preparing CCTV technical documentation, inspection & service reports, hardware inventories, and CAD floor plans for Umm Al Quwain surveillance projects.'
            )}
          </p>
        </div>
      </div>

      {/* Ownership & Contact Grid */}
      <div className="pt-4 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="flex items-center gap-2.5 p-3 rounded-md bg-slate-50/80 border border-slate-100">
          <div className="w-8 h-8 rounded-md bg-white border border-slate-200 flex items-center justify-center text-slate-700 shrink-0">
            <User className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] text-slate-500">
              {tr('مالك الحقوق والمطور', 'Owner & Developer')}
            </div>
            <div className="font-bold text-slate-900 truncate">
              {tr(DEVELOPER_INFO.nameAr, DEVELOPER_INFO.nameEn)}
            </div>
          </div>
        </div>

        <a
          href={`mailto:${DEVELOPER_INFO.email}`}
          className="flex items-center gap-2.5 p-3 rounded-md bg-slate-50/80 border border-slate-100 hover:border-blue-300 hover:bg-blue-50/40 transition-colors"
        >
          <div className="w-8 h-8 rounded-md bg-white border border-slate-200 flex items-center justify-center text-blue-700 shrink-0">
            <Mail className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] text-slate-500">
              {tr('البريد الإلكتروني', 'Email Address')}
            </div>
            <div dir="ltr" className="font-mono font-semibold text-slate-900 truncate">
              {DEVELOPER_INFO.email}
            </div>
          </div>
        </a>

        <a
          href={`tel:${DEVELOPER_INFO.phone}`}
          className="flex items-center gap-2.5 p-3 rounded-md bg-slate-50/80 border border-slate-100 hover:border-blue-300 hover:bg-blue-50/40 transition-colors"
        >
          <div className="w-8 h-8 rounded-md bg-white border border-slate-200 flex items-center justify-center text-emerald-700 shrink-0">
            <Phone className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] text-slate-500">
              {tr('رقم الهاتف', 'Phone Number')}
            </div>
            <div dir="ltr" className="font-mono font-semibold text-slate-900 tabular-nums truncate">
              {DEVELOPER_INFO.phone}
            </div>
          </div>
        </a>
      </div>

      {/* Copyright Notice */}
      <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
        <div className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
          <ShieldCheck className="w-4 h-4 text-blue-700 shrink-0" />
          <span>
            {tr(
              `جميع الحقوق محفوظة © ${currentYear} لـ ${DEVELOPER_INFO.nameAr}.`,
              `All Rights Reserved © ${currentYear} — ${DEVELOPER_INFO.nameEn}.`
            )}
          </span>
        </div>
        <span className="text-[11px] text-slate-400">
          {tr('أم القيوين، الإمارات العربية المتحدة', 'Umm Al Quwain, United Arab Emirates')}
        </span>
      </div>
    </div>
  );
};

interface ModalProps {
  open: boolean;
  onClose: () => void;
}

export const AboutAppModal: React.FC<ModalProps> = ({ open, onClose }) => {
  const { dir, tr } = useLanguage();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      dir={dir}
      onClick={onClose}
      className="no-print fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[1px] flex items-center justify-center p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={tr('حول البرنامج', 'About YamanCam')}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl bg-white rounded-xl border border-slate-200 shadow-2xl overflow-hidden"
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
          <span className="text-sm font-bold text-slate-900">
            {tr('حول البرنامج وحقوق الملكية', 'About YamanCam & Copyright')}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label={tr('إغلاق', 'Close')}
            className="p-1.5 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 bg-slate-50/40">
          <AboutDeveloperCard />
        </div>

        <div className="px-5 py-3 border-t border-slate-200 bg-white flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors cursor-pointer"
          >
            {tr('إغلاق', 'Close')}
          </button>
        </div>
      </div>
    </div>
  );
};
