import React, { useState, useRef } from 'react';
import { Upload, X, Sparkles, AlertCircle, Loader2, Image as ImageIcon } from 'lucide-react';
import { GoogleGenAI } from '@google/genai';
import { ExtractedPayload } from '../../types/project';

interface Props {
  onApplyExtracted: (payload: ExtractedPayload, mode: 'replace_cameras' | 'append_cameras') => void;
}

export const SmartExtractorPanel: React.FC<Props> = ({ onApplyExtracted }) => {
  const [images, setImages] = useState<string[]>([]);
  const [additionalText, setAdditionalText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // قراءة مفتاح API
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY;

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

    if (!apiKey) {
      setError('مفتاح Gemini API غير موجود. يرجى التأكد من إعداداته في Vercel.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const ai = new GoogleGenAI({ apiKey });
      
      // تجهيز الصور لإرسالها
      const imageParts = images.map((img) => {
        const base64Data = img.split(',')[1];
        const mimeType = img.split(';')[0].split(':')[1];
        return {
          inlineData: {
            data: base64Data,
            mimeType: mimeType,
          },
        };
      });

      const prompt = `
        أنت خبير في أنظمة كاميرات المراقبة. قم باستخراج بيانات المشروع من هذه الصور.
        ${additionalText ? `معلومات إضافية من المستخدم: ${additionalText}` : ''}
        
        قم بإرجاع النتيجة بتنسيق JSON فقط (بدون أي نصوص إضافية أو Markdown) بالمفاتيح التالية:
        {
          "facilityName": "اسم المنشأة",
          "licenseOrPlotNo": "رقم الرخصة",
          "area": "المنطقة",
          "noOfCameras": 0,
          "cameras": [
            { "model": "موديل الكاميرا", "serialNumber": "الرقم التسلسلي", "location": "INDOOR أو OUTDOOR" }
          ],
          "recorders": [
            { "type": "NVR أو DVR", "channels": "16 CH", "model": "الموديل", "serialNumber": "الرقم التسلسلي" }
          ]
        }
      `;

      // إرسال الطلب
      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash', // الموديل المجاني
        contents: [{ role: 'user', parts: [{ text: prompt }, ...imageParts] }],
        config: {
          responseMimeType: "application/json", // إجبار الموديل على إرجاع JSON
        }
      });

      // معالجة النص القادم بأمان
      const responseText = response.text;
      if (!responseText) {
        throw new Error('لم يتم استلام أي بيانات من خادم Gemini.');
      }

      // تنظيف النص من أي رموز Markdown قد يضيفها الموديل
      const cleanJson = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
      
      let parsedData: ExtractedPayload;
      try {
        parsedData = JSON.parse(cleanJson);
      } catch (parseError) {
        console.error('Raw response from Gemini:', responseText);
        throw new Error('فشل في قراءة البيانات المستخرجة. قد تكون الصورة غير واضحة.');
      }

      // إرسال البيانات للتطبيق
      onApplyExtracted(parsedData, 'replace_cameras');
      
    } catch (err: any) {
      console.error("Extraction Error:", err);
      setError(err.message || 'حدث خطأ غير متوقع أثناء تحليل الصورة.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="text-center space-y-2 mb-8">
        <h1 className="text-xl font-bold text-slate-900">استخراج بيانات المشروع تلقائياً من السكرين شوت والنصوص</h1>
        <p className="text-sm text-slate-500">ارفع أو الصق (Ctrl+V) لقطات شاشة من جهاز NVR، برنامج ConfigTool، جدول السيريال، حالة الأقراص HDD، تقويم التسجيل 90 يوم، أو ملصق UPS — وسيقوم النظام بتعبئة كافة الملفات الأربعة بدقة.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Upload Area */}
        <div 
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
          className="border-2 border-dashed border-slate-300 rounded-xl p-8 flex flex-col items-center justify-center bg-white hover:bg-slate-50 transition-colors cursor-pointer"
          onClick={() => fileInputRef.current?.click()}
        >
          <Upload className="w-10 h-10 text-slate-400 mb-4" />
          <p className="text-sm font-semibold text-slate-700 text-center">اسحب وأفلت صور السكرين شوت أو ملفات PDF هنا، أو الصق مباشرة بـ Ctrl+V</p>
          <p className="text-xs text-slate-500 text-center mt-2">يدعم حتى 12 صورة دفعة واحدة. قائمة الكاميرات والأرقام التسلسلية، شاشة NVR، الهارديسك، تواريخ التسجيل، الرخصة التجارية</p>
          <input 
            type="file" 
            multiple 
            accept="image/*" 
            className="hidden" 
            ref={fileInputRef}
            onChange={handleFileChange}
          />
        </div>

        {/* Previews */}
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
                    onClick={() => removeImage(idx)}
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

      {/* Additional Text */}
      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <label className="block text-sm font-semibold text-slate-700 mb-2">بيانات إضافية أو نص مسموع (اختياري)</label>
        <textarea
          value={additionalText}
          onChange={(e) => setAdditionalText(e.target.value)}
          placeholder="مثال: اسم المنشأة، رقم الرخصة..."
          className="w-full h-24 rounded-lg border border-slate-200 p-3 text-sm focus:outline-none focus:border-blue-600 resize-none bg-slate-50"
        />
      </div>

      {/* Action Button */}
      <div className="flex flex-col items-center gap-4">
        {error && (
          <div className="w-full flex items-start gap-2 text-sm font-semibold text-red-700 bg-red-50 border border-red-200 rounded-lg p-4">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <button
          onClick={handleExtract}
          disabled={isLoading || images.length === 0}
          className="inline-flex items-center gap-2 px-8 py-3 text-sm font-bold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-5 h-5 animate-spin" />
              جاري التحليل واستخراج البيانات...
            </>
          ) : (
            <>
              <Sparkles className="w-5 h-5" />
              تحليل واستخراج البيانات الآن
            </>
          )}
        </button>
        <p className="text-xs text-slate-400 text-center">يتم تحليل الصور والنص معاً بدقة لاستخراج كل رقم تسلسلي وموديل وتاريخ.</p>
      </div>
    </div>
  );
};