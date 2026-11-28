import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ClipboardPaste,
  FileImage,
  Loader2,
  Sparkles,
  Trash2,
  Upload,
  AlertTriangle,
} from 'lucide-react';
import { ExtractedPayload } from '../../types/project';
import { useLanguage } from '../../i18n/LanguageContext';

interface QueuedImage {
  id: string;
  name: string;
  mimeType: string;
  base64: string;
  previewUrl: string;
}

interface Props {
  onApplyExtracted: (payload: ExtractedPayload, mode: 'replace_cameras' | 'append_cameras') => void;
}

export const SmartExtractorPanel: React.FC<Props> = ({ onApplyExtracted }) => {
  const { tr } = useLanguage();
  const [images, setImages] = useState<QueuedImage[]>([]);
  const [textNotes, setTextNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [extracted, setExtracted] = useState<ExtractedPayload | null>(null);
  const [cameraMode, setCameraMode] = useState<'replace_cameras' | 'append_cameras'>('replace_cameras');
  const [appliedSuccess, setAppliedSuccess] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const readFiles = useCallback(async (files: FileList | File[]) => {
    const fileArr = Array.from(files).filter(
      (f) => f.type.startsWith('image/') || f.type === 'application/pdf'
    );
    if (fileArr.length === 0) return;

    const newItems: QueuedImage[] = [];
    for (const file of fileArr) {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const base64 = dataUrl.split(',')[1] || '';
      newItems.push({
        id: `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        name: file.name || 'screenshot.png',
        mimeType: file.type || 'image/png',
        base64,
        previewUrl: dataUrl,
      });
    }
    setImages((prev) => [...prev, ...newItems].slice(0, 12));
    setError(null);
    setAppliedSuccess(false);
  }, []);

  // Support Ctrl+V direct screenshot paste anywhere on this view
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const pastedFiles: File[] = [];
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (item.kind === 'file' && item.type.startsWith('image/')) {
          const f = item.getAsFile();
          if (f) pastedFiles.push(f);
        }
      }
      if (pastedFiles.length > 0) {
        readFiles(pastedFiles);
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [readFiles]);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files?.length) {
      readFiles(e.dataTransfer.files);
    }
  };

  const handleAnalyze = async () => {
    if (images.length === 0 && !textNotes.trim()) {
      setError(
        tr(
          'يرجى رفع سكرين شوت واحد على الأقل (أو لصق Ctrl+V) أو إدخال بيانات المشروع النصية.',
          'Please upload at least one screenshot (or paste via Ctrl+V) or enter project text notes.'
        )
      );
      return;
    }

    setLoading(true);
    setError(null);
    setAppliedSuccess(false);

    try {
      const response = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          images: images.map((img) => ({
            mimeType: img.mimeType,
            data: img.base64,
            name: img.name,
          })),
          textNotes,
        }),
      });

      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.error || tr('فشل تحليل البيانات.', 'Failed to analyze data.'));
      }

      setExtracted(result.data as ExtractedPayload);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : tr('حدث خطأ أثناء التحليل.', 'An error occurred during analysis.')
      );
    } finally {
      setLoading(false);
    }
  };

  const handleApply = () => {
    if (!extracted) return;
    onApplyExtracted(extracted, cameraMode);
    setAppliedSuccess(true);
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-slate-200 pb-4">
        <h2 className="text-lg font-bold text-slate-900">
          {tr(
            'استخراج بيانات المشروع تلقائياً من السكرين شوت والنصوص',
            'Automatic Project Extraction from Screenshots & Notes'
          )}
        </h2>
        <p className="text-sm text-slate-600 mt-1">
          {tr(
            'ارفع أو الصق (Ctrl+V) لقطات شاشة من جهاز NVR، برنامج ConfigTool، جدول السيريال، حالة الأقراص HDD، تقويم التسجيل 90 يوم، أو ملصق UPS — وسيقوم النظام بتعبئة كافة الملفات الأربعة بدقة.',
            'Upload or paste (Ctrl+V) screenshots from NVR, ConfigTool, camera serial lists, HDD status, 90-day recording calendar, or UPS label to auto-populate all 4 technical documents.'
          )}
        </p>
      </div>

      {/* Upload Dropzone */}
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        className="border border-dashed border-slate-300 bg-white rounded-lg p-6 text-center hover:border-blue-600 transition-colors"
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept="image/*,application/pdf"
          className="hidden"
          onChange={(e) => {
            if (e.target.files) readFiles(e.target.files);
            e.target.value = '';
          }}
        />
        <div className="mx-auto w-11 h-11 rounded-lg bg-slate-100 flex items-center justify-center text-slate-700 mb-3">
          <Upload className="w-5 h-5" />
        </div>
        <div className="text-sm font-semibold text-slate-900">
          {tr(
            'اسحب وأفلت صور السكرين شوت أو ملفات PDF هنا، أو الصق مباشرة بـ Ctrl+V',
            'Drag & drop screenshots or PDF files here, or paste directly with Ctrl+V'
          )}
        </div>
        <div className="text-xs text-slate-500 mt-1">
          {tr(
            'يدعم حتى 12 صورة دفعة واحدة: قائمة الكاميرات والارقام التسلسلية، شاشة NVR، الهارديسك، تواريخ التسجيل، الرخصة التجارية',
            'Supports up to 12 images at once: camera serial lists, NVR screens, HDD info, recording dates, and trade license'
          )}
        </div>
        <div className="mt-4 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            {tr('اختيار صور / سكرين شوت', 'Select Screenshots / Files')}
          </button>
          {images.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setImages([]);
                setExtracted(null);
              }}
              className="px-3 py-2 text-xs font-semibold text-slate-700 border border-slate-200 rounded-md hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              {tr(`مسح الصور (${images.length})`, `Clear Images (${images.length})`)}
            </button>
          )}
        </div>
      </div>

      {/* Uploaded Thumbnails */}
      {images.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {images.map((img) => (
            <div
              key={img.id}
              className="relative group border border-slate-200 bg-white rounded-md overflow-hidden"
            >
              {img.mimeType === 'application/pdf' ? (
                <div className="h-28 flex flex-col items-center justify-center bg-slate-50 text-slate-600 p-2">
                  <FileImage className="w-7 h-7 mb-1" />
                  <span className="text-[11px] font-mono truncate max-w-full">{img.name}</span>
                </div>
              ) : (
                <img
                  src={img.previewUrl}
                  alt={img.name}
                  className="w-full h-28 object-cover"
                />
              )}
              <div className="px-2 py-1.5 border-t border-slate-100 flex items-center justify-between gap-2 bg-white">
                <span className="text-[11px] text-slate-600 truncate font-mono">{img.name}</span>
                <button
                  type="button"
                  onClick={() => setImages((prev) => prev.filter((item) => item.id !== img.id))}
                  className="text-slate-400 hover:text-red-600 transition-colors cursor-pointer"
                  title="حذف الصورة"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Optional Text Notes / Raw Data Input */}
      <div className="bg-white border border-slate-200 rounded-lg p-4">
        <label className="flex items-center gap-2 text-sm font-semibold text-slate-800 mb-2">
          <ClipboardPaste className="w-4 h-4 text-slate-500" />
          {tr(
            'بيانات إضافية أو نص منسوخ (اختياري — اسم البناية، المنطقة، رقم الأرض، الباسورد، جدول سيريال)',
            'Additional Notes or Pasted Text (optional — facility name, area, plot no., credentials, serial list)'
          )}
        </label>
        <textarea
          rows={4}
          value={textNotes}
          onChange={(e) => setTextNotes(e.target.value)}
          placeholder={tr(
            'مثال:\nاسم المشروع: AL NOOR BUILDING\nالمنطقة: AL SALAMA - رقم الأرض: 0412\nعدد الأدوار: G+4+R - مصعد 1 - مدخل 1\nالرقم السري: admin / ifps@1234\nأو الصق قائمة السيريال مباشرة هنا...',
            'Example:\nFacility: AL NOOR BUILDING\nArea: AL SALAMA - Plot No: 0412\nFloors: G+4+R - 1 Lift - 1 Entrance\nLogin: admin / ifps@1234\nOr paste camera serial table directly...'
          )}
          className="w-full rounded-md border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-600 font-normal"
        />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-500">
            {tr(
              'يتم تحليل الصور والنص معاً بدقة لاستخراج كل رقم تسلسلي وموديل وتاريخ.',
              'Screenshots and notes are analyzed together to extract every serial number, model, and date.'
            )}
          </div>
          <button
            type="button"
            disabled={loading || (images.length === 0 && !textNotes.trim())}
            onClick={handleAnalyze}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                {tr('جاري استخراج البيانات...', 'Extracting data...')}
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                {tr('تحليل واستخراج البيانات الآن', 'Analyze & Extract Data')}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="border border-red-200 bg-red-50 text-red-800 rounded-lg p-4 flex items-start gap-3 text-sm">
          <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-red-600" />
          <div>{error}</div>
        </div>
      )}

      {/* Extraction Results Preview */}
      {extracted && (
        <div className="border border-slate-200 bg-white rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                {tr('نتائج الاستخراج الجاهزة للتطبيق', 'Extracted Results Ready to Apply')}
              </h3>
              {extracted.extractionNotes && (
                <p className="text-xs text-slate-600 mt-0.5">{extracted.extractionNotes}</p>
              )}
            </div>
            <div className="flex items-center gap-3">
              <div className="flex items-center bg-slate-200/70 p-0.5 rounded-md text-xs">
                <button
                  type="button"
                  onClick={() => setCameraMode('replace_cameras')}
                  className={`px-2.5 py-1 rounded font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    cameraMode === 'replace_cameras'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tr('استبدال الكاميرات', 'Replace Cameras')}
                </button>
                <button
                  type="button"
                  onClick={() => setCameraMode('append_cameras')}
                  className={`px-2.5 py-1 rounded font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    cameraMode === 'append_cameras'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tr('إضافة للحالية', 'Append to Existing')}
                </button>
              </div>
              <button
                type="button"
                onClick={handleApply}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-700 rounded-md hover:bg-emerald-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                <CheckCircle2 className="w-4 h-4" />
                {tr('تطبيق على المشروع', 'Apply to Project')}
              </button>
            </div>
          </div>

          {appliedSuccess && (
            <div className="px-5 py-2.5 bg-emerald-50 border-b border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              {tr(
                'تم تحديث بيانات المشروع بنجاح! يمكنك الآن مراجعة الملفات وتصديرها بصيغة PDF.',
                'Project data updated successfully! You can now preview and export all PDF/PNG files.'
              )}
            </div>
          )}

          <div className="p-5 space-y-4">
            {/* Summary Metrics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pb-4 border-b border-slate-100 text-sm">
              <div>
                <div className="text-xs text-slate-500">{tr('اسم المنشأة', 'Facility Name')}</div>
                <div className="font-bold text-slate-900 mt-0.5">{extracted.facilityName || '—'}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">{tr('المنطقة / رقم الأرض', 'Area / Plot No.')}</div>
                <div className="font-bold text-slate-900 mt-0.5 tabular-nums">
                  {extracted.area || '—'} {extracted.licenseOrPlotNo ? `· ${extracted.licenseOrPlotNo}` : ''}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">{tr('الكاميرات المستخرجة', 'Extracted Cameras')}</div>
                <div className="font-bold text-blue-700 mt-0.5 tabular-nums">
                  {extracted.cameras?.length || 0} {tr('كاميرا', 'Cameras')}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">{tr('أجهزة التسجيل / الهارديسك', 'Recorders / Storage')}</div>
                <div className="font-bold text-slate-900 mt-0.5 tabular-nums">
                  {extracted.recorders?.length || 0} NVR · {extracted.hdds?.reduce((s, h) => s + (h.quantity || 0) * (h.capacityTb || 0), 0) || 0} TB
                </div>
              </div>
            </div>

            {/* Extracted Recorders */}
            {extracted.recorders && extracted.recorders.length > 0 && (
              <div>
                <div className="text-xs font-bold text-slate-700 mb-1.5">
                  {tr('أجهزة التسجيل (Recorders)', 'Recorders (NVR / DVR)')}
                </div>
                <div className="border border-slate-200 rounded-md overflow-hidden">
                  <table className="w-full text-xs text-left" dir="ltr">
                    <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                      <tr>
                        <th className="py-1.5 px-3">Type</th>
                        <th className="py-1.5 px-3">Channels</th>
                        <th className="py-1.5 px-3">Model</th>
                        <th className="py-1.5 px-3">Serial Number</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {extracted.recorders.map((r, i) => (
                        <tr key={i}>
                          <td className="py-1.5 px-3 font-semibold">{r.type || 'NVR'}</td>
                          <td className="py-1.5 px-3">{r.channels || '-'}</td>
                          <td className="py-1.5 px-3 font-mono">{r.model || '-'}</td>
                          <td className="py-1.5 px-3 font-mono text-blue-700">{r.serialNumber || '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Extracted Cameras Preview */}
            {extracted.cameras && extracted.cameras.length > 0 && (
              <div>
                <div className="text-xs font-bold text-slate-700 mb-1.5">
                  {tr(
                    `قائمة الكاميرات المستخرجة (${extracted.cameras.length})`,
                    `Extracted Camera List (${extracted.cameras.length})`
                  )}
                </div>
                <div className="max-h-64 overflow-y-auto border border-slate-200 rounded-md">
                  <table className="w-full text-xs text-left tabular-nums" dir="ltr">
                    <thead className="bg-slate-50 text-slate-600 sticky top-0 border-b border-slate-200">
                      <tr>
                        <th className="py-1.5 px-3 w-10">#</th>
                        <th className="py-1.5 px-3">Model</th>
                        <th className="py-1.5 px-3">Serial Number</th>
                        <th className="py-1.5 px-3">Location</th>
                        <th className="py-1.5 px-3">Res</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {extracted.cameras.map((cam, idx) => (
                        <tr key={idx} className="hover:bg-slate-50">
                          <td className="py-1.5 px-3 font-semibold text-slate-500">{idx + 1}</td>
                          <td className="py-1.5 px-3 font-mono font-medium text-slate-900">{cam.model || '-'}</td>
                          <td className="py-1.5 px-3 font-mono text-blue-700">{cam.serialNumber || '-'}</td>
                          <td className="py-1.5 px-3 text-slate-700">{cam.location || 'INDOOR'}</td>
                          <td className="py-1.5 px-3 text-slate-700">{cam.resolution || '4MP'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
