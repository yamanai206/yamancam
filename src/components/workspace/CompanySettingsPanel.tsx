import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Cloud,
  CloudOff,
  FolderArchive,
  FolderUp,
  Globe,
  Loader2,
  RefreshCw,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import { CompanySettings } from '../../types/project';
import { DEFAULT_COMPANY_SETTINGS } from '../../data/defaultProject';
import { CloudSyncSettings } from '../../utils/cloudArchive';
import { CompanyLogoSvg, CompanyStampSvg, SignatureSvg } from '../documents/DocumentAssets';
import { AboutDeveloperCard } from './AboutAppModal';
import { useLanguage } from '../../i18n/LanguageContext';

interface Props {
  company: CompanySettings;
  onChange: (next: CompanySettings) => void;
  projectsCount: number;
  cloudSync: CloudSyncSettings;
  onChangeCloudSync: (next: CloudSyncSettings) => void;
  onSyncNow: () => Promise<void>;
  onExportZip: () => Promise<void>;
  onRestoreZip: (file: File) => Promise<void>;
}

const inputCls =
  'w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-600';
const labelCls = 'block text-xs font-semibold text-slate-700 mb-1';

export const CompanySettingsPanel: React.FC<Props> = ({
  company,
  onChange,
  projectsCount,
  cloudSync,
  onChangeCloudSync,
  onSyncNow,
  onExportZip,
  onRestoreZip,
}) => {
  const { lang, isEn, setLang, tr } = useLanguage();
  const [isSyncing, setIsSyncing] = useState(false);
  const [isZipping, setIsZipping] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const zipInputRef = useRef<HTMLInputElement>(null);

  const formatTimestamp = (iso: string | null) => {
    if (!iso) return tr('لم تتم المزامنة بعد', 'Not synced yet');
    try {
      return new Intl.DateTimeFormat(isEn ? 'en-GB' : 'ar-AE', {
        dateStyle: 'short',
        timeStyle: 'short',
      }).format(new Date(iso));
    } catch {
      return iso.slice(0, 16).replace('T', ' ');
    }
  };

  const handleToggleCloudAutoSave = async () => {
    const nextEnabled = !cloudSync.enabled;
    onChangeCloudSync({ ...cloudSync, enabled: nextEnabled });
    if (nextEnabled) {
      setIsSyncing(true);
      try {
        await onSyncNow();
      } finally {
        setIsSyncing(false);
      }
    }
  };

  const handleSyncNowClick = async () => {
    setIsSyncing(true);
    try {
      await onSyncNow();
    } finally {
      setIsSyncing(false);
    }
  };

  const handleExportZipClick = async () => {
    setIsZipping(true);
    try {
      await onExportZip();
    } finally {
      setIsZipping(false);
    }
  };

  const handleRestoreZipChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsRestoring(true);
    try {
      await onRestoreZip(file);
    } finally {
      setIsRestoring(false);
      e.target.value = '';
    }
  };

  const setField = <K extends keyof CompanySettings>(key: K, value: CompanySettings[K]) => {
    onChange({ ...company, [key]: value });
  };

  const handleImageUpload = (
    e: React.ChangeEvent<HTMLInputElement>,
    field: 'logoDataUrl' | 'stampDataUrl' | 'signatureDataUrl'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setField(field, String(reader.result));
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            {tr(
              'إعدادات النظام، اللغة، والشركة المنفذة',
              'System, Language & Integrator Settings'
            )}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {tr(
              'تُحفظ هذه الإعدادات تلقائياً وتُطبق على جميع مشاريعك وتقاريرك في YamanCam.',
              'Settings are saved automatically and applied across all your YamanCam projects and reports.'
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={() => onChange(DEFAULT_COMPANY_SETTINGS)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          {tr('استعادة الإعدادات الافتراضية', 'Restore Defaults')}
        </button>
      </div>

      {/* System Language Preference */}
      <div className="p-4 bg-white border border-slate-200 rounded-lg flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-md bg-slate-100 flex items-center justify-center text-slate-700 shrink-0">
            <Globe className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs font-bold text-slate-900">
              {tr('لغة واجهة النظام (System Language)', 'System Interface Language')}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {tr(
                'اختر بين العربية (RTL) والإنجليزية (LTR) — مع بقاء نماذج الدفاع المدني الرسمية بتنسيقها المعتمد.',
                'Switch between Arabic (RTL) and English (LTR) while keeping official UAQ submission layouts intact.'
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md text-xs">
          <button
            type="button"
            onClick={() => setLang('ar')}
            className={`px-3.5 py-1.5 rounded font-bold transition-colors cursor-pointer ${
              lang === 'ar'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            العربية (RTL)
          </button>
          <button
            type="button"
            onClick={() => setLang('en')}
            className={`px-3.5 py-1.5 rounded font-bold transition-colors cursor-pointer ${
              lang === 'en'
                ? 'bg-white text-blue-800 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            English (LTR)
          </button>
        </div>
      </div>

      {/* Cloud Auto-Save (Mock Implementation) & One-Click Local ZIP Sync */}
      <div className="p-5 bg-white border border-slate-200 rounded-lg space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3 max-w-2xl">
            <div
              className={`w-9 h-9 rounded-md flex items-center justify-center shrink-0 mt-0.5 ${
                cloudSync.enabled
                  ? 'bg-blue-50 text-blue-700'
                  : 'bg-slate-100 text-slate-500'
              }`}
            >
              {cloudSync.enabled ? <Cloud className="w-4 h-4" /> : <CloudOff className="w-4 h-4" />}
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">
                {tr(
                  'الحفظ التلقائي في السحابة (مزامنة محلية مضغوطة — وضع تجريبي)',
                  'Cloud Auto-Save (Local ZIP Vault — Mock Implementation)'
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                {tr(
                  'فعّل المزامنة التلقائية لحفظ نسخة احتياطية فورية لجميع المشاريع في التخزين المحلي، مع إمكانية تنزيلها كلها كملف ZIP مضغوط واحد بضغطة زر بدلاً من التصدير اليدوي لكل مشروع.',
                  'Enable automatic local vault syncing across all projects and download every project in a single compressed ZIP archive with one click instead of exporting files individually.'
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={cloudSync.enabled}
            onClick={handleToggleCloudAutoSave}
            className="inline-flex items-center gap-2.5 cursor-pointer shrink-0 pt-0.5"
          >
            <span
              className={`text-xs font-bold ${
                cloudSync.enabled ? 'text-blue-700' : 'text-slate-500'
              }`}
            >
              {cloudSync.enabled ? tr('مفعّل', 'Enabled') : tr('معطّل', 'Disabled')}
            </span>
            <span
              dir="ltr"
              className={`w-11 h-6 rounded-full p-0.5 transition-colors flex items-center ${
                cloudSync.enabled ? 'bg-blue-700 justify-end' : 'bg-slate-300 justify-start'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white shadow-xs block" />
            </span>
          </button>
        </div>

        {/* Sync Options & Live Unboxed Metadata */}
        <div className="pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-5">
            <label className="inline-flex items-center gap-2 text-slate-700 font-medium cursor-pointer select-none">
              <input
                type="checkbox"
                checked={cloudSync.autoSyncOnChange}
                disabled={!cloudSync.enabled}
                onChange={(e) =>
                  onChangeCloudSync({ ...cloudSync, autoSyncOnChange: e.target.checked })
                }
                className="accent-blue-700 disabled:opacity-40"
              />
              <span className={!cloudSync.enabled ? 'text-slate-400' : ''}>
                {tr('مزامنة تلقائية عند كل تعديل', 'Auto-sync on every edit')}
              </span>
            </label>

            <label className="inline-flex items-center gap-2 text-slate-700 font-medium cursor-pointer select-none">
              <input
                type="checkbox"
                checked={cloudSync.includeCompanySettings}
                onChange={(e) =>
                  onChangeCloudSync({ ...cloudSync, includeCompanySettings: e.target.checked })
                }
                className="accent-blue-700"
              />
              <span>
                {tr(
                  'تضمين إعدادات الشركة والختم داخل ملف ZIP',
                  'Include company settings & stamp in ZIP'
                )}
              </span>
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 tabular-nums">
            {cloudSync.enabled && cloudSync.lastSyncedAt && (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            )}
            <span>
              {tr('المشاريع المشمولة:', 'Projects:')}{' '}
              <strong className="text-slate-800">{projectsCount}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {tr('آخر مزامنة:', 'Last sync:')}{' '}
              <strong className="text-slate-800">{formatTimestamp(cloudSync.lastSyncedAt)}</strong>
            </span>
            {cloudSync.lastArchiveSizeKb !== null && (
              <>
                <span aria-hidden="true">·</span>
                <span dir="ltr" className="font-mono font-semibold text-slate-700">
                  {cloudSync.lastArchiveSizeKb} KB
                </span>
              </>
            )}
          </div>
        </div>

        {/* One-Click Compressed Archive Actions */}
        <div className="pt-3.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportZipClick}
              disabled={isZipping}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              {isZipping ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FolderArchive className="w-3.5 h-3.5" />
              )}
              {isZipping
                ? tr('جارٍ ضغط المشاريع...', 'Compressing archive...')
                : tr(
                    `مزامنة وتحميل جميع المشاريع (ZIP — ${projectsCount})`,
                    `Sync & Download All Projects (ZIP — ${projectsCount})`
                  )}
            </button>

            <button
              type="button"
              onClick={handleSyncNowClick}
              disabled={isSyncing || !cloudSync.enabled}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-45 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              {tr('مزامنة محلية الآن', 'Sync Vault Now')}
            </button>

            <input
              ref={zipInputRef}
              type="file"
              accept=".zip,application/zip"
              className="hidden"
              onChange={handleRestoreZipChange}
            />
            <button
              type="button"
              onClick={() => zipInputRef.current?.click()}
              disabled={isRestoring}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-45 transition-colors cursor-pointer whitespace-nowrap"
            >
              {isRestoring ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <FolderUp className="w-3.5 h-3.5" />
              )}
              {tr('استعادة من ملف ZIP', 'Restore from ZIP')}
            </button>
          </div>

          <span className="text-[11px] text-slate-400">
            {cloudSync.lastZipExportAt
              ? tr(
                  `آخر تحميل ZIP: ${formatTimestamp(cloudSync.lastZipExportAt)}`,
                  `Last ZIP export: ${formatTimestamp(cloudSync.lastZipExportAt)}`
                )
              : tr(
                  'وضع محاكاة محلي جاهز للربط بقاعدة البيانات لاحقاً',
                  'Local mock vault — ready for future database integration'
                )}
          </span>
        </div>
      </div>

      {/* Integrator Info */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div>
          <label className={labelCls}>
            {tr('الاختصار (Integrator Short Name)', 'Integrator Short Name')}
          </label>
          <input
            type="text"
            dir="ltr"
            value={company.integratorShortName}
            onChange={(e) => setField('integratorShortName', e.target.value)}
            className={`${inputCls} font-bold uppercase`}
          />
        </div>

        <div className="sm:col-span-2">
          <label className={labelCls}>
            {tr('الاسم الكامل بالإنجليزية (Full English Name)', 'Full English Company Name')}
          </label>
          <input
            type="text"
            dir="ltr"
            value={company.integratorFullEnglishName}
            onChange={(e) => setField('integratorFullEnglishName', e.target.value)}
            className={`${inputCls} uppercase`}
          />
        </div>

        <div className="sm:col-span-2">
          <label className={labelCls}>
            {tr('اسم الشركة بالعربية (الشركة المنفذة)', 'Company Name (Arabic)')}
          </label>
          <input
            type="text"
            dir="rtl"
            value={company.integratorArabicName}
            onChange={(e) => setField('integratorArabicName', e.target.value)}
            className={inputCls}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className={labelCls}>{tr('رمز الختم', 'Stamp Code')}</label>
            <input
              type="text"
              dir="ltr"
              value={company.stampCode}
              onChange={(e) => setField('stampCode', e.target.value)}
              className={`${inputCls} font-mono`}
            />
          </div>
          <div>
            <label className={labelCls}>{tr('قسم الختم', 'Stamp Dept.')}</label>
            <input
              type="text"
              dir="ltr"
              value={company.stampSubtitle}
              onChange={(e) => setField('stampSubtitle', e.target.value)}
              className={`${inputCls} font-mono`}
            />
          </div>
        </div>
      </div>

      {/* Visual Assets Upload & Live Preview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Logo */}
        <div className="p-4 bg-white border border-slate-200 rounded-lg flex flex-col justify-between gap-4">
          <div>
            <div className="text-xs font-bold text-slate-900">
              {tr('شعار الشركة (Company Logo)', 'Company Logo')}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {tr('يظهر في المخططات الهندسية', 'Displayed on architectural drawings')}
            </div>
          </div>
          <div className="h-28 bg-slate-50 border border-slate-100 rounded flex items-center justify-center p-2">
            <CompanyLogoSvg company={company} />
          </div>
          <div className="flex items-center gap-2">
            <label className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              {tr('رفع شعار PNG', 'Upload Logo PNG')}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleImageUpload(e, 'logoDataUrl')}
              />
            </label>
            {company.logoDataUrl && (
              <button
                type="button"
                onClick={() => setField('logoDataUrl', null)}
                className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                title={tr('استخدام الشعار الافتراضي', 'Use default logo')}
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Stamp */}
        <div className="p-4 bg-white border border-slate-200 rounded-lg flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-slate-900">
                {tr('الختم الدائري (Company Stamp)', 'Company Stamp')}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {tr('يُولّد تلقائياً أو ارفع ختمك الشفاف', 'Auto-generated or upload PNG stamp')}
              </div>
            </div>
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={company.showStamp}
                onChange={(e) => setField('showStamp', e.target.checked)}
              />
              {tr('إظهار', 'Show')}
            </label>
          </div>
          <div className="h-28 bg-slate-50 border border-slate-100 rounded flex items-center justify-center p-2">
            {company.showStamp ? (
              <CompanyStampSvg company={company} size={104} />
            ) : (
              <span className="text-xs text-slate-400">{tr('مخفي', 'Hidden')}</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <label className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              {tr('رفع ختم PNG', 'Upload Stamp PNG')}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleImageUpload(e, 'stampDataUrl')}
              />
            </label>
            {company.stampDataUrl && (
              <button
                type="button"
                onClick={() => setField('stampDataUrl', null)}
                className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                title={tr('استخدام الختم التلقائي', 'Use auto stamp')}
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Signature */}
        <div className="p-4 bg-white border border-slate-200 rounded-lg flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-bold text-slate-900">
                {tr('التوقيع (Signature)', 'Authorized Signature')}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {tr('تقرير التفتيش وتقرير الخدمة', 'Inspection & Service Reports')}
              </div>
            </div>
            <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={company.showSignature}
                onChange={(e) => setField('showSignature', e.target.checked)}
              />
              {tr('إظهار', 'Show')}
            </label>
          </div>
          <div className="h-28 bg-slate-50 border border-slate-100 rounded flex items-center justify-center p-2">
            {company.showSignature ? (
              <SignatureSvg company={company} width={115} />
            ) : (
              <span className="text-xs text-slate-400">{tr('مخفي', 'Hidden')}</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <label className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              {tr('رفع توقيع PNG', 'Upload Signature PNG')}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handleImageUpload(e, 'signatureDataUrl')}
              />
            </label>
            {company.signatureDataUrl && (
              <button
                type="button"
                onClick={() => setField('signatureDataUrl', null)}
                className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                title={tr('استخدام التوقيع الافتراضي', 'Use default signature')}
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Official I CAM Footer */}
      <div className="space-y-3 pt-4 border-t border-slate-200">
        <div className="text-sm font-bold text-slate-900">
          {tr('تذييل الجهة الاستشارية (I CAM — أم القيوين)', 'Consultancy Footer (I CAM — Umm Al Quwain)')}
        </div>
        <div className="grid grid-cols-1 gap-3">
          <div>
            <label className={labelCls}>{tr('سطر العنوان 1', 'Address Line 1')}</label>
            <input
              type="text"
              dir="ltr"
              value={company.footerLine1}
              onChange={(e) => setField('footerLine1', e.target.value)}
              className={inputCls}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className={labelCls}>{tr('سطر العنوان 2', 'Address Line 2')}</label>
              <input
                type="text"
                dir="ltr"
                value={company.footerLine2}
                onChange={(e) => setField('footerLine2', e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className={labelCls}>{tr('الهاتف والبريد الإلكتروني', 'Phone & Email')}</label>
              <input
                type="text"
                dir="ltr"
                value={company.footerLine3}
                onChange={(e) => setField('footerLine3', e.target.value)}
                className={inputCls}
              />
            </div>
          </div>
        </div>
      </div>

      {/* About YamanCam & Developer Copyright */}
      <div className="pt-4 border-t border-slate-200 space-y-3">
        <div className="text-sm font-bold text-slate-900">
          {tr('حول البرنامج وحقوق الملكية', 'About YamanCam & Copyright')}
        </div>
        <AboutDeveloperCard compact />
      </div>
    </div>
  );
};
