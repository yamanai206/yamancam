import React, { useState, useRef } from 'react';
import { Upload, X, Sparkles, AlertCircle, Loader2, Image as ImageIcon } from 'lucide-react';
import { GoogleGenAI } from '@google/genai';
import { ExtractedPayload } from '../../types/project';

interface Props {
  onApplyExtracted: (payload: ExtractedPayload, mode: 'replace_cameras' | 'append_cameras') => void;
}

// دالة مساعدة لتنفيذ تأخير
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export const SmartExtractorPanel: React.FC<Props> = ({ onApplyExtracted }) => {
  const [images, setImages] = useState<string[]>([]);
  const [additionalText, setAdditionalText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

    // --- بداية منطق إعادة المحاولة والتبديل بين النماذج ---
    const modelsToTry = ['gemini-3.5-flash-lite', 'gemini-3.8-flash']; // نبدأ بالأخف
    let lastError: any = null;
    let success = false;
    let parsedData: ExtractedPayload | null = null;

    for (const modelName of modelsToTry) {
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          const ai = new GoogleGenAI({ apiKey });
          const imageParts = images.map((img) => ({
            inlineData: {
              data: img.split(',')[1],
              mimeType: img.split(';')[0].split(':')[1],
            },
          }));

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

          const response = await ai.models.generateContent({
            model: modelName,
            contents: [{ role: 'user', parts: [{ text: prompt }, ...imageParts] }],
            config: { responseMimeType: "application/json" },
          });

          const responseText = response.text;
          if (!responseText) throw new Error('لم يتم استلام أي بيانات.');

          const cleanJson = responseText.replace(/```json/g, '').replace(/```/g, '').trim();
          parsedData = JSON.parse(cleanJson);
          
          success = true; // نجحنا!
          break; // اخرج من حلقة المحاولات
          
        } catch (err: any) {
          lastError = err;
          console.warn(`المحاولة ${attempt} مع النموذج ${modelName} فشلت.`, err.message);
          
          // إذا لم يكن الخطأ 503 (ازدحام)، توقف فوراً لأن إعادة المحاولة لن تفيد
          const isRetryable = err.message?.includes('503') || err.status === 503;
          if (!isRetryable) {
            break;
          }
          
          // إذا كانت هذه ليست المحاولة الأخيرة، انتظر قبل إعادة المحاولة (Exponential Backoff)
          if (attempt < 3) {
            const waitTime = attempt * 1000; // 1s, 2s
            await sleep(waitTime);
          }
        }
      }
      if (success) break; // إذا نجحنا مع هذا النموذج، لا داعي لتجربة النموذج التالي
    }

    if (success && parsedData) {
      onApplyExtracted(parsedData, 'replace_cameras');
    } else {
      // عرض رسالة خطأ واضحة للمستخدم
      const errorMessage = lastError?.message || 'حدث خطأ غير متوقع أثناء تحليل الصورة.';
      setError(`فشل الاتصال بخدمة التحليل. السبب: ${errorMessage}. يرجى المحاولة مرة أخرى بعد قليل.`);
    }
    
    setIsLoading(false);
  };

  // ... (بقية كود الواجهة يبقى كما هو تماماً)
  return (
    <div className="max-w-4xl mx-auto space-y-6">
        {/* ... الكود الخاص بالواجهة من الرفع والمعاينة ... */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div onDrop={handleDrop} onDragOver={(e) => e.preventDefault()} className="...">
                <Upload className="w-10 h-10 text-slate-400 mb-4" />
                <p className="text-sm font-semibold text-slate-700 text-center">اسحب وأفلت صور السكرين شوت أو ملفات PDF هنا، أو الصق مباشرة بـ Ctrl+V</p>
                <input type="file" multiple accept="image/*" className="hidden" ref={fileInputRef} onChange={handleFileChange} />
            </div>
            <div className="bg-slate-50 rounded-xl p-4 min-h-[200px] border border-slate-200">
                {images.length === 0 ? ( <div className="h-full flex flex-col items-center justify-center text-slate-400">...</div> ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                        {images.map((img, idx) => (
                            <div key={idx} className="relative group rounded-lg overflow-hidden border border-slate-200">
                                <img src={img} alt="preview" className="w-full h-24 object-cover" />
                                <button onClick={() => removeImage(idx)} className="..."><X className="w-3 h-3" /></button>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
        {/* ... حقل النص الإضافي وزر التحليل ... */}
        <div className="flex flex-col items-center gap-4">
            {error && ( <div className="...">{error}</div> )}
            <button onClick={handleExtract} disabled={isLoading || images.length === 0} className="...">
                {isLoading ? (<><Loader2 className="w-5 h-5 animate-spin" /> جاري التحليل...</>) : (<><Sparkles className="w-5 h-5" /> تحليل واستخراج البيانات الآن</>)}
            </button>
        </div>
    </div>
  );
};