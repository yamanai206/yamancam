import React, { useState, useRef } from 'react';
import { FloorPlanCanvasSvg, CAD_WIDTH, CAD_HEIGHT } from '../documents/FloorPlanCanvasSvg';
import { PlacedCamera, ProjectData, ArchElement, ArchElementType } from '../../types/project';
import { 
  MousePointer2, Camera, Trash2, Square, DoorOpen, Maximize, 
  Type, PenTool, Grid, Layers, Minus, ArrowRight, ShieldAlert
} from 'lucide-react';

interface Props {
  project: ProjectData;
  onChange: (updater: (prev: ProjectData) => ProjectData) => void;
}

type ToolType = 'select' | 'wall' | 'room' | 'door' | 'window' | 'text' | 'camera';

export const DrawingStudioPanel: React.FC<Props> = ({ project, onChange }) => {
  const [activeSheetId, setActiveSheetId] = useState<string>(project.floorPlans[0]?.id || '');
  const [activeTool, setActiveTool] = useState<ToolType>('select');
  const [selectedModel, setSelectedModel] = useState<string>('');
  const [rotation, setRotation] = useState<number>(0);
  
  // حالة الرسم المعماري
  const [draftElement, setDraftElement] = useState<ArchElement | null>(null);
  const [startPoint, setStartPoint] = useState<{x: number, y: number} | null>(null);
  
  // حالة تحديد العناصر
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedKind, setSelectedKind] = useState<'arch' | 'camera' | null>(null);

  const activeSheet = project.floorPlans.find(s => s.id === activeSheetId) || project.floorPlans[0];
  const uniqueModels = Array.from(new Set(project.cameras.map(c => c.model))).filter(Boolean);

  const getPlacedCount = (model: string) => project.floorPlans.reduce((sum, sheet) => sum + sheet.cameras.filter(c => c.model === model).length, 0);
  const getTotalCount = (model: string) => project.cameras.filter(c => c.model === model).length;

  const updateSheet = (nextSheet: any) => {
    onChange(prev => ({
      ...prev,
      floorPlans: prev.floorPlans.map(s => s.id === activeSheet.id ? nextSheet : s)
    }));
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!activeSheet) return;
    const rect = e.currentTarget.getBoundingClientRect();
    // حساب الإحداثيات بناءً على نسبة العرض (لأن الـ SVG يتمدد)
    const x = ((e.clientX - rect.left) / rect.width) * CAD_WIDTH;
    const y = ((e.clientY - rect.top) / rect.height) * CAD_HEIGHT;

    // 1. أداة إضافة الكاميرات
    if (activeTool === 'camera') {
      if (!selectedModel) return alert('يرجى اختيار موديل الكاميرا أولاً من القائمة الجانبية.');
      
      const placed = getPlacedCount(selectedModel);
      const total = getTotalCount(selectedModel);
      if (placed >= total) return alert(`لقد قمت بتوزيع جميع كاميرات الموديل (${selectedModel}).`);

      const placedSerials = project.floorPlans.flatMap(fp => fp.cameras.map(c => c.serialNumber));
      const availableCamera = project.cameras.find(c => c.model === selectedModel && !placedSerials.includes(c.serialNumber));
      if (!availableCamera) return alert('حدث خطأ: لم يتم العثور على كاميرا متاحة بهذا الموديل.');

      const newCamera: PlacedCamera = {
        id: `cam-${Date.now()}`,
        x: (x / CAD_WIDTH) * 100, // تحويل إلى نسبة مئوية
        y: (y / CAD_HEIGHT) * 100,
        type: availableCamera.cameraForm || 'WDR_DOME_4MP',
        rotation: rotation,
        label: availableCamera.serialNumber || `CAM-${placed + 1}`,
        model: selectedModel,
        serialNumber: availableCamera.serialNumber
      };

      updateSheet({ ...activeSheet, cameras: [...activeSheet.cameras, newCamera] });
      return;
    }

    // 2. أدوات الرسم المعماري (جدران، غرف، إلخ)
    if (activeTool !== 'select') {
      setStartPoint({ x, y });
      setDraftElement({
        id: `draft-${Date.now()}`,
        type: activeTool as ArchElementType,
        x, y, x2: x, y2: y,
        width: 0, height: 0,
        thickness: activeTool === 'wall' ? 6 : 3,
        color: '#0f172a'
      });
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draftElement || !startPoint) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * CAD_WIDTH;
    const y = ((e.clientY - rect.top) / rect.height) * CAD_HEIGHT;

    if (draftElement.type === 'wall') {
      setDraftElement({ ...draftElement, x2: x, y2: y });
    } else if (draftElement.type === 'room') {
      setDraftElement({ 
        ...draftElement, 
        x: Math.min(startPoint.x, x), 
        y: Math.min(startPoint.y, y),
        width: Math.abs(x - startPoint.x),
        height: Math.abs(y - startPoint.y)
      });
    }
  };

  const handlePointerUp = () => {
    if (draftElement && activeSheet) {
      updateSheet({ ...activeSheet, elements: [...activeSheet.elements, draftElement] });
    }
    setDraftElement(null);
    setStartPoint(null);
  };

  if (!activeSheet) return <div className="p-8 text-center text-slate-500">لا توجد مخططات مضافة.</div>;

  return (
    <div className="flex h-[calc(100vh-140px)] border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm">
      {/* Sidebar Toolbar */}
      <div className="w-72 bg-slate-50 border-r border-slate-200 flex flex-col">
        <div className="p-4 border-b border-slate-200">
          <h2 className="font-bold text-slate-800 text-sm mb-3">أدوات المخطط</h2>
          
          <div className="grid grid-cols-2 gap-2">
            <button onClick={() => setActiveTool('select')} className={`flex flex-col items-center justify-center p-2 rounded border text-xs font-semibold gap-1 ${activeTool === 'select' ? 'bg-blue-100 border-blue-500 text-blue-800' : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-100'}`}>
              <MousePointer2 className="w-4 h-4" /> تحديد
            </button>
            <button onClick={() => setActiveTool('wall')} className={`flex flex-col items-center justify-center p-2 rounded border text-xs font-semibold gap-1 ${activeTool === 'wall' ? 'bg-blue-100 border-blue-500 text-blue-800' : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-100'}`}>
              <Minus className="w-4 h-4" /> جدار
            </button>
            <button onClick={() => setActiveTool('room')} className={`flex flex-col items-center justify-center p-2 rounded border text-xs font-semibold gap-1 ${activeTool === 'room' ? 'bg-blue-100 border-blue-500 text-blue-800' : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-100'}`}>
              <Square className="w-4 h-4" /> غرفة
            </button>
            <button onClick={() => setActiveTool('door')} className={`flex flex-col items-center justify-center p-2 rounded border text-xs font-semibold gap-1 ${activeTool === 'door' ? 'bg-blue-100 border-blue-500 text-blue-800' : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-100'}`}>
              <DoorOpen className="w-4 h-4" /> باب
            </button>
            <button onClick={() => setActiveTool('window')} className={`flex flex-col items-center justify-center p-2 rounded border text-xs font-semibold gap-1 ${activeTool === 'window' ? 'bg-blue-100 border-blue-500 text-blue-800' : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-100'}`}>
              <Maximize className="w-4 h-4" /> نافذة
            </button>
            <button onClick={() => setActiveTool('text')} className={`flex flex-col items-center justify-center p-2 rounded border text-xs font-semibold gap-1 ${activeTool === 'text' ? 'bg-blue-100 border-blue-500 text-blue-800' : 'bg-white border-slate-300 text-slate-600 hover:bg-slate-100'}`}>
              <Type className="w-4 h-4" /> نص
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
                onClick={() => { setActiveTool('camera'); setSelectedModel(model); }}
                disabled={isDone}
                className={`w-full flex items-center justify-between p-2 mb-2 text-sm rounded border transition-colors ${
                  selectedModel === model && activeTool === 'camera'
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
          className="flex-1 overflow-auto p-8 flex items-start justify-center"
          style={{ cursor: activeTool === 'camera' ? 'crosshair' : activeTool === 'select' ? 'default' : 'crosshair' }}
        >
          <div 
            className="bg-white shadow-2xl relative" 
            style={{ width: CAD_WIDTH, height: CAD_HEIGHT }}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
          >
             <FloorPlanCanvasSvg 
                sheet={activeSheet} 
                showGrid={true} 
                interactive={activeTool === 'select'} 
                draftElement={draftElement}
                selectedId={selectedId}
                selectedKind={selectedKind}
                onPointerDownArch={(e, el) => {
                  if (activeTool === 'select') {
                    setSelectedId(el.id);
                    setSelectedKind('arch');
                  }
                }}
                onPointerDownCamera={(e, cam) => {
                  if (activeTool === 'select') {
                    setSelectedId(cam.id);
                    setSelectedKind('camera');
                  }
                }}
             />
             
             {activeTool === 'camera' && selectedModel && (
               <div className="absolute top-4 right-4 bg-blue-700 text-white px-4 py-2 rounded-lg shadow-lg flex items-center gap-2 pointer-events-none">
                 <MousePointer2 className="w-4 h-4" />
                 انقر على المخطط لوضع الكاميرا: <strong className="font-mono">{selectedModel}</strong>
               </div>
             )}
             
             {activeTool !== 'select' && activeTool !== 'camera' && (
               <div className="absolute top-4 right-4 bg-emerald-600 text-white px-4 py-2 rounded-lg shadow-lg flex items-center gap-2 pointer-events-none">
                 <PenTool className="w-4 h-4" />
                 ارسم {activeTool === 'wall' ? 'الجدار' : activeTool === 'room' ? 'الغرفة' : activeTool} بالضغط والسحب
               </div>
             )}
          </div>
        </div>
        
        {/* Selected Element Actions */}
        {selectedId && activeTool === 'select' && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-white px-4 py-2 rounded-full shadow-lg border border-slate-200 flex items-center gap-4">
             <span className="text-xs font-bold text-slate-700">تم تحديد عنصر</span>
             <button 
                onClick={() => {
                  if (selectedKind === 'arch') {
                    updateSheet({ ...activeSheet, elements: activeSheet.elements.filter(el => el.id !== selectedId) });
                  } else if (selectedKind === 'camera') {
                    updateSheet({ ...activeSheet, cameras: activeSheet.cameras.filter(c => c.id !== selectedId) });
                  }
                  setSelectedId(null);
                  setSelectedKind(null);
                }}
                className="text-red-600 hover:bg-red-50 px-3 py-1 rounded text-xs font-bold flex items-center gap-1"
             >
                <Trash2 className="w-3.5 h-3.5" /> حذف العنصر
             </button>
          </div>
        )}
      </div>
    </div>
  );
};