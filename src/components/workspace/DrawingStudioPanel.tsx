import React, { useState, useEffect, useRef } from 'react';
import { FloorPlanCanvasSvg, CAD_WIDTH, CAD_HEIGHT } from '../documents/FloorPlanCanvasSvg';
import { PlacedCamera, ProjectData, FloorPlanSheet, ArchElement, PlacedSymbolType } from '../../types/project';
import { 
  MousePointer2, Camera, Trash2, Square, DoorOpen, Maximize, Type, Minus, 
  LayoutGrid, MoveUpRight, Map, Plus, RotateCcw, RotateCw, Columns, Copy, Clipboard,
  Undo2, Redo2, Server, Monitor, Box, HardDrive, Rows
} from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

interface Props {
  project: ProjectData;
  onChange: (updater: (prev: ProjectData) => ProjectData) => void;
}

type ToolType = 'select' | 'wall' | 'dashed_wall' | 'room' | 'door' | 'window' | 'stairs' | 'lift' | 'parking' | 'column' | 'text' | 'camera' 
  | 'rack' | 'shelves' | 'monitor' | 'cabinet' | 'nvr';

const CAMERA_ICONS: { value: PlacedSymbolType, label: string }[] = [
  { value: 'WDR_DOME_4MP', label: 'WDR Dome 4MP' },
  { value: 'WDR_DOME_4MP_VF', label: 'WDR Dome 4MP VF' },
  { value: 'DOME_2MP', label: 'Dome 2MP' },
  { value: 'DOME_4MP', label: 'Dome 4MP' },
  { value: 'WDR_BULLET_4MP', label: 'WDR Bullet 4MP' },
  { value: 'WDR_BULLET_4MP_VF', label: 'WDR Bullet 4MP VF' },
  { value: 'BULLET_2MP', label: 'Bullet 2MP' },
  { value: 'BULLET_4MP', label: 'Bullet 4MP' },
  { value: 'BULLET_COLORVU_4MP', label: 'ColorVu Bullet 4MP' },
  { value: 'SYSTEM', label: 'System' },
];

