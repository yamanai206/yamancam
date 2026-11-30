import React, { useState, useRef } from 'react';
import { 
  Upload, 
  X, 
  Sparkles, 
  AlertCircle, 
  Loader2, 
  Image as ImageIcon, 
  CheckCircle2, 
  RotateCcw,
  Plus
} from 'lucide-react';
import { ExtractedPayload } from '../../types/project';

interface Props {
  onApplyExtracted: (payload: ExtractedPayload, mode: 'replace_cameras' | 'append_cameras') => void;
}

export const SmartExtractorPanel: React.FC<Props> = ({ onApplyExtracted }) => {
  const [images, setImages] = useState<string[]>([]);
  const [additionalText, setAdditionalText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [extractedData, setExtractedData] = useState<ExtractedPayload | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;
    processFiles(Array.from(files));
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFiles(Array.from(e.dataTransfer.files));
    }
  };

  const processFiles = (files: File[]) => {
    setError(null);
    setExtractedData(null);
    files.forEach((file) => {
      if (!file.type.startsWith('image/')) {
        setError('الرجاء رفع صور فقط (PNG, JPG).');
        return;
      }
      const reader = new FileReader();
      reader.onload = (event) => {
        if (event.target?.result) {
          setImages((prev) => [...prev, event.target!.result as string]);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const removeImage = (index: number) => {
    setImages((prev) => prev.filter((_, i) => i !== index));
  };

  const handleExtract = async () => {
    if (images.length === 0) {
      setError('الرجاء إضافة صورة واحدة على الأقل لبدء التحليل.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setExtractedData(null);

    try {
      const response = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ images, additionalText }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `فشل الاتصال بالخادم (رمز ${response.status})`);
      }

      const text = await response.text();
      if (!text) throw new Error('لم يتم استلام أي بيانات من الخادم.');

      const parsedData: ExtractedPayload = JSON.parse(text);
      setExtractedData(parsedData);
      
    } catch (err: any) {
      console.error('Extraction failed:', err);
      setError(`فشل التحليل: ${err.message || 'حدث خطأ غير متوقع'}. يرجى المحاولة لاحقاً.`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleApply = (mode: 'replace_cameras' | 'append_cameras') => {
    if (!extractedData) return;
    onApplyExtracted(extractedData, mode);
    
    // إعادة تعيين الشاشة فوراً
    setExtractedData(null);
    setImages([]);
    setAdditionalText('');
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-20">
      <div className="text-center space-y-2 mb-8">
        <h1 className="text-xl font-bold text-slate-900">استخراج بيانات المشروع تلقائياً</h1>
        <p className="text-sm text-slate-500">ارفع لقطات الشاشة، وسيقوم النظام بقراءتها لتعرض لك البيانات قبل إضافتها.</p>
      </div>

      {extractedData ? (
        <div className="bg-white border-2 border-emerald-500 rounded-xl p-6 shadow-lg animate-in fade-in zoom-in duration-300">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4 mb-4">
            <CheckCircle2 className="w-8 h-8 text-emerald-600" />
            <div>
              <h2 className="text-lg font-bold text-slate-900">مراجعة البيانات المستخرجة</h2>
              <p className="text-sm text-slate-500">يرجى التأكد من صحة البيانات التالية قبل تطبيقها على المشروع.</p>
            </div>
          </div>

          {/* الملخص العام ورقم اللوحة */}
          <div className="grid grid-cols-2 gap-4 text-sm mb-6">
            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
              <span className="block text-slate-500 text-xs mb-1">اسم المنشأة</span>
              <span className="font-bold text-slate-900">{extractedData.facilityName || 'غير محدد'}</span>
            </div>
            <div className="bg-slate-50 p-3 rounded-lg border border-slate-200">
              <span className="block text-slate-500 text-xs mb-1">المنطقة / الرخصة</span>
              <span className="font-bold text-slate-900">{extractedData.area || '-'} / {extractedData.licenseOrPlotNo || '-'}</span>
            </div>
            {extractedData.stickerNumber && (
              <div className="bg-indigo-50 p-3 rounded-lg border border-indigo-200 col-span-2">
                <span className="block text-indigo-700 text-xs mb-1 font-semibold">رقم اللوحة / الملصق (Sticker)</span>
                <span className="font-bold text-indigo-900">{extractedData.stickerNumber}</span>
              </div>
            )}
          </div>

          {/* جدول الكاميرات */}
          {extractedData.cameras && extractedData.cameras.length > 0 && (
            <div className="mb-6 border border-slate-200 rounded-lg overflow-hidden">
              <div className="bg-slate-100 px-4 py-2 font-bold text-sm text-slate-800 flex justify-between items-center">
                <span>الكاميرات المستخرجة ({extractedData.cameras.length})</span>
              </div>
              <div className="max-h-60 overflow-y-auto">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-50 sticky top-0 border-b border-slate-200">
                    <tr>
                      <th className="p-2 font-semibold text-slate-600">#</th>
                      <th className="p-2 font-semibold text-slate-600">الموديل (Model)</th>
                      <th className="p-2 font-semibold text-slate-600">الرقم التسلسلي (S/N)</th>
                      <th className="p-2 font-semibold text-slate-600">الموقع</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {extractedData.cameras.map((cam, i) => (
                      <tr key={i} className="hover:bg-slate-50">
                        <td className="p-2 text-slate-500">{i + 1}</td>
                        <td className="p-2 font-bold text-slate-800" dir="ltr">{cam.model || '-'}</td>
                        <td className="p-2 font-mono text-slate-600" dir="ltr">{cam.serialNumber || '-'}</td>
                        <td className="p-2 text-slate-600">{cam.location === 'OUTDOOR' ? 'خارجي' : 'داخلي'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* جدول أجهزة التسجيل */}
          {extractedData.recorders && extractedData.recorders.length > 0 && (
            <div className="mb-6 border border-slate-200 rounded-lg overflow-hidden">
              <div className="bg-slate-100 px-4 py-2 font-bold text-sm text-slate-800 flex justify-between items-center">
                <span>أجهزة التسجيل المستخرجة ({extractedData.recorders.length})</span>
              </div>
              <div className="max-h-40 overflow-y-auto">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-50 sticky top-0 border-b border-slate-200">
                    <tr>
                      <th className="p-2 font-semibold text-slate-600">النوع</th>
                      <th className="p-2 font-semibold text-slate-600">القنوات</th>
                      <th className="p-2 font-semibold text-slate-600">الموديل</th>
                      <th className="p-2 font-semibold text-slate-600">الرقم التسلسلي</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {extractedData.recorders.map((rec, i) => (
                      <tr key={i} className="hover:bg-slate-50">
                        <td className="p-2 font-bold text-slate-800">{rec.type || 'NVR'}</td>
                        <td className="p-2 text-slate-600">{rec.channels || '-'}</td>
                        <td className="p-2 font-bold text-slate-800" dir="ltr">{rec.model || '-'}</td>
                        <td className="p-2 font-mono text-slate-600" dir="ltr">{rec.serialNumber || '-'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* جدول الهاردات */}
          {extractedData.hdds && extractedData.hdds.length > 0 && (
            <div className="mb-6 border border-slate-200 rounded-lg overflow-hidden">
              <div className="bg-slate-100 px-4 py-2 font-bold text-sm text-slate-800">
                أقراص التخزين المستخرجة (HDD)
              </div>
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="p-2 font-semibold text-slate-600">الكمية (Qty)</th>
                    <th className="p-2 font-semibold text-slate-600">السعة (Capacity TB)</th>
                    <th className="p-2 font-semibold text-slate-600">الإجمالي</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {extractedData.hdds.map((hdd, i) => (
                    <tr key={i} className="hover:bg-slate-50">
                      <td className="p-2 font-bold text-slate-800">{hdd.quantity}</td>
                      <td className="p-2 text-slate-600">{hdd.capacityTb} TB</td>
                      <td className="p-2 font-bold text-blue-700">{hdd.quantity * hdd.capacityTb} TB</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* جدول UPS */}
          {extractedData.ups && extractedData.ups.length > 0 && (
            <div className="mb-6 border border-slate-200 rounded-lg overflow-hidden">
              <div className="bg-slate-100 px-4 py-2 font-bold text-sm text-slate-800">
                البطاريات الاحتياطية (UPS)
              </div>
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50 border-b border-slate-200">
                  <tr>
                    <th className="p-2 font-semibold text-slate-600">الكمية</th>
                    <th className="p-2 font-semibold text-slate-600">الموديل</th>
                    <th className="p-2 font-semibold text-slate-600">الرقم التسلسلي</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {extractedData.ups.map((u, i) => (
                    <tr key={i} className="hover:bg-slate-50">
                      <td className="p-2 font-bold text-slate-800">{u.quantity}</td>
                      <td className="p-2 font-bold text-slate-800" dir="ltr">{u.model || '-'}</td>
                      <td className="p-2 font-mono text-slate-600" dir="ltr">{u.serialNumber || '-'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* أزرار الإجراءات */}
          <div className="flex flex-col sm:flex-row items-center gap-3 justify-end pt-4 border-t border-slate-100">
            <button
              onClick={() => setExtractedData(null)}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-bold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              إلغاء وتجاهل
            </button>
            <button
              onClick={() => handleApply('append_cameras')}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              إضافة للبيانات الحالية
            </button>
            <button
              onClick={() => handleApply('replace_cameras')}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2 text-sm font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg transition-colors cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              تأكيد واستبدال المشروع
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div 
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
              className="border-2 border-dashed border-slate-300 rounded-xl p-8 flex flex-col items-center justify-center bg-white hover:bg-slate-50 transition-colors cursor-pointer"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="w-10 h-10 text-slate-400 mb-4" />
              <p className="text-sm font-semibold text-slate-700 text-center">اسحب وأفلت صور السكرين شوت هنا، أو الصق مباشرة بـ Ctrl+V</p>
              <input type="file" multiple accept="image/*" className="hidden" ref={fileInputRef} onChange={handleFileChange} />
            </div>

            <div className="bg-slate-50 rounded-xl p-4 min-h-[200px] border border-slate-200">
              {images.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-slate-400">
                  <ImageIcon className="w-8 h-8 mb-2 opacity-50" />
                  <span className="text-xs">لا توجد صور مرفقة بعد</span>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {images.map((img, idx) => (
                    <div key={idx} className="relative group rounded-lg overflow-hidden border border-slate-200">
                      <img src={img} alt="preview" className="w-full h-24 object-cover" />
                      <button 
                        onClick={(e) => { e.stopPropagation(); removeImage(idx); }}
                        className="absolute top-1 right-1 bg-red-600 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <label className="block text-sm font-semibold text-slate-700 mb-2">بيانات إضافية أو نص مسموع (اختياري)</label>
            <textarea
              value={additionalText}
              onChange={(e) => setAdditionalText(e.target.value)}
              placeholder="مثال: اسم المنشأة، رقم الرخصة..."
              className="w-full h-24 rounded-lg border border-slate-200 p-3 text-sm focus:outline-none focus:border-blue-600 resize-none bg-slate-50"
            />
          </div>

          <div className="flex flex-col items-center gap-4 mt-8">
            {error && (
              <div className="w-full flex items-start gap-2 text-sm font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg p-4">
                <AlertCircle className="w-5 h-5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              onClick={handleExtract}
              disabled={isLoading || images.length === 0}
              className="inline-flex items-center gap-2 px-8 py-3 text-sm font-bold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer"
            >
              {isLoading ? (
                <><Loader2 className="w-5 h-5 animate-spin" /> جاري التحليل واستخراج البيانات...</>
              ) : (
                <><Sparkles className="w-5 h-5" /> تحليل واستخراج البيانات الآن</>
              )}
            </button>
          </div>
        </>
      )}
    </div>
  );
};