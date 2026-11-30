import React, { useState, useRef, useEffect } from 'react';
import { FloorPlanCanvasSvg, CAD_WIDTH, CAD_HEIGHT } from '../documents/FloorPlanCanvasSvg'; 
import { PlacedCamera, ProjectData, FloorPlanSheet, CameraFormType } from '../../types/project';
import { Plus, MousePointer2, Camera, Layers, Settings, Info } from 'lucide-react';

interface Props {
  project: ProjectData;
  onChange: (updater: (prev: ProjectData) => ProjectData) => void;
}

export const DrawingStudioPanel: React.FC<Props> = ({ project, onChange }) => {
  const [activeSheetId, setActiveSheetId] = useState<string>(project.floorPlans[0]?.id || '');
  const [selectedModel, setSelectedModel] = useState<string>('');
  const [rotation, setRotation] = useState<number>(0);
  const containerRef = useRef<HTMLDivElement>(null);

  const activeSheet = project.floorPlans.find(s => s.id === activeSheetId) || project.floorPlans[0];

  // استخراج الموديلات الفريدة من قائمة الكاميرات
  const uniqueModels = Array.from(new Set(project.cameras.map(c => c.model))).filter(Boolean);

  // حساب عدد الكاميرات المرسومة لكل موديل
  const getPlacedCount = (model: string) => {
    return project.floorPlans.reduce((sum, sheet) => 
      sum + sheet.cameras.filter(c => c.model === model).length, 0
    );
  };

  // حساب إجمالي الكاميرات المتاحة لكل موديل
  const getTotalCount = (model: string) => {
    return project.cameras.filter(c => c.model === model).length;
  };

  const handleCanvasClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!selectedModel || !activeSheet) return;

    // التحقق من توفر كاميرات متبقية لهذا الموديل
    const placed = getPlacedCount(selectedModel);
    const total = getTotalCount(selectedModel);
    if (placed >= total) {
      alert(`لقد قمت بتوزيع جميع كاميرات الموديل (${selectedModel}) على المخططات.`);
      return;
    }

    // إيجاد أول كاميرا في القائمة لم يتم رسمها بعد
    const placedSerials = project.floorPlans.flatMap(fp => fp.cameras.map(c => c.serialNumber));
    const availableCamera = project.cameras.find(c => c.model === selectedModel && !placedSerials.includes(c.serialNumber));

    if (!availableCamera) {
        alert("حدث خطأ: لم يتم العثور على كاميرا متاحة. قد تكون السيريالات غير مكتملة.");
        return;
    }

    // حساب الإحداثيات بناءً على موضع الماوس داخل الـ SVG
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * CAD_WIDTH;
    const y = ((e.clientY - rect.top) / rect.height) * CAD_HEIGHT;

    // تحويل الإحداثيات إلى نسبة مئوية (0-100) كما يتوقعها الـ SVG
    const xPct = (x / CAD_WIDTH) * 100;
    const yPct = (y / CAD_HEIGHT) * 100;

    // تحديد شكل الكاميرا
    const form = availableCamera.cameraForm || 'WDR_DOME_4MP';

    const newCamera: PlacedCamera = {
      id: `cam-placed-${Date.now()}`,
      x: xPct,
      y: yPct,
      type: form,
      rotation: rotation,
      label: availableCamera.serialNumber || `CAM-${placed + 1}`,
      model: selectedModel,
      serialNumber: availableCamera.serialNumber
    };

    const nextSheet = { ...activeSheet, cameras: [...activeSheet.cameras, newCamera] };
    onChange(prev => ({
      ...prev,
      floorPlans: prev.floorPlans.map(s => s.id === activeSheet.id ? nextSheet : s)
    }));
  };

  if (!activeSheet) return <div className="p-8 text-center text-slate-500">لا توجد مخططات مضافة.</div>;

  return (
    <div className="flex h-[calc(100vh-140px)] border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm">
      {/* Sidebar Toolbar */}
      <div className="w-72 bg-slate-50 border-r border-slate-200 flex flex-col">
        <div className="p-4 border-b border-slate-200">
          <h2 className="font-bold text-slate-800 text-sm mb-3">أدوات المخطط</h2>
          
          <div className="space-y-2">
            <button className="w-full flex items-center gap-2 px-3 py-2 text-sm font-semibold text-slate-700 bg-white border border-slate-300 rounded shadow-sm hover:bg-slate-50 text-left">
              <MousePointer2 className="w-4 h-4 text-blue-600" /> تحديد / سحب
            </button>
          </div>
        </div>

        <div className="p-4 flex-1 overflow-y-auto">
          <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">توزيع الكاميرات</h3>
          
          <div className="space-y-2 mb-4">
             <label className="text-xs font-semibold text-slate-700">اتجاه الكاميرا (الزاوية)</label>
             <input type="range" min="0" max="360" step="45" value={rotation} onChange={e => setRotation(parseInt(e.target.value))} className="w-full" />
             <div className="text-xs text-center text-slate-500">{rotation}°</div>
          </div>

          {uniqueModels.map(model => {
            const placed = getPlacedCount(model);
            const total = getTotalCount(model);
            const remaining = total - placed;
            const isDone = remaining <= 0;

            return (
              <button
                key={model}
                onClick={() => !isDone && setSelectedModel(model)}
                disabled={isDone}
                className={`w-full flex items-center justify-between p-2 mb-2 text-sm rounded border transition-colors ${
                  selectedModel === model 
                  ? 'bg-blue-100 border-blue-500 text-blue-900 font-bold' 
                  : isDone 
                    ? 'bg-slate-100 border-slate-200 text-slate-400 opacity-60 cursor-not-allowed'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Camera className="w-4 h-4" />
                  <span className="font-mono text-xs truncate max-w-[120px]" dir="ltr" title={model}>{model}</span>
                </div>
                <span className={`text-[10px] px-1.5 py-0.5 rounded ${isDone ? 'bg-slate-300 text-slate-600' : 'bg-blue-600 text-white'}`}>
                  {remaining} / {total}
                </span>
              </button>
            );
          })}
          {uniqueModels.length === 0 && (
            <div className="text-xs text-amber-700 bg-amber-50 p-3 rounded border border-amber-200">
              ⚠️ لم يتم العثور على كاميرات في القائمة الفنية. يرجى إضافة كاميرات أولاً من قسم "الكاميرات والأجهزة".
            </div>
          )}
        </div>
      </div>

      {/* Main Canvas Area */}
      <div className="flex-1 bg-slate-200 relative flex flex-col">
        <div className="bg-white border-b border-slate-200 p-2 flex gap-2 text-sm overflow-x-auto">
          {project.floorPlans.map(sheet => (
            <button
              key={sheet.id}
              onClick={() => setActiveSheetId(sheet.id)}
              className={`px-3 py-1.5 rounded-md font-semibold whitespace-nowrap ${activeSheetId === sheet.id ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}
            >
              {sheet.floorTitle}
            </button>
          ))}
        </div>

        <div 
          className="flex-1 overflow-auto p-8 flex items-start justify-center cursor-crosshair"
          onClick={handleCanvasClick}
        >
          <div className="bg-white shadow-2xl relative" style={{ width: CAD_WIDTH * 0.8, height: CAD_HEIGHT * 0.8 }}>
             <FloorPlanCanvasSvg sheet={activeSheet} showGrid={true} interactive={false} />
             
             {selectedModel && (
               <div className="absolute top-4 right-4 bg-blue-700 text-white px-4 py-2 rounded-lg shadow-lg flex items-center gap-2 pointer-events-none">
                 <MousePointer2 className="w-4 h-4" />
                 انقر على المخطط لوضع الكاميرا: <strong className="font-mono">{selectedModel}</strong>
               </div>
             )}
          </div>
        </div>
      </div>
    </div>
  );
};