export const DrawingStudioPanel: React.FC<Props> = ({ project, onChange }) => {
  const { tr } = useLanguage();
  const [activeSheetId, setActiveSheetId] = useState<string>(project.floorPlans[0]?.id || '');
  const [activeTool, setActiveTool] = useState<ToolType>('select');
  const [selectedModel, setSelectedModel] = useState<string>('');
  const [rotation, setRotation] = useState<number>(0);
  
  const draftRef = useRef<ArchElement | null>(null);
  const startRef = useRef<{x: number, y: number} | null>(null);
  const clipboardRef = useRef<ArchElement | null>(null);
  
  const [draftElement, setDraftElement] = useState<ArchElement | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedKind, setSelectedKind] = useState<'arch' | 'camera' | null>(null);

  const [showFov, setShowFov] = useState(false);
  const [activeLayerTab, setActiveLayerTab] = useState<'tools' | 'layers' | 'floors' | 'cameras'>('tools');

  const historyRef = useRef<FloorPlanSheet[][]>([JSON.parse(JSON.stringify(project.floorPlans))]);
  const [historyIndex, setHistoryIndex] = useState(0);

  const activeSheet = project.floorPlans.find(s => s.id === activeSheetId) || project.floorPlans[0];
  const uniqueModels = Array.from(new Set(project.cameras.map(c => c.model))).filter(Boolean);

  const selectedElement = selectedIds.length === 1 && selectedKind === 'arch' ? activeSheet?.elements?.find(e => e.id === selectedIds[0]) : null;
  const selectedCamera = selectedIds.length === 1 && selectedKind === 'camera' ? activeSheet?.cameras?.find(c => c.id === selectedIds[0]) : null;

  const getPlacedCount = (model: string) => project.floorPlans.reduce((sum, sheet) => sum + (sheet.cameras || []).filter(c => c.model === model).length, 0);
  const getTotalCount = (model: string) => project.cameras.filter(c => c.model === model).length;

  const renumberCameras = (plans: FloorPlanSheet[]) => {
    let counter = 1;
    return plans.map(sheet => ({
      ...sheet,
      cameras: (sheet.cameras || []).map(cam => {
        const updatedCam = { ...cam, label: counter.toString() };
        counter++;
        return updatedCam;
      })
    }));
  };

  const commitChange = (newPlans: FloorPlanSheet[]) => {
    const plansCopy = JSON.parse(JSON.stringify(newPlans));
    historyRef.current = historyRef.current.slice(0, historyIndex + 1);
    historyRef.current.push(plansCopy);
    setHistoryIndex(historyRef.current.length - 1);
    onChange(prev => ({ ...prev, floorPlans: newPlans }));
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      const prevIndex = historyIndex - 1;
      setHistoryIndex(prevIndex);
      const prevPlans = JSON.parse(JSON.stringify(historyRef.current[prevIndex]));
      onChange(prev => ({ ...prev, floorPlans: prevPlans }));
    }
  };

  const handleRedo = () => {
    if (historyIndex < historyRef.current.length - 1) {
      const nextIndex = historyIndex + 1;
      setHistoryIndex(nextIndex);
      const nextPlans = JSON.parse(JSON.stringify(historyRef.current[nextIndex]));
      onChange(prev => ({ ...prev, floorPlans: nextPlans }));
    }
  };

  const updateSelectedElement = (updates: any) => {
    if (selectedIds.length !== 1) return;
    const newPlans = project.floorPlans.map(s => {
      if (s.id !== activeSheet.id) return s;
      if (selectedKind === 'arch') {
        return { ...s, elements: (s.elements || []).map(el => el.id === selectedIds[0] ? { ...el, ...updates } : el) };
      } else {
        return { ...s, cameras: (s.cameras || []).map(c => c.id === selectedIds[0] ? { ...c, ...updates } : c) };
      }
    });
    commitChange(newPlans);
  };

  const handleCameraIconChange = (newIcon: PlacedSymbolType) => {
    if (!selectedCamera) return;
    const model = selectedCamera.model;
    if (!model) return;

    onChange(prev => {
      const newHardware = prev.cameras.map(c => c.model === model ? { ...c, cameraForm: newIcon as any } : c);
      const newPlans = prev.floorPlans.map(sheet => ({
        ...sheet,
        cameras: sheet.cameras.map(c => c.model === model ? { ...c, type: newIcon } : c)
      }));
      return { ...prev, cameras: newHardware, floorPlans: newPlans };
    });
    setTimeout(() => commitChange(project.floorPlans), 0);
  };

  const rotateSelected = (delta: number) => {
    if (selectedIds.length !== 1) return;
    if (selectedKind === 'camera') {
      const cam = activeSheet.cameras.find(c => c.id === selectedIds[0]);
      if (cam) updateSelectedElement({ rotation: ((cam.rotation || 0) + delta) % 360 });
    } else {
      const el = activeSheet.elements.find(e => e.id === selectedIds[0]);
      if (el) updateSelectedElement({ rotation: ((el.rotation || 0) + delta) % 360 });
    }
  };

  const deleteSelected = () => {
    if (selectedIds.length === 0) return;
    let newPlans = project.floorPlans.map(s => {
      if (s.id !== activeSheet.id) return s;
      return {
        ...s,
        elements: (s.elements || []).filter(el => !selectedIds.includes(el.id)),
        cameras: (s.cameras || []).filter(c => !selectedIds.includes(c.id))
      };
    });
    newPlans = renumberCameras(newPlans);
    commitChange(newPlans);
    setSelectedIds([]);
    setSelectedKind(null);
  };

  const copySelected = () => {
    if (selectedKind === 'arch' && selectedIds.length === 1) {
      const el = activeSheet.elements.find(e => e.id === selectedIds[0]);
      if (el) {
        clipboardRef.current = JSON.parse(JSON.stringify(el));
        const btn = document.getElementById('copy-btn');
        if (btn) { btn.classList.add('text-green-400'); setTimeout(() => btn.classList.remove('text-green-400'), 500); }
      }
    }
  };

  const pasteCopied = () => {
    if (!clipboardRef.current) return;
    const offset = 20;
    const newEl = JSON.parse(JSON.stringify(clipboardRef.current));
    newEl.id = `el-${Date.now()}`;
    newEl.x += offset;
    newEl.y += offset;
    if (newEl.x2 !== undefined) newEl.x2 += offset;
    if (newEl.y2 !== undefined) newEl.y2 += offset;

    const newPlans = project.floorPlans.map(s => s.id === activeSheet.id ? { ...s, elements: [...(s.elements||[]), newEl] } : s);
    commitChange(newPlans);
    setSelectedIds([newEl.id]);
    setSelectedKind('arch');
  };

  const moveSelectedByArrow = (dx: number, dy: number) => {
    if (selectedIds.length === 0) return;
    const newPlans = project.floorPlans.map(s => {
      if (s.id !== activeSheet.id) return s;
      return {
        ...s,
        elements: (s.elements || []).map(el => selectedIds.includes(el.id) ? { ...el, x: el.x + dx, y: el.y + dy } : el),
        cameras: (s.cameras || []).map(cam => selectedIds.includes(cam.id) ? { ...cam, x: cam.x + (dx / CAD_WIDTH) * 100, y: cam.y + (dy / CAD_HEIGHT) * 100 } : cam)
      };
    });
    commitChange(newPlans);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedIds.length > 0) {
        e.preventDefault(); deleteSelected();
      }
      if (e.key === 'ArrowUp') { e.preventDefault(); moveSelectedByArrow(0, -2); }
      if (e.key === 'ArrowDown') { e.preventDefault(); moveSelectedByArrow(0, 2); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); moveSelectedByArrow(-2, 0); }
      if (e.key === 'ArrowRight') { e.preventDefault(); moveSelectedByArrow(2, 0); }

      if (e.ctrlKey || e.metaKey) {
        if (e.key.toLowerCase() === 'c') copySelected();
        if (e.key.toLowerCase() === 'v') { e.preventDefault(); pasteCopied(); }
        if (e.key.toLowerCase() === 'z') { e.preventDefault(); handleUndo(); }
        if (e.key.toLowerCase() === 'y') { e.preventDefault(); handleRedo(); }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedIds, selectedKind, activeSheet, historyIndex]);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!activeSheet) return;
    
    if (activeTool === 'select' && e.target === e.currentTarget) {
      setSelectedIds([]);
      setSelectedKind(null);
    }

    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * CAD_WIDTH;
    const y = ((e.clientY - rect.top) / rect.height) * CAD_HEIGHT;

    if (activeTool === 'camera') {
      if (!selectedModel) return alert(tr('يرجى اختيار موديل الكاميرا أولاً.', 'Please select a camera model first.'));
      const placed = getPlacedCount(selectedModel); const total = getTotalCount(selectedModel);
      if (placed >= total) return alert(tr(`لقد قمت بتوزيع جميع كاميرات الموديل (${selectedModel}).`, `All cameras of model (${selectedModel}) are placed.`));
      const placedSerials = project.floorPlans.flatMap(fp => (fp.cameras || []).map(c => c.serialNumber));
      const availableCamera = project.cameras.find(c => c.model === selectedModel && !placedSerials.includes(c.serialNumber));
      if (!availableCamera) return alert(tr('حدث خطأ: لم يتم العثور على كاميرا متاحة.', 'Error: No available camera found.'));
      
      const newCamera: PlacedCamera = { 
        id: `cam-${Date.now()}`, x: (x / CAD_WIDTH) * 100, y: (y / CAD_HEIGHT) * 100, 
        type: availableCamera.cameraForm || 'WDR_DOME_4MP', rotation: rotation, label: '', 
        model: selectedModel, serialNumber: availableCamera.serialNumber, color: '#0f172a'
      };
      
      let newPlans = project.floorPlans.map(s => s.id === activeSheet.id ? { ...s, cameras: [...(s.cameras || []), newCamera] } : s);
      newPlans = renumberCameras(newPlans);
      commitChange(newPlans);
      return;
    }

    if (activeTool !== 'select') {
      startRef.current = { x, y };
      const base = { id: `el-${Date.now()}`, x, y, x2: x, y2: y, width: 0, height: 0, color: '#0f172a' };
      
      let el: ArchElement;
      if (activeTool === 'wall') el = { ...base, type: 'wall', thickness: 6 };
      else if (activeTool === 'dashed_wall') el = { ...base, type: 'dashed_wall', thickness: 4 };
      else if (activeTool === 'room') el = { ...base, type: 'room', thickness: 3 };
      else if (activeTool === 'door') el = { ...base, type: 'door', width: 40, rotation: 0 };
      else if (activeTool === 'window') el = { ...base, type: 'window', width: 60, rotation: 0 };
      else if (activeTool === 'stairs') el = { ...base, type: 'stairs', width: 70, height: 95 };
      else if (activeTool === 'lift') el = { ...base, type: 'lift', width: 48, height: 52 };
      else if (activeTool === 'parking') el = { ...base, type: 'parking', width: 52, height: 85 };
      else if (activeTool === 'column') el = { ...base, type: 'column', width: 18, height: 18 };
      else if (activeTool === 'rack') el = { ...base, type: 'rack', width: 60, height: 100, rotation: 0 };
      else if (activeTool === 'shelves') el = { ...base, type: 'shelves', width: 80, height: 120, rotation: 0 };
      else if (activeTool === 'monitor') el = { ...base, type: 'monitor', width: 50, height: 40, rotation: 0 };
      else if (activeTool === 'cabinet') el = { ...base, type: 'cabinet', width: 70, height: 90, rotation: 0 };
      else if (activeTool === 'nvr') el = { ...base, type: 'nvr', width: 45, height: 30, rotation: 0 };
      else el = { ...base, type: 'label', label: 'NEW TEXT' };

      draftRef.current = el;
      setDraftElement(el);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!draftRef.current || !startRef.current) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * CAD_WIDTH;
    const y = ((e.clientY - rect.top) / rect.height) * CAD_HEIGHT;
    
    const draft = draftRef.current;
    if (draft.type === 'wall' || draft.type === 'dashed_wall') {
      const dx = x - startRef.current.x;
      const dy = y - startRef.current.y;
      
      let snapX = x;
      let snapY = y;

      // خوارزمية المحاذاة الذكية (Auto-Snap)
      if (e.shiftKey) {
        // محاذاة قسرية للزوايا (45 درجة) عند الضغط على Shift
        const angle = Math.atan2(dy, dx);
        const snapAngle = Math.round(angle / (Math.PI / 4)) * (Math.PI / 4);
        const distance = Math.sqrt(dx*dx + dy*dy);
        snapX = startRef.current.x + Math.cos(snapAngle) * distance;
        snapY = startRef.current.y + Math.sin(snapAngle) * distance;
      } else {
        const absDx = Math.abs(dx);
        const absDy = Math.abs(dy);

        // إذا كان السحب رأسياً بشكل أساسي (dy أكبر بكثير من dx)
        if (absDy > absDx * 1.5) {
          snapX = startRef.current.x;
        } 
        // إذا كان السحب أفقياً بشكل أساسي (dx أكبر بكثير من dy)
        else if (absDx > absDy * 1.5) {
          snapY = startRef.current.y;
        }
      }
      
      draft.x2 = snapX; draft.y2 = snapY;
    } else if (['room', 'stairs', 'lift', 'parking', 'column'].includes(draft.type)) {
      draft.x = Math.min(startRef.current.x, x); 
      draft.y = Math.min(startRef.current.y, y);
      draft.width = Math.abs(x - startRef.current.x); 
      draft.height = Math.abs(y - startRef.current.y);
    }
    setDraftElement({ ...draft }); 
  };

  const handlePointerUp = () => {
    if (draftRef.current) {
      const finalElement = { ...draftRef.current };
      if ((finalElement.type === 'wall' || finalElement.type === 'dashed_wall') && Math.abs((finalElement.x2 || 0) - finalElement.x) < 10) finalElement.x2 = finalElement.x + 100;
      if (finalElement.type === 'room' && (finalElement.width! < 10 || finalElement.height! < 10)) { finalElement.width = 100; finalElement.height = 100; }
      
      const newPlans = project.floorPlans.map(s => s.id === activeSheet.id ? { ...s, elements: [...(s.elements || []), finalElement] } : s);
      commitChange(newPlans);
    }
    draftRef.current = null;
    startRef.current = null;
    setDraftElement(null);
  };

  const handleMoveArch = (id: string, newX: number, newY: number) => {
    onChange(prev => ({
      ...prev,
      floorPlans: prev.floorPlans.map(s => {
        if (s.id !== activeSheet.id) return s;
        return { ...s, elements: (s.elements || []).map(el => el.id === id ? { ...el, x: newX, y: newY } : el) };
      })
    }));
  };

  const handleResizeArch = (id: string, newW: number, newH: number) => {
    onChange(prev => ({
      ...prev,
      floorPlans: prev.floorPlans.map(s => {
        if (s.id !== activeSheet.id) return s;
        return { ...s, elements: (s.elements || []).map(el => el.id === id ? { ...el, width: newW, height: newH } : el) };
      })
    }));
  };

  const handleWallHandleDrag = (e: React.PointerEvent, el: ArchElement, handle: 'start'|'end') => {
    e.stopPropagation();
    const startX = e.clientX; const startY = e.clientY;
    const initialX = el.x; const initialY = el.y; const initialX2 = el.x2; const initialY2 = el.y2;
    const container = e.currentTarget.closest('.relative') as HTMLElement;
    if (!container) return;
    const rect = container.getBoundingClientRect();

    const onMouseMove = (moveEvent: MouseEvent) => {
      const dx = ((moveEvent.clientX - startX) / rect.width) * CAD_WIDTH;
      const dy = ((moveEvent.clientY - startY) / rect.height) * CAD_HEIGHT;
      
      const newEl = { ...el };
      if (handle === 'start') {
        newEl.x = initialX + dx; newEl.y = initialY + dy;
      } else {
        newEl.x2 = (initialX2 || initialX) + dx; newEl.y2 = (initialY2 || initialY) + dy;
      }
      
      const targetX = handle === 'start' ? newEl.x : newEl.x2!;
      const targetY = handle === 'start' ? newEl.y : newEl.y2!;
      const otherX = handle === 'start' ? newEl.x2 : newEl.x;
      const otherY = handle === 'start' ? newEl.y2 : newEl.y;

      if (otherX !== undefined && otherY !== undefined) {
        const ddx = Math.abs(targetX - otherX);
        const ddy = Math.abs(targetY - otherY);
        
        // محاذاة المقبض أثناء السحب أيضاً
        if (ddy > ddx * 1.5) { // سحب رأسي
          if (handle === 'start') newEl.x = otherX;
          else newEl.x2 = otherX;
        } else if (ddx > ddy * 1.5) { // سحب أفقي
          if (handle === 'start') newEl.y = otherY;
          else newEl.y2 = otherY;
        }
      }

      onChange(prev => ({
        ...prev,
        floorPlans: prev.floorPlans.map(s => s.id === activeSheet.id ? { ...s, elements: (s.elements||[]).map(item => item.id === el.id ? newEl : item) } : s)
      }));
    };

    const onMouseUp = () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      commitChange(project.floorPlans);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  if (!activeSheet) return <div className="p-8 text-center text-slate-500">{tr('لا توجد مخططات مضافة.', 'No plans added.')}</div>;

  return (
    <div className="flex flex-col lg:flex-row h-[calc(100vh-140px)] min-h-[600px] border border-slate-200 rounded-xl overflow-hidden bg-slate-100 shadow-sm font-sans relative">
      <div className="w-full lg:w-72 bg-[#1e293b] text-slate-300 flex flex-col shrink-0">
        <div className="flex border-b border-slate-700 bg-slate-800">
          {['tools', 'layers', 'floors', 'cameras'].map(tab => (
            <button key={tab} onClick={() => setActiveLayerTab(tab as any)} className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider ${activeLayerTab === tab ? 'text-white bg-slate-700 border-b-2 border-blue-500' : 'hover:bg-slate-700 text-slate-400'}`}>
              {tab === 'tools' ? tr('أدوات', 'Tools') : tab === 'layers' ? tr('طبقات', 'Layers') : tab === 'floors' ? tr('طوابق', 'Floors') : tr('كاميرات', 'Cameras')}
            </button>
          ))}
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {activeLayerTab === 'tools' && (
            <div className="space-y-4">
              <h3 className="text-xs font-bold text-slate-400 uppercase">{tr('أدوات الرسم', 'Drawing Tools')}</h3>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => setActiveTool('select')} className={`flex flex-col items-center justify-center p-3 rounded-lg border ${activeTool === 'select' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-800 border-slate-700'}`}><MousePointer2 className="w-5 h-5 mb-1" /> <span className="text-[10px]">{tr('تحديد', 'Select')}</span></button>
                <button onClick={() => setActiveTool('wall')} className={`flex flex-col items-center justify-center p-3 rounded-lg border ${activeTool === 'wall' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-800 border-slate-700'}`}><Minus className="w-5 h-5 mb-1" /> <span className="text-[10px]">{tr('جدار', 'Wall')}</span></button>
                <button onClick={() => setActiveTool('dashed_wall')} className={`flex flex-col items-center justify-center p-3 rounded-lg border ${activeTool === 'dashed_wall' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-800 border-slate-700'}`}><Columns className="w-5 h-5 mb-1" /> <span className="text-[10px]">{tr('جدار متقطع', 'Dashed Wall')}</span></button>
                <button onClick={() => setActiveTool('room')} className={`flex flex-col items-center justify-center p-3 rounded-lg border ${activeTool === 'room' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-800 border-slate-700'}`}><Square className="w-5 h-5 mb-1" /> <span className="text-[10px]">{tr('غرفة', 'Room')}</span></button>
                <button onClick={() => setActiveTool('door')} className={`flex flex-col items-center justify-center p-3 rounded-lg border ${activeTool === 'door' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-800 border-slate-700'}`}><DoorOpen className="w-5 h-5 mb-1" /> <span className="text-[10px]">{tr('باب', 'Door')}</span></button>
                <button onClick={() => setActiveTool('window')} className={`flex flex-col items-center justify-center p-3 rounded-lg border ${activeTool === 'window' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-800 border-slate-700'}`}><Maximize className="w-5 h-5 mb-1" /> <span className="text-[10px]">{tr('نافذة', 'Window')}</span></button>
                <button onClick={() => setActiveTool('stairs')} className={`flex flex-col items-center justify-center p-3 rounded-lg border ${activeTool === 'stairs' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-800 border-slate-700'}`}><LayoutGrid className="w-5 h-5 mb-1" /> <span className="text-[10px]">{tr('درج', 'Stairs')}</span></button>
                <button onClick={() => setActiveTool('lift')} className={`flex flex-col items-center justify-center p-3 rounded-lg border ${activeTool === 'lift' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-800 border-slate-700'}`}><MoveUpRight className="w-5 h-5 mb-1" /> <span className="text-[10px]">{tr('مصعد', 'Lift')}</span></button>
                <button onClick={() => setActiveTool('parking')} className={`flex flex-col items-center justify-center p-3 rounded-lg border ${activeTool === 'parking' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-800 border-slate-700'}`}><Map className="w-5 h-5 mb-1" /> <span className="text-[10px]">{tr('مواقف', 'Parking')}</span></button>
                <button onClick={() => setActiveTool('column')} className={`flex flex-col items-center justify-center p-3 rounded-lg border ${activeTool === 'column' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-800 border-slate-700'}`}><div className="w-4 h-4 bg-current mb-1" /> <span className="text-[10px]">{tr('عمود', 'Column')}</span></button>
                <button onClick={() => setActiveTool('text')} className={`flex flex-col items-center justify-center p-3 rounded-lg border ${activeTool === 'text' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-800 border-slate-700'}`}><Type className="w-5 h-5 mb-1" /> <span className="text-[10px]">{tr('نص', 'Text')}</span></button>
              </div>
              
              <h3 className="text-xs font-bold text-slate-400 uppercase mt-4">{tr('الأجهزة والمعدات', 'Equipment')}</h3>
              <div className="grid grid-cols-2 gap-2">
                <button onClick={() => setActiveTool('rack')} className={`flex flex-col items-center justify-center p-3 rounded-lg border ${activeTool === 'rack' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-800 border-slate-700'}`}><Server className="w-5 h-5 mb-1" /> <span className="text-[10px]">Rack</span></button>
                <button onClick={() => setActiveTool('shelves')} className={`flex flex-col items-center justify-center p-3 rounded-lg border ${activeTool === 'shelves' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-800 border-slate-700'}`}><Rows className="w-5 h-5 mb-1" /> <span className="text-[10px]">{tr('أرفف', 'Shelves')}</span></button>
                <button onClick={() => setActiveTool('monitor')} className={`flex flex-col items-center justify-center p-3 rounded-lg border ${activeTool === 'monitor' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-800 border-slate-700'}`}><Monitor className="w-5 h-5 mb-1" /> <span className="text-[10px]">{tr('شاشة', 'Monitor')}</span></button>
                <button onClick={() => setActiveTool('cabinet')} className={`flex flex-col items-center justify-center p-3 rounded-lg border ${activeTool === 'cabinet' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-800 border-slate-700'}`}><Box className="w-5 h-5 mb-1" /> <span className="text-[10px]">{tr('كبينة', 'Cabinet')}</span></button>
                <button onClick={() => setActiveTool('nvr')} className={`flex flex-col items-center justify-center p-3 rounded-lg border ${activeTool === 'nvr' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-800 border-slate-700'}`}><HardDrive className="w-5 h-5 mb-1" /> <span className="text-[10px]">NVR</span></button>
              </div>
            </div>
          )}
          {activeLayerTab === 'layers' && (
            <div className="space-y-2">
              <h3 className="text-xs font-bold text-slate-400 uppercase mb-4">{tr('الطبقات', 'Layers')}</h3>
              {['walls', 'openings', 'cameras', 'texts', 'notes', 'background'].map((layer) => {
                const labelMap: any = { walls: tr('الجدران', 'Walls'), openings: tr('الفتحات', 'Openings'), cameras: tr('الكاميرات', 'Cameras'), texts: tr('النصوص', 'Texts'), notes: tr('الملاحظات', 'Notes'), background: tr('الخلفية', 'Background') };
                return (
                  <label key={layer} className="flex items-center justify-between p-3 bg-slate-800 rounded-lg border border-slate-700 cursor-pointer"><span className="text-xs font-semibold">{labelMap[layer]}</span><input type="checkbox" checked={activeSheet.layerVisibility?.[layer as keyof any] !== false} onChange={() => {
                    const current = activeSheet.layerVisibility || {};
                    commitChange(project.floorPlans.map(s => s.id === activeSheet.id ? { ...s, layerVisibility: { ...current, [layer]: !current[layer] } } : s));
                  }} className="w-4 h-4 accent-blue-500" /></label>
                );
              })}
            </div>
          )}
          {activeLayerTab === 'floors' && (
             <div className="space-y-4">
               <div className="flex items-center justify-between mb-2"><h3 className="text-xs font-bold text-slate-400 uppercase">{tr('الطوابق', 'Floors')}</h3><button onClick={() => {
                  const newSheet = { id: `sheet-${Date.now()}`, floorTitle: `FLOOR ${project.floorPlans.length + 1}`, scale: 'NTS', drawingDate: new Date().toLocaleDateString('en-GB'), elements: [], cameras: [] };
                  let newPlans = [...project.floorPlans, newSheet];
                  newPlans = renumberCameras(newPlans);
                  commitChange(newPlans);
                  setActiveSheetId(newSheet.id);
               }} className="text-blue-400 p-1 bg-slate-700 rounded"><Plus className="w-4 h-4" /></button></div>
               <div className="space-y-2">
                 {project.floorPlans.map((sheet) => (
                   <div key={sheet.id} className={`flex items-center justify-between p-2 rounded-lg border ${activeSheetId === sheet.id ? 'bg-blue-600/20 border-blue-500' : 'bg-slate-800 border-slate-700'}`}>
                     <input type="text" value={sheet.floorTitle} onChange={(e) => { onChange(prev => ({ ...prev, floorPlans: prev.floorPlans.map(s => s.id === sheet.id ? { ...s, floorTitle: e.target.value } : s) })); }} onBlur={() => commitChange(project.floorPlans)} onClick={() => setActiveSheetId(sheet.id)} className={`bg-transparent text-xs font-semibold w-32 outline-none focus:border-b border-blue-400 ${activeSheetId === sheet.id ? 'text-white' : 'text-slate-300'}`} />
                     {project.floorPlans.length > 1 && (<button onClick={(e) => { e.stopPropagation(); const nextPlans = project.floorPlans.filter(s => s.id !== sheet.id); const renumbered = renumberCameras(nextPlans); commitChange(renumbered); if(activeSheetId === sheet.id) setActiveSheetId(project.floorPlans.find(s=>s.id!==sheet.id)!.id); }} className="text-slate-500 hover:text-red-400"><Trash2 className="w-3.5 h-3.5" /></button>)}
                   </div>
                 ))}
               </div>
             </div>
          )}
          {activeLayerTab === 'cameras' && (
            <div className="space-y-4">
              <h3 className="text-xs font-bold text-slate-400 uppercase">{tr('الكاميرات', 'Cameras')}</h3>
              <div className="flex items-center justify-between p-2 bg-slate-800 rounded-lg mb-4"><span className="text-xs font-semibold">{tr('إظهار التغطية', 'Show Coverage')}</span><input type="checkbox" checked={showFov} onChange={(e) => setShowFov(e.target.checked)} className="w-4 h-4 accent-blue-500" /></div>
              <div className="space-y-2 mb-4"><label className="text-xs font-semibold text-slate-400">{tr('الزاوية', 'Angle')}</label><input type="range" min="0" max="360" step="15" value={rotation} onChange={e => { setRotation(parseInt(e.target.value)); if(selectedKind === 'camera' && selectedIds.length === 1) updateSelectedElement({rotation: parseInt(e.target.value)}); }} className="w-full accent-blue-500" /></div>
              {uniqueModels.map(model => {
                const placed = getPlacedCount(model); const total = getTotalCount(model); const remaining = total - placed;
                return (<button key={model} onClick={() => { setActiveTool('camera'); setSelectedModel(model); }} disabled={remaining <= 0} className={`w-full flex items-center justify-between p-2 mb-2 text-sm rounded border ${selectedModel === model && activeTool === 'camera' ? 'bg-blue-600 border-blue-500 text-white' : 'bg-slate-800 border-slate-700'}`}><div className="flex items-center gap-2"><Camera className="w-4 h-4" /><span className="font-mono text-xs truncate max-w-[120px]" dir="ltr">{model}</span></div><span className={`text-[10px] px-1.5 py-0.5 rounded bg-slate-700`}>{remaining} / {total}</span></button>);
              })}
            </div>
          )}
        </div>
      </div>

      <div className="flex-1 relative flex flex-col bg-slate-200 min-h-0 min-w-0">
        <div className="absolute top-4 left-4 z-10 flex gap-2 bg-white p-1.5 rounded-lg shadow-md border border-slate-200">
           <button onClick={handleUndo} disabled={historyIndex <= 0} className={`p-1.5 rounded ${historyIndex > 0 ? 'hover:bg-slate-100 text-slate-700' : 'text-slate-300 cursor-not-allowed'}`} title={tr('تراجع', 'Undo')}><Undo2 className="w-4 h-4"/></button>
           <button onClick={handleRedo} disabled={historyIndex >= historyRef.current.length - 1} className={`p-1.5 rounded ${historyIndex < historyRef.current.length - 1 ? 'hover:bg-slate-100 text-slate-700' : 'text-slate-300 cursor-not-allowed'}`} title={tr('إعادة', 'Redo')}><Redo2 className="w-4 h-4"/></button>
        </div>

        <div className="flex-1 overflow-auto p-8 flex items-start justify-center mt-12" style={{ cursor: activeTool === 'camera' || activeTool !== 'select' ? 'crosshair' : 'default' }}>
          <div className="bg-white shadow-2xl relative ring-1 ring-slate-300" style={{ width: CAD_WIDTH, height: CAD_HEIGHT, flexShrink: 0 }} onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={handlePointerUp} onPointerLeave={handlePointerUp}>
             <FloorPlanCanvasSvg 
                sheet={activeSheet} 
                showGrid={true} 
                showFovCones={showFov} 
                interactive={activeTool === 'select'} 
                draftElement={draftElement} 
                selectedIds={selectedIds} 
                onMoveCamera={(id, x, y) => {
                  onChange(prev => ({ ...prev, floorPlans: prev.floorPlans.map(s => s.id === activeSheet.id ? { ...s, cameras: (s.cameras || []).map(c => c.id === id ? { ...c, x, y } : c) } : s) }));
                }} 
                onMoveArch={handleMoveArch}
                onResizeArchMove={handleResizeArch}
                onPointerDownWallHandle={handleWallHandleDrag}
                onPointerDownArch={(e, el) => { 
                  if (activeTool === 'select') { 
                    if (e.shiftKey) {
                      setSelectedIds(prev => prev.includes(el.id) ? prev.filter(id => id !== el.id) : [...prev, el.id]);
                    } else {
                      if (!selectedIds.includes(el.id)) setSelectedIds([el.id]);
                    }
                    setSelectedKind('arch'); setRotation(el.rotation || 0); 
                  } 
                }} 
                onPointerDownCamera={(e, cam) => { 
                  if (activeTool === 'select') { 
                    if (e.shiftKey) {
                      setSelectedIds(prev => prev.includes(cam.id) ? prev.filter(id => id !== cam.id) : [...prev, cam.id]);
                    } else {
                      if (!selectedIds.includes(cam.id)) setSelectedIds([cam.id]);
                    }
                    setSelectedKind('camera'); setRotation(cam.rotation || 0); 
                  } 
                }} 
              />
          </div>
        </div>
        
        {selectedIds.length > 0 && activeTool === 'select' && (
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-slate-900 text-white px-4 py-2 rounded-xl shadow-xl flex items-center gap-3 border border-slate-700 whitespace-nowrap z-20">
             <span className="text-xs font-bold text-slate-300">
                {selectedIds.length > 1 ? tr(`تم تحديد ${selectedIds.length} عناصر`, `${selectedIds.length} elements selected`) : (selectedKind === 'camera' ? tr(`كاميرا #${selectedCamera?.label}`, `Camera #${selectedCamera?.label}`) : tr('تم تحديد عنصر', 'Element selected'))}
             </span>
             
             {selectedIds.length === 1 && selectedKind === 'arch' && ['room', 'stairs', 'lift', 'parking', 'column', 'rack', 'shelves', 'monitor', 'cabinet', 'nvr'].includes(selectedElement?.type || '') && (
                <div className="flex items-center gap-2 border-x border-slate-700 px-3">
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] text-slate-400">{tr('العرض', 'Width')}</span>
                    <input type="number" className="w-12 bg-slate-800 text-white text-xs px-1 py-0.5 rounded" value={Math.round(selectedElement?.width || 0)} onChange={(e) => updateSelectedElement({ width: parseInt(e.target.value) || 0 })} />
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-[10px] text-slate-400">{tr('الطول', 'Height')}</span>
                    <input type="number" className="w-12 bg-slate-800 text-white text-xs px-1 py-0.5 rounded" value={Math.round(selectedElement?.height || 0)} onChange={(e) => updateSelectedElement({ height: parseInt(e.target.value) || 0 })} />
                  </div>
                </div>
             )}

             {selectedIds.length === 1 && selectedKind === 'arch' && (selectedElement?.type === 'label' || selectedElement?.type === 'title') && (
                <div className="flex items-center gap-2 border-x border-slate-700 px-3">
                   <span className="text-[10px] text-slate-400">{tr('النص', 'Text')}</span>
                   <input type="text" className="bg-slate-800 text-white text-xs px-2 py-0.5 rounded w-48" value={selectedElement.label || ''} onChange={(e) => updateSelectedElement({ label: e.target.value })} />
                </div>
             )}

             {selectedIds.length === 1 && selectedKind === 'camera' && (
                <div className="flex items-center gap-2 border-x border-slate-700 px-3">
                   <span className="text-[10px] text-slate-400">{tr('الأيقونة', 'Icon')}</span>
                   <select value={selectedCamera?.type} onChange={(e) => handleCameraIconChange(e.target.value as PlacedSymbolType)} className="bg-slate-800 text-white text-xs px-1 py-0.5 rounded outline-none">
                      {CAMERA_ICONS.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                   </select>
                </div>
             )}

             {selectedIds.length === 1 && (
                <div className="flex items-center gap-2 border-x border-slate-700 px-3">
                   <span className="text-[10px] text-slate-400">{tr('اللون', 'Color')}</span>
                   <input type="color" value={(selectedKind === 'camera' ? selectedCamera?.color : selectedElement?.color) || '#0f172a'} onChange={(e) => {
                     if (selectedKind === 'camera') {
                       onChange(prev => ({
                         ...prev,
                         floorPlans: prev.floorPlans.map(s => ({ ...s, cameras: s.cameras.map(c => c.model === selectedCamera?.model ? { ...c, color: e.target.value } : c) }))
                       }));
                     } else {
                       updateSelectedElement({ color: e.target.value });
                     }
                   }} className="w-6 h-6 p-0 border-0 rounded cursor-pointer bg-transparent" />
                </div>
             )}

             {selectedIds.length === 1 && (
               <div className="flex items-center gap-1 border-x border-slate-700 px-3">
                  <span className="text-[10px] text-slate-400">{tr('تدوير', 'Rotate')}</span>
                  <button onClick={() => rotateSelected(-15)} className="p-1 hover:bg-slate-700 rounded" title={tr('تدوير لليسار', 'Rotate Left')}><RotateCcw className="w-4 h-4 text-blue-400"/></button>
                  <button onClick={() => rotateSelected(15)} className="p-1 hover:bg-slate-700 rounded" title={tr('تدوير لليمين', 'Rotate Right')}><RotateCw className="w-4 h-4 text-blue-400"/></button>
               </div>
             )}

             {selectedIds.length === 1 && selectedKind === 'arch' && (
               <div className="flex items-center gap-1 border-x border-slate-700 px-3">
                 <button id="copy-btn" onClick={copySelected} className="p-1 hover:bg-slate-700 rounded text-slate-300 transition-colors" title={tr('نسخ', 'Copy')}><Copy className="w-4 h-4"/></button>
                 <button onClick={pasteCopied} className="p-1 hover:bg-slate-700 rounded text-slate-300" title={tr('لصق', 'Paste')}><Clipboard className="w-4 h-4"/></button>
               </div>
             )}

             <button onClick={deleteSelected} className="text-red-400 hover:text-red-300 px-3 py-1 rounded hover:bg-slate-800 text-xs font-bold flex items-center gap-1 ml-2">
               <Trash2 className="w-3.5 h-3.5" /> {tr('حذف', 'Delete')}
             </button>
          </div>
        )}
      </div>
    </div>
  );
};