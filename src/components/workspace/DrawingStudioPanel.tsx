import React, { useState, useEffect, useRef } from 'react';
import { FloorPlanCanvasSvg, CAD_WIDTH, CAD_HEIGHT } from '../documents/FloorPlanCanvasSvg';
import { PlacedCamera, ProjectData, FloorPlanSheet, ArchElement } from '../../types/project';
import { MousePointer2, Camera, Trash2, Square, DoorOpen, Maximize, Type, Minus, LayoutGrid, MoveUpRight, Map, Plus } from 'lucide-react';

interface Props {
  project: ProjectData;
  onChange: (updater: (prev: ProjectData) => ProjectData) => void;
}

type ToolType = 'select' | 'wall' | 'room' | 'door' | 'window' | 'stairs' | 'lift' | 'parking' | 'column' | 'text' | 'camera';

export const DrawingStudioPanel: React.FC<Props> = ({ project, onChange }) => {
  const [activeSheetId, setActiveSheetId] = useState<string>(project.floorPlans[0]?.id || '');
  const [activeTool, setActiveTool] = useState<ToolType>('select');
  const [selectedModel, setSelectedModel] = useState<string>('');
  const [rotation, setRotation] = useState<number>(0);
  
  // استخدام useRef لضمان الحفظ المتزامن
  const draftElementRef = useRef<ArchElement | null>(null);
  const startPointRef = useRef<{x: number, y: number} | null>(null);
  
  const [draftElement, setDraftElement] = useState<ArchElement | null>(null);
  
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedKind, setSelectedKind] = useState<'arch' | 'camera' | null>(null);

  const [showFov, setShowFov] = useState(false);
  const [activeLayerTab, setActiveLayerTab] = useState<'tools' | 'layers' | 'floors' | 'cameras'>('tools');

  const activeSheet = project.floorPlans.find(s => s.id === activeSheetId) || project.floorPlans[0];
  const uniqueModels = Array.from(new Set(project.cameras.map(c => c.model))).filter(Boolean);

  const getPlacedCount = (model: string) => project.floorPlans.reduce((sum, sheet) => sum + sheet.cameras.filter(c => c.model === model).length, 0);
  const getTotalCount = (model: string) => project.cameras.filter(c => c.model === model).length;

  const renumberCameras = (floorPlans: FloorPlanSheet[]) => {
    let counter = 1;
    return floorPlans.map(sheet => ({ ...sheet, cameras: sheet.cameras.map(cam => { const updatedCam = { ...cam, label: counter.toString() }; counter++; return updatedCam; }) }));
  };

  const updateSheet = (nextSheet: FloorPlanSheet, shouldRenumber = false) => {
    onChange(prev => {
      let newFloorPlans = prev.floorPlans.map(s => s.id === activeSheet.id ? nextSheet : s);
      if (shouldRenumber) newFloorPlans = renumberCameras(newFloorPlans);
      return { ...prev, floorPlans: newFloorPlans };
    });
  };

  useEffect(() => {
    if (selectedKind === 'camera' && selectedId) {
      const cam = activeSheet.cameras.find(c => c.id === selectedId);
      if (cam) setRotation(cam.rotation || 0);
    }
  }, [selectedId, selectedKind, activeSheet]);

  const handleRotationChange = (newRotation: number) => {
    setRotation(newRotation);
    if (selectedKind === 'camera' && selectedId) {
      const nextCameras = activeSheet.cameras.map(c => c.id === selectedId ? { ...c, rotation: newRotation } : c);
      updateSheet({ ...activeSheet, cameras: nextCameras });
    }
  };

  const handleMoveCamera = (id: string, x: number, y: number) => {
    const nextCameras = activeSheet.cameras.map(c => c.id === id ? { ...c, x, y } : c);
    updateSheet({ ...activeSheet, cameras: nextCameras });
  };

  const addNewFloor = () => {
    const newSheet: FloorPlanSheet = { 
      id: `sheet-${Date.now()}`, 
      floorTitle: `FLOOR ${project.floorPlans.length + 1}`, 
      scale: 'NTS', 
      drawingDate: new Date().toLocaleDateString('en-GB'), 
      elements: [], 
      cameras: [] 
    };
    onChange(prev => ({ ...prev, floorPlans: [...prev.floorPlans, newSheet] }));
    setActiveSheetId(newSheet.id);
  };

  const deleteFloor = (id: string) => {
    if (project.floorPlans.length <= 1) return alert('لا يمكن حذف المخطط الوحيد.');
    onChange(prev => {
      const next = prev.floorPlans.filter(s => s.id !== id);
      return { ...prev, floorPlans: renumberCameras(next) };
    });
    if (activeSheetId === id) setActiveSheetId(project.floorPlans.filter(s => s.id !== id)[0].id);
  };

  const toggleLayer = (layer: keyof any) => {
    const current = activeSheet.layerVisibility || {};
    updateSheet({ ...activeSheet, layerVisibility: { ...current, [layer]: !current[layer] } });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!activeSheet) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * CAD_WIDTH;
    const y = ((e.clientY - rect.top) / rect.height) * CAD_HEIGHT;

    if (activeTool === 'camera') {
      if (!selectedModel) return alert('يرجى اختيار موديل الكاميرا أولاً.');
      const placed = getPlacedCount(selectedModel); const total = getTotalCount(selectedModel);
      if (placed >= total) return alert(`لقد قمت بتوزيع جميع كاميرات الموديل (${selectedModel}).`);
      const placedSerials = project.floorPlans.flatMap(fp => fp.cameras.map(c => c.serialNumber));
      const availableCamera = project.cameras.find(c => c.model === selectedModel && !placedSerials.includes(c.serialNumber));
      if (!availableCamera) return alert('حدث خطأ: لم يتم العثور على كاميرا متاحة.');
      const newCamera: PlacedCamera = { id: `cam-${Date.now()}`, x: (x / CAD_WIDTH) * 100, y: (y / CAD_HEIGHT) * 100, type: availableCamera.cameraForm || 'WDR_DOME_4MP', rotation: rotation, label: '', model: selectedModel, serialNumber: availableCamera.serialNumber };
      updateSheet({ ...activeSheet, cameras: [...activeSheet.cameras, newCamera] }, true); 
      return;
    }

    if (activeTool !== 'select') {
      startPointRef.current = { x, y };
      const base = { id: `el-${Date.now()}`, x, y, x2: x + 50, y2: y, width: 50, height: 50, color: '#0f172a' };
      
      let el: ArchElement;
      if (activeTool === 'wall') el = { ...base, type: 'wall', thickness: 6 };
      else if (activeTool === 'room') el = { ...base, type: 'room', thickness: 3, width: 100, height: 100 };
      else if (activeTool === 'stairs') el = { ...base, type: 'stairs', width: 70, height: 95 };
      else if (activeTool === 'lift') el = { ...base, type: 'lift', width: 48, height: 52 };
      else if (activeTool === 'parking') el = { ...base, type: 'parking', width: 52, height: 85 };
      else if (activeTool === 'column') el = { ...base, type: 'column', width: 18, height: 18 };
      else el = { ...base, type: 'label', label: 'NEW TEXT' };

      draftElementRef.current = el;
      setDraftElement(el);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draftElementRef.current || !startPointRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * CAD_WIDTH;
    const y = ((e.clientY - rect.top) / rect.height) * CAD_HEIGHT;
    
    const draft = draftElementRef.current;
    if (draft.type === 'wall') draft.x2 = x, draft.y2 = y;
    else if (['room', 'stairs', 'lift', 'parking', 'column'].includes(draft.type)) {
      draft.x = Math.min(startPointRef.current.x, x); draft.y = Math.min(startPointRef.current.y, y);
      draft.width = Math.abs(x - startPointRef.current.x); draft.height = Math.abs(y - startPointRef.current.y);
    }
    setDraftElement({ ...draft }); // تحديث الواجهة
  };

  const handlePointerUp = () => {
    if (draftElementRef.current && activeSheet) {
      const finalElement = { ...draftElementRef.current };
      // ضمان الحد الأدنى للأبعاد إذا كانت نقرة سريعة
      if (finalElement.type === 'wall' && Math.abs(finalElement.x2! - finalElement.x) < 10) finalElement.x2 = finalElement.x + 100;
      if (finalElement.type === 'room' && (finalElement.width! < 10 || finalElement.height! < 10)) { finalElement.width = 100; finalElement.height = 100; }
      
      // الحفظ المباشر
      updateSheet({ ...activeSheet, elements: [...activeSheet.elements, finalElement] });
    }
    draftElementRef.current = null;
    startPointRef.current = null;
    setDraftElement(null);
  };

  if (!activeSheet) return <div className="p-8 text-center text-slate-500">لا توجد مخططات.</div>;

  return (
    <div className="flex flex-col lg:flex-row h-[calc(100vh-140px)] min-h-[600px] border border-slate-200 rounded-xl overflow-hidden bg-slate-100 shadow-sm font-sans">
      <div className="w-full lg:w-72 bg-[#1e293b] text-slate-300 flex flex-col shrink-0">
        <div className="flex border-b border-slate-700 bg-slate-800">
          {['tools', 'layers', 'floors', 'cameras'].map(tab => (
            <button key={tab} onClick={() => setActiveLayerTab(tab as any)} className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider ${activeLayerTab === tab ? 'text-white bg-slate-700 border-b-2 border-blue-500' : 'hover:bg-slate-700 text-slate-400'}`}>
              {tab === 'tools' ? 'أدوات' : tab === 'layers' ? 'طبقات' : tab === 'floors' ? 'طوابق' : 'كاميرات'}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {activeLayerTab === 'tools' && (
            <div className="space-y-4">
              <h3 className="text-xs font-bold text-slate-400 uppercase">أدوات الرسم</h3>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => setActiveTool('select')} className={`flex flex-col items-center justify-center p-3 rounded-lg border ${activeTool === 'select' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-800 border-slate-700'}`}><MousePointer2 className="w-5 h-5 mb-1" /> <span className="text-[10px]">تحديد</span></button>
                <button onClick={() => setActiveTool('wall')} className={`flex flex-col items-center justify-center p-3 rounded-lg border ${activeTool === 'wall' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-800 border-slate-700'}`}><Minus className="w-5 h-5 mb-1" /> <span className="text-[10px]">جدار</span></button>
                <button onClick={() => setActiveTool('room')} className={`flex flex-col items-center justify-center p-3 rounded-lg border ${activeTool === 'room' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-800 border-slate-700'}`}><Square className="w-5 h-5 mb-1" /> <span className="text-[10px]">غرفة</span></button>
                <button onClick={() => setActiveTool('door')} className={`flex flex-col items-center justify-center p-3 rounded-lg border ${activeTool === 'door' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-800 border-slate-700'}`}><DoorOpen className="w-5 h-5 mb-1" /> <span className="text-[10px]">باب</span></button>
                <button onClick={() => setActiveTool('window')} className={`flex flex-col items-center justify-center p-3 rounded-lg border ${activeTool === 'window' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-800 border-slate-700'}`}><Maximize className="w-5 h-5 mb-1" /> <span className="text-[10px]">نافذة</span></button>
                <button onClick={() => setActiveTool('stairs')} className={`flex flex-col items-center justify-center p-3 rounded-lg border ${activeTool === 'stairs' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-800 border-slate-700'}`}><LayoutGrid className="w-5 h-5 mb-1" /> <span className="text-[10px]">درج</span></button>
                <button onClick={() => setActiveTool('lift')} className={`flex flex-col items-center justify-center p-3 rounded-lg border ${activeTool === 'lift' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-800 border-slate-700'}`}><MoveUpRight className="w-5 h-5 mb-1" /> <span className="text-[10px]">مصعد</span></button>
                <button onClick={() => setActiveTool('parking')} className={`flex flex-col items-center justify-center p-3 rounded-lg border ${activeTool === 'parking' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-800 border-slate-700'}`}><Map className="w-5 h-5 mb-1" /> <span className="text-[10px]">مواقف</span></button>
                <button onClick={() => setActiveTool('column')} className={`flex flex-col items-center justify-center p-3 rounded-lg border ${activeTool === 'column' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-800 border-slate-700'}`}><div className="w-4 h-4 bg-current mb-1" /> <span className="text-[10px]">عمود</span></button>
                <button onClick={() => setActiveTool('text')} className={`flex flex-col items-center justify-center p-3 rounded-lg border ${activeTool === 'text' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-800 border-slate-700'}`}><Type className="w-5 h-5 mb-1" /> <span className="text-[10px]">نص</span></button>
              </div>
            </div>
          )}
          {activeLayerTab === 'layers' && (
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-slate-400 uppercase mb-4">الطبقات</h3>
              {['walls', 'openings', 'cameras', 'texts', 'notes', 'background'].map((layer) => (
                <label key={layer} className="flex items-center justify-between p-3 bg-slate-800 rounded-lg border border-slate-700 cursor-pointer"><span className="text-xs font-semibold capitalize">{layer}</span><input type="checkbox" checked={activeSheet.layerVisibility?.[layer as keyof any] !== false} onChange={() => toggleLayer(layer)} className="w-4 h-4 accent-blue-500" /></label>
              ))}
            </div>
          )}
          {activeLayerTab === 'floors' && (
             <div className="space-y-4">
               <div className="flex items-center justify-between mb-2"><h3 className="text-xs font-bold text-slate-400 uppercase">الطوابق</h3><button onClick={addNewFloor} className="text-blue-400 p-1 bg-slate-700 rounded"><Plus className="w-4 h-4" /></button></div>
               <div className="space-y-2">
                 {project.floorPlans.map((sheet) => (
                   <div key={sheet.id} onClick={() => setActiveSheetId(sheet.id)} className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer ${activeSheetId === sheet.id ? 'bg-blue-600/20 border-blue-500' : 'bg-slate-800 border-slate-700'}`}><span className="text-xs font-semibold">{sheet.floorTitle}</span><button onClick={(e) => { e.stopPropagation(); deleteFloor(sheet.id); }} className="text-slate-500 hover:text-red-400"><Trash2 className="w-3.5 h-3.5" /></button></div>
                 ))}
               </div>
             </div>
          )}
          {activeLayerTab === 'cameras' && (
            <div className="space-y-4">
              <h3 className="text-xs font-bold text-slate-400 uppercase">الكاميرات</h3>
              <div className="flex items-center justify-between p-2 bg-slate-800 rounded-lg mb-4"><span className="text-xs font-semibold">إظهار التغطية</span><input type="checkbox" checked={showFov} onChange={(e) => setShowFov(e.target.checked)} className="w-4 h-4 accent-blue-500" /></div>
              <div className="space-y-2 mb-4"><label className="text-xs font-semibold text-slate-400">الزاوية</label><input type="range" min="0" max="360" step="45" value={rotation} onChange={e => handleRotationChange(parseInt(e.target.value))} className="w-full accent-blue-500" /></div>
              {uniqueModels.map(model => {
                const placed = getPlacedCount(model); const total = getTotalCount(model); const remaining = total - placed;
                return (<button key={model} onClick={() => { setActiveTool('camera'); setSelectedModel(model); }} disabled={remaining <= 0} className={`w-full flex items-center justify-between p-2 mb-2 text-sm rounded border ${selectedModel === model && activeTool === 'camera' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-800 border-slate-700'}`}><div className="flex items-center gap-2"><Camera className="w-4 h-4" /><span className="font-mono text-xs truncate max-w-[120px]" dir="ltr">{model}</span></div><span className={`text-[10px] px-1.5 py-0.5 rounded bg-slate-700`}>{remaining} / {total}</span></button>);
              })}
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 relative flex flex-col bg-slate-200 min-h-0 min-w-0">
        <div className="flex-1 overflow-auto p-8 flex items-start justify-center" style={{ cursor: activeTool === 'camera' || activeTool !== 'select' ? 'crosshair' : 'default' }}>
          <div className="bg-white shadow-2xl relative ring-1 ring-slate-300" style={{ width: CAD_WIDTH, height: CAD_HEIGHT, flexShrink: 0 }} onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={handlePointerUp} onPointerLeave={handlePointerUp}>
             <FloorPlanCanvasSvg sheet={activeSheet} showGrid={true} showFovCones={showFov} interactive={activeTool === 'select'} draftElement={draftElement} selectedId={selectedId} selectedKind={selectedKind} onMoveCamera={handleMoveCamera} onPointerDownArch={(e, el) => { if (activeTool === 'select') { setSelectedId(el.id); setSelectedKind('arch'); } }} onPointerDownCamera={(e, cam) => { if (activeTool === 'select') { setSelectedId(cam.id); setSelectedKind('camera'); } }} />
          </div>
        </div>
        {selectedId && activeTool === 'select' && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-slate-900 text-white px-4 py-2 rounded-full shadow-xl flex items-center gap-4 border border-slate-700">
             <span className="text-xs font-bold">تم تحديد عنصر</span>
             <button onClick={() => { if (selectedKind === 'arch') updateSheet({ ...activeSheet, elements: activeSheet.elements.filter(el => el.id !== selectedId) }); else if (selectedKind === 'camera') updateSheet({ ...activeSheet, cameras: activeSheet.cameras.filter(c => c.id !== selectedId) }, true); setSelectedId(null); setSelectedKind(null); }} className="text-red-400 hover:text-red-300 px-3 py-1 rounded text-xs font-bold flex items-center gap-1"><Trash2 className="w-3.5 h-3.5" /> حذف</button>
          </div>
        )}
      </div>
    </div>
  );
};