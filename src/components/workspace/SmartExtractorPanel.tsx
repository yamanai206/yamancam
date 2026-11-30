import React, { useState, useRef } from 'react';
import { Upload, X, Sparkles, AlertCircle, Loader2, Image as ImageIcon, CheckCircle2, RotateCcw, Plus, Trash2 } from 'lucide-react';
import { ExtractedPayload } from '../../types/project';
import { roundHddCapacity } from '../../utils/calculations';

interface Props {
  onApplyExtracted: (payload: ExtractedPayload, mode: 'replace_cameras' | 'append_cameras') => void;
}

export const SmartExtractorPanel: React.FC<Props> = ({ onApplyExtracted }) => {
  const [images, setImages] = useState<string[]>([]);
  const [additionalText, setAdditionalText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [editData, setEditData] = useState<ExtractedPayload | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const updateData = (key: keyof ExtractedPayload, value: any) => {
    if (!editData) return;
    setEditData({ ...editData, [key]: value });
  };

  const handleExtract = async () => {
    if (images.length === 0) return setError('الرجاء إضافة صورة واحدة على الأقل.');
    setIsLoading(true);
    setError(null);
    setEditData(null);

    try {
      const response = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ images, additionalText }),
      });

      if (!response.ok) throw new Error('فشل الاتصال بالخادم.');
      const text = await response.text();
      if (!text) throw new Error('لم يتم استلام بيانات.');
      
      const parsed = JSON.parse(text);
      
      // تطبيق تقريب الهاردات فور الاستلام
      if (parsed.hdds) {
        parsed.hdds = parsed.hdds.map((h: any) => ({ ...h, capacityTb: roundHddCapacity(h.capacityTb) }));
      }
      
      // التأكد من وجود مصفوفات فارغة لتجنب الأخطاء
      parsed.ups = parsed.ups || [];
      parsed.monitors = parsed.monitors || [];
      parsed.recorders = parsed.recorders || [];
      parsed.hdds = parsed.hdds || [];
      parsed.cameras = parsed.cameras || [];
      
      setEditData(parsed);
    } catch (err: any) {
      setError(err.message || 'حدث خطأ.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleApply = (mode: 'replace_cameras' | 'append_cameras') => {
    if (!editData) return;
    onApplyExtracted(editData, mode);
    setEditData(null);
    setImages([]);
    setAdditionalText('');
  };

  if (!editData) {
     return (
        <div className="max-w-4xl mx-auto space-y-6 pb-20">
            <div className="text-center space-y-2 mb-8">
                <h1 className="text-xl font-bold text-slate-900">استخراج بيانات المشروع تلقائياً</h1>
                <p className="text-sm text-slate-500">ارفع لقطات الشاشة، وسيقوم النظام بقراءتها لتعرض لك البيانات.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div onDrop={(e) => { e.preventDefault(); if(e.dataTransfer.files) { 
                    Array.from(e.dataTransfer.files).forEach(f => {
                        const r = new FileReader();
                        r.onload = (ev) => { if(ev.target?.result) setImages(p => [...p, ev.target!.result as string]); };
                        r.readAsDataURL(f);
                    });
                } }} onDragOver={(e) => e.preventDefault()} className="border-2 border-dashed border-slate-300 rounded-xl p-8 flex flex-col items-center justify-center bg-white cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                    <Upload className="w-10 h-10 text-slate-400 mb-4" />
                    <p className="text-sm font-semibold text-slate-700 text-center">اسحب وأفلت الصور هنا، أو الصق بـ Ctrl+V</p>
                    <input type="file" multiple accept="image/*" className="hidden" ref={fileInputRef} onChange={(e) => {
                        if(e.target.files) {
                            Array.from(e.target.files).forEach(f => {
                                const r = new FileReader();
                                r.onload = (ev) => { if(ev.target?.result) setImages(p => [...p, ev.target!.result as string]); };
                                r.readAsDataURL(f);
                            });
                        }
                    }} />
                </div>
                <div className="bg-slate-50 rounded-xl p-4 min-h-[200px] border border-slate-200">
                    {images.length === 0 ? (<div className="text-center pt-16 text-slate-400">لا توجد صور</div>) : (
                        <div className="grid grid-cols-3 gap-2">
                            {images.map((img, i) => (
                                <div key={i} className="relative group"><img src={img} className="w-full h-20 object-cover rounded" /><button onClick={() => setImages(p => p.filter((_, idx) => idx !== i))} className="absolute top-1 right-1 bg-red-600 text-white rounded-full p-1"><X className="w-3 h-3"/></button></div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
            <div className="mt-6"><textarea value={additionalText} onChange={e => setAdditionalText(e.target.value)} placeholder="بيانات إضافية..." className="w-full h-24 p-3 border rounded-lg bg-slate-50" /></div>
            <div className="mt-8 flex flex-col items-center gap-4">
                {error && <div className="text-red-700 bg-red-50 p-3 rounded-lg flex gap-2"><AlertCircle className="w-5 h-5" />{error}</div>}
                <button onClick={handleExtract} disabled={isLoading || images.length === 0} className="px-8 py-3 bg-blue-700 text-white rounded-lg font-bold disabled:opacity-50 flex items-center gap-2">
                    {isLoading ? <><Loader2 className="w-5 h-5 animate-spin" /> جاري التحليل...</> : <><Sparkles className="w-5 h-5" /> تحليل الآن</>}
                </button>
            </div>
        </div>
     );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-20">
      <div className="bg-white border-2 border-emerald-500 rounded-xl p-6 shadow-lg">
        <div className="flex justify-between items-center border-b pb-4 mb-6">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="w-8 h-8 text-emerald-600" />
            <div>
              <h2 className="text-lg font-bold text-slate-900">مراجعة وتعديل البيانات</h2>
              <p className="text-sm text-slate-500">يمكنك تصحيح أي قراءة خاطئة يدوياً قبل الحفظ.</p>
            </div>
          </div>
        </div>

        {/* 1. بيانات المشروع الأساسية */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div>
            <label className="text-xs font-bold text-slate-600 block mb-1">اسم المنشأة</label>
            <input type="text" value={editData.facilityName || ''} onChange={e => updateData('facilityName', e.target.value)} className="w-full border p-2 rounded" />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-600 block mb-1">رقم الرخصة / المنطقة</label>
            <input type="text" value={editData.licenseOrPlotNo || ''} onChange={e => updateData('licenseOrPlotNo', e.target.value)} className="w-full border p-2 rounded" />
          </div>
          <div>
            <label className="text-xs font-bold text-slate-600 block mb-1">رقم اللوحة (Sticker)</label>
            <input type="text" value={editData.stickerNumber || ''} onChange={e => updateData('stickerNumber', e.target.value)} className="w-full border p-2 rounded" />
          </div>
        </div>

        {/* 2. الكاميرات */}
        {editData.cameras && editData.cameras.length > 0 && (
          <div className="mb-8 border rounded-lg overflow-hidden">
            <div className="bg-slate-100 p-2 font-bold text-sm">الكاميرات ({editData.cameras.length})</div>
            <div className="max-h-60 overflow-y-auto p-2 space-y-2">
              {editData.cameras.map((cam, i) => (
                <div key={i} className="flex gap-2 items-center bg-slate-50 p-2 rounded border">
                  <span className="text-xs text-slate-400 w-6">{i+1}</span>
                  <input type="text" value={cam.model} onChange={e => { const newCams = [...editData.cameras!]; newCams[i].model = e.target.value; updateData('cameras', newCams); }} placeholder="Model" className="flex-1 border p-1 text-sm rounded" dir="ltr" />
                  <input type="text" value={cam.serialNumber} onChange={e => { const newCams = [...editData.cameras!]; newCams[i].serialNumber = e.target.value; updateData('cameras', newCams); }} placeholder="S/N" className="flex-1 border p-1 text-sm rounded" dir="ltr" />
                  <select value={cam.location} onChange={e => { const newCams = [...editData.cameras!]; newCams[i].location = e.target.value as any; updateData('cameras', newCams); }} className="border p-1 text-sm rounded">
                    <option value="INDOOR">داخلي</option>
                    <option value="OUTDOOR">خارجي</option>
                  </select>
                  <button onClick={() => updateData('cameras', editData.cameras!.filter((_, idx) => idx !== i))} className="text-red-500 hover:bg-red-50 p-1 rounded"><Trash2 className="w-4 h-4"/></button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 3. أجهزة التسجيل */}
        <div className="mb-8 border rounded-lg overflow-hidden">
          <div className="bg-slate-100 p-2 font-bold text-sm flex justify-between">
             أجهزة التسجيل (NVR/DVR)
             <button onClick={() => updateData('recorders', [...(editData.recorders || []), {type: 'NVR', channels: '16 CH', model: '', serialNumber: ''}])} className="text-blue-600 text-xs flex items-center gap-1"><Plus className="w-3 h-3"/> إضافة</button>
          </div>
          <div className="p-2 space-y-2">
            {(editData.recorders || []).map((rec, i) => (
              <div key={i} className="flex gap-2 items-center bg-slate-50 p-2 rounded border">
                <select value={rec.type} onChange={e => { const r = [...(editData.recorders||[])]; r[i].type = e.target.value as any; updateData('recorders', r); }} className="border p-1 text-sm rounded"><option value="NVR">NVR</option><option value="DVR">DVR</option></select>
                <input type="text" value={rec.channels} onChange={e => { const r = [...(editData.recorders||[])]; r[i].channels = e.target.value; updateData('recorders', r); }} placeholder="Channels" className="w-20 border p-1 text-sm rounded" dir="ltr" />
                <input type="text" value={rec.model} onChange={e => { const r = [...(editData.recorders||[])]; r[i].model = e.target.value; updateData('recorders', r); }} placeholder="Model" className="flex-1 border p-1 text-sm rounded" dir="ltr" />
                <input type="text" value={rec.serialNumber} onChange={e => { const r = [...(editData.recorders||[])]; r[i].serialNumber = e.target.value; updateData('recorders', r); }} placeholder="S/N" className="flex-1 border p-1 text-sm rounded" dir="ltr" />
                <button onClick={() => updateData('recorders', (editData.recorders||[]).filter((_, idx) => idx !== i))} className="text-red-500 p-1"><Trash2 className="w-4 h-4"/></button>
              </div>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {/* 4. الهاردات */}
            <div className="border rounded-lg overflow-hidden">
                <div className="bg-slate-100 p-2 font-bold text-sm flex justify-between">الهاردات<button onClick={() => updateData('hdds', [...(editData.hdds || []), {quantity: 1, capacityTb: 8}])} className="text-blue-600 text-xs flex items-center gap-1"><Plus className="w-3 h-3"/> إضافة</button></div>
                <div className="p-2 space-y-2">
                {(editData.hdds || []).map((hdd, i) => (
                    <div key={i} className="flex gap-2 items-center">
                    <input type="number" min="1" value={hdd.quantity} onChange={e => { const h = [...(editData.hdds||[])]; h[i].quantity = parseInt(e.target.value)||1; updateData('hdds', h); }} className="w-16 border p-1 text-center text-sm rounded" />
                    <span className="text-slate-400">×</span>
                    <input type="number" value={hdd.capacityTb} onChange={e => { const h = [...(editData.hdds||[])]; h[i].capacityTb = parseFloat(e.target.value)||0; updateData('hdds', h); }} onBlur={e => { const h = [...(editData.hdds||[])]; h[i].capacityTb = roundHddCapacity(parseFloat(e.target.value)||0); updateData('hdds', h); }} className="w-16 border p-1 text-center text-sm rounded" />
                    <span className="text-sm font-bold">TB</span>
                    <button onClick={() => updateData('hdds', (editData.hdds||[]).filter((_, idx) => idx !== i))} className="text-red-500 ml-auto p-1"><Trash2 className="w-4 h-4"/></button>
                    </div>
                ))}
                </div>
            </div>

            {/* 5. البطاريات (UPS) */}
            <div className="border rounded-lg overflow-hidden">
                <div className="bg-slate-100 p-2 font-bold text-sm flex justify-between">UPS<button onClick={() => updateData('ups', [...(editData.ups || []), {quantity: 1, model: '', serialNumber: ''}])} className="text-blue-600 text-xs flex items-center gap-1"><Plus className="w-3 h-3"/> إضافة</button></div>
                <div className="p-2 space-y-2">
                {(editData.ups || []).map((u, i) => (
                    <div key={i} className="flex flex-col gap-1 bg-slate-50 p-2 rounded border">
                    <div className="flex gap-2">
                        <input type="number" min="1" value={u.quantity} onChange={e => { const n = [...(editData.ups||[])]; n[i].quantity = parseInt(e.target.value)||1; updateData('ups', n); }} className="w-12 border p-1 text-center text-sm rounded" />
                        <input type="text" value={u.model} onChange={e => { const n = [...(editData.ups||[])]; n[i].model = e.target.value; updateData('ups', n); }} placeholder="Model" className="flex-1 border p-1 text-sm rounded" dir="ltr" />
                        <button onClick={() => updateData('ups', (editData.ups||[]).filter((_, idx) => idx !== i))} className="text-red-500 p-1"><Trash2 className="w-4 h-4"/></button>
                    </div>
                    <input type="text" value={u.serialNumber} onChange={e => { const n = [...(editData.ups||[])]; n[i].serialNumber = e.target.value; updateData('ups', n); }} placeholder="S/N" className="w-full border p-1 text-sm rounded" dir="ltr" />
                    </div>
                ))}
                </div>
            </div>

            {/* 6. الشاشات (Monitors) */}
            <div className="border rounded-lg overflow-hidden">
                <div className="bg-slate-100 p-2 font-bold text-sm flex justify-between">الشاشات<button onClick={() => updateData('monitors', [...(editData.monitors || []), {quantity: 1, size: '24'}])} className="text-blue-600 text-xs flex items-center gap-1"><Plus className="w-3 h-3"/> إضافة</button></div>
                <div className="p-2 space-y-2">
                {(editData.monitors || []).map((m, i) => (
                    <div key={i} className="flex gap-2 items-center">
                    <input type="number" min="1" value={m.quantity} onChange={e => { const n = [...(editData.monitors||[])]; n[i].quantity = parseInt(e.target.value)||1; updateData('monitors', n); }} className="w-16 border p-1 text-center text-sm rounded" />
                    <select value={m.size} onChange={e => { const n = [...(editData.monitors||[])]; n[i].size = e.target.value; updateData('monitors', n); }} className="flex-1 border p-1 text-sm rounded">
                        <option value="22">22" Inch</option>
                        <option value="24">24" Inch</option>
                        <option value="32">32" Inch</option>
                        <option value="45">45" Inch</option>
                        <option value="50">50" Inch</option>
                        <option value="55">55" Inch</option>
                        <option value="Other">أخرى</option>
                    </select>
                    <button onClick={() => updateData('monitors', (editData.monitors||[]).filter((_, idx) => idx !== i))} className="text-red-500 p-1"><Trash2 className="w-4 h-4"/></button>
                    </div>
                ))}
                </div>
            </div>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-3 justify-end pt-4 border-t border-slate-100">
          <button onClick={() => setEditData(null)} className="px-4 py-2 text-sm font-bold text-slate-600 bg-slate-100 rounded-lg">إلغاء</button>
          <button onClick={() => handleApply('append_cameras')} className="px-4 py-2 text-sm font-bold text-blue-700 bg-blue-50 border border-blue-200 rounded-lg">إضافة للبيانات الحالية</button>
          <button onClick={() => handleApply('replace_cameras')} className="px-6 py-2 text-sm font-bold text-white bg-emerald-600 rounded-lg">حفظ واستبدال</button>
        </div>
      </div>
    </div>
  );
};