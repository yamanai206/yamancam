import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  Bold,
  Camera,
  Car,
  Columns3,
  Copy,
  DoorOpen,
  Eraser,
  Eye,
  EyeOff,
  Grid,
  GripVertical,
  Hand,
  Heading,
  ImagePlus,
  Layers,
  Lock,
  Maximize2,
  Minus,
  MousePointer2,
  Plus,
  Redo2,
  RotateCw,
  Square,
  StickyNote,
  Trash2,
  Type as TypeIcon,
  Undo2,
  Unlock,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  ArchElement,
  ArchElementType,
  DrawingLayerKey,
  FloorPlanSheet,
  LayerVisibility,
  PlacedCamera,
  PlacedSymbolType,
  ProjectData,
} from '../../types/project';
import { LEGEND_DEFINITIONS } from '../../data/defaultProject';
import {
  createGroundFloorPreset,
  createRoofPreset,
  createTypicalFloorPreset,
} from '../../data/floorPlanTemplates';
import { CameraLegendSymbolSvg } from '../documents/DocumentAssets';
import { getFloorLegendCounts } from '../documents/DrawingSheetDoc';
import {
  CAD_HEIGHT,
  CAD_WIDTH,
  DEFAULT_LAYER_VISIBILITY,
  FloorPlanCanvasSvg,
  getArchElementLayer,
} from '../documents/FloorPlanCanvasSvg';
import { useLanguage } from '../../i18n/LanguageContext';

interface Props {
  project: ProjectData;
  onChange: (updater: (prev: ProjectData) => ProjectData) => void;
}

type StudioTool =
  | { kind: 'select' }
  | { kind: 'pan' }
  | { kind: 'arch'; type: ArchElementType }
  | { kind: 'camera'; type: PlacedSymbolType };

type DragState =
  | {
      mode: 'pan';
      startClientX: number;
      startClientY: number;
      startScrollLeft: number;
      startScrollTop: number;
    }
  | {
      mode: 'draw';
      type: 'wall' | 'room' | 'arrow';
      startX: number;
      startY: number;
    }
  | {
      mode: 'move_arch';
      id: string;
      offsetX: number;
      offsetY: number;
      origX: number;
      origY: number;
      origX2?: number;
      origY2?: number;
    }
  | {
      mode: 'handle_arch';
      id: string;
      handle: 'start' | 'end';
    }
  | {
      mode: 'move_camera';
      id: string;
    };

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 4;
const ZOOM_STEP = 0.25;

const ARCH_TOOLS: Array<{
  type: ArchElementType;
  label: string;
  hint: string;
  icon: React.ReactNode;
}> = [
  { type: 'wall', label: 'جدار (Wall)', hint: 'اسحب لرسم جدار مستقيم', icon: <Minus className="w-4 h-4" /> },
  { type: 'room', label: 'غرفة (Room)', hint: 'اسحب لرسم غرفة مغلقة', icon: <Square className="w-4 h-4" /> },
  { type: 'door', label: 'باب (Door)', hint: 'انقر لوضع باب بقوس فتح', icon: <DoorOpen className="w-4 h-4" /> },
  { type: 'window', label: 'نافذة (Window)', hint: 'انقر لوضع نافذة على الجدار', icon: <Columns3 className="w-4 h-4" /> },
  { type: 'stairs', label: 'درج / سلم (Stairs)', hint: 'انقر لوضع سلم بدرجات وسهم', icon: <Layers className="w-4 h-4" /> },
  { type: 'lift', label: 'مصعد (Lift)', hint: 'انقر لوضع بئر مصعد', icon: <Square className="w-4 h-4" /> },
  { type: 'parking', label: 'موقف سيارة', hint: 'انقر لوضع موقف ومخطط سيارة', icon: <Car className="w-4 h-4" /> },
  { type: 'column', label: 'عمود إنشائي', hint: 'انقر لوضع عمود خرساني', icon: <Square className="w-3.5 h-3.5 fill-current" /> },
  { type: 'title', label: 'عنوان رئيسي (Title)', hint: 'اكتب العنوان بالأعلى ثم انقر على المخطط لوضعه بإطار واضح', icon: <Heading className="w-4 h-4" /> },
  { type: 'label', label: 'كتابة / نص حر (Text)', hint: 'اكتب النص بالأعلى ثم انقر على المخطط — انقر مرتين على أي نص لتعديله', icon: <TypeIcon className="w-4 h-4" /> },
  { type: 'arrow', label: 'سهم إشارة', hint: 'اسحب لرسم سهم توجيه أحمر', icon: <ArrowUpRight className="w-4 h-4" /> },
];

const TEXT_COLOR_SWATCHES = [
  { hex: '#0f172a', name: 'أسود' },
  { hex: '#dc2626', name: 'أحمر' },
  { hex: '#1d4ed8', name: 'أزرق' },
  { hex: '#15803d', name: 'أخضر' },
  { hex: '#b45309', name: 'كهرماني' },
  { hex: '#475569', name: 'رمادي' },
];

const QUICK_LABEL_PRESETS = [
  'MAIN ENTRANCE',
  'EMERGENCY EXIT',
  'LOBBY',
  'CORRIDOR',
  'NVR / CCTV ROOM',
  'SECURITY ROOM',
  'PARKING',
  'OFFICE',
  'SHOP',
  'STORAGE',
  'مدخل رئيسي',
  'مخرج طوارئ',
];

type TextTemplateKind = 'project_title' | 'camera_note' | 'alert';

interface TextTemplateConfig {
  kind: TextTemplateKind;
  titleAr: string;
  descAr: string;
  archType: 'title' | 'label';
  defaultText: (facilityName: string) => string;
  defaultColor: string;
  defaultSize: number;
  bgColor: string;
  borderColor: string;
}

const TEXT_TEMPLATES: TextTemplateConfig[] = [
  {
    kind: 'project_title',
    titleAr: 'عنوان مشروع',
    descAr: 'عنوان رئيسي بارز بإطار هندسي',
    archType: 'title',
    defaultText: (facilityName) => facilityName?.trim() || 'عنوان المشروع',
    defaultColor: '#0f172a',
    defaultSize: 20,
    bgColor: '#ffffff',
    borderColor: '#0f172a',
  },
  {
    kind: 'camera_note',
    titleAr: 'ملاحظة كاميرا',
    descAr: 'تفاصيل تركيب أو زاوية كاميرا',
    archType: 'label',
    defaultText: () => 'ملاحظة كاميرا: ارتفاع 3.2م',
    defaultColor: '#1d4ed8',
    defaultSize: 13,
    bgColor: '#eff6ff',
    borderColor: '#1d4ed8',
  },
  {
    kind: 'alert',
    titleAr: 'تنبيه',
    descAr: 'تحذير أو ملاحظة أمان مهمة',
    archType: 'label',
    defaultText: () => 'تنبيه: منطقة مراقبة 24 ساعة',
    defaultColor: '#dc2626',
    defaultSize: 14,
    bgColor: '#fef2f2',
    borderColor: '#dc2626',
  },
];

const DRAG_TEXT_MIME = 'application/x-yamancam-text';

const LAYER_DEFINITIONS: Array<{
  key: DrawingLayerKey;
  labelAr: string;
  labelEn: string;
  descAr: string;
  descEn: string;
  accent: string;
}> = [
  {
    key: 'cameras',
    labelAr: 'الكاميرات والنظام',
    labelEn: 'Cameras & System',
    descAr: 'رموز الكاميرات، أرقامها، وموقع NVR',
    descEn: 'Camera icons, labels, FOV & NVR',
    accent: '#dc2626',
  },
  {
    key: 'walls',
    labelAr: 'الجدران والغرف',
    labelEn: 'Walls & Rooms',
    descAr: 'الجدران، الغرف المغلقة، والأعمدة',
    descEn: 'Walls, rooms & structural columns',
    accent: '#0f172a',
  },
  {
    key: 'openings',
    labelAr: 'الأبواب والدرج',
    labelEn: 'Doors, Stairs & Fixtures',
    descAr: 'الأبواب، النوافذ، الدرج، المصاعد والمواقف',
    descEn: 'Doors, windows, stairs, lifts & parking',
    accent: '#475569',
  },
  {
    key: 'texts',
    labelAr: 'النصوص والعناوين',
    labelEn: 'Titles & Texts',
    descAr: 'عناوين المخطط وتسميات الغرف',
    descEn: 'Project titles, free texts & room names',
    accent: '#1d4ed8',
  },
  {
    key: 'notes',
    labelAr: 'الملاحظات والتنبيهات',
    labelEn: 'Notes, Alerts & Arrows',
    descAr: 'ملاحظات الكاميرات، التنبيهات وأسهم الإشارة',
    descEn: 'Camera notes, alerts & direction arrows',
    accent: '#b45309',
  },
  {
    key: 'background',
    labelAr: 'صورة الخلفية',
    labelEn: 'Background Image',
    descAr: 'صورة المخطط المرفوعة للرسم فوقها',
    descEn: 'Uploaded reference floor plan image',
    accent: '#0284c7',
  },
];

export const DrawingStudioPanel: React.FC<Props> = ({ project, onChange }) => {
  const { tr, isEn } = useLanguage();
  const [activeSheetId, setActiveSheetId] = useState<string>(
    project.floorPlans[0]?.id || ''
  );
  const [tool, setTool] = useState<StudioTool>({ kind: 'select' });
  const [paletteTab, setPaletteTab] = useState<'arch' | 'cameras' | 'texts' | 'layers'>('arch');
  const [selected, setSelected] = useState<{ kind: 'arch' | 'camera'; id: string } | null>(null);
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [orthoSnap, setOrthoSnap] = useState(true);
  const [showGrid, setShowGrid] = useState(true);
  const [showFovCones, setShowFovCones] = useState(false);
  const [zoom, setZoom] = useState<number>(1);
  const [isSpacePanning, setIsSpacePanning] = useState(false);

  // Composer defaults for placing new titles & text annotations
  const [draftTextValue, setDraftTextValue] = useState('');
  const [draftTextColor, setDraftTextColor] = useState('#0f172a');
  const [draftTextSize, setDraftTextSize] = useState(14);
  const [draftTextBoxed, setDraftTextBoxed] = useState(true);
  const [inlineEditId, setInlineEditId] = useState<string | null>(null);

  // Sidebar Drag & Drop Text Builder state
  const [sidebarTextKind, setSidebarTextKind] = useState<TextTemplateKind>('project_title');
  const [sidebarTextContent, setSidebarTextContent] = useState('');
  const [sidebarTextColor, setSidebarTextColor] = useState('#0f172a');
  const [sidebarTextSize, setSidebarTextSize] = useState(20);
  const [isDragOverCanvas, setIsDragOverCanvas] = useState(false);

  const [dragState, setDragState] = useState<DragState | null>(null);
  const [draftElement, setDraftElement] = useState<ArchElement | null>(null);
  const [undoStack, setUndoStack] = useState<FloorPlanSheet[]>([]);
  const [redoStack, setRedoStack] = useState<FloorPlanSheet[]>([]);

  const viewportRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const inspectorTextRef = useRef<HTMLTextAreaElement>(null);

  const activeSheet =
    project.floorPlans.find((s) => s.id === activeSheetId) || project.floorPlans[0];

  const snapVal = useCallback(
    (v: number) => (snapToGrid ? Math.round(v / 10) * 10 : Math.round(v)),
    [snapToGrid]
  );

  const applyOrtho = useCallback(
    (x1: number, y1: number, rawX: number, rawY: number): [number, number] => {
      if (!orthoSnap) return [snapVal(rawX), snapVal(rawY)];
      const dx = rawX - x1;
      const dy = rawY - y1;
      const absDx = Math.abs(dx);
      const absDy = Math.abs(dy);
      // Snap to 0°, 90°, or 45° diagonals
      if (absDx > absDy * 2.2) return [snapVal(rawX), y1];
      if (absDy > absDx * 2.2) return [x1, snapVal(rawY)];
      const dist = snapVal(Math.max(absDx, absDy));
      return [x1 + Math.sign(dx) * dist, y1 + Math.sign(dy) * dist];
    },
    [orthoSnap, snapVal]
  );

  const clientToCad = useCallback((clientX: number, clientY: number): [number, number] => {
    const el = stageRef.current;
    if (!el) return [500, 350];
    const rect = el.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * CAD_WIDTH;
    const y = ((clientY - rect.top) / rect.height) * CAD_HEIGHT;
    return [
      Math.max(5, Math.min(CAD_WIDTH - 5, x)),
      Math.max(5, Math.min(CAD_HEIGHT - 5, y)),
    ];
  }, []);

  const applyZoom = useCallback(
    (nextZoomRaw: number, focalClientX?: number, focalClientY?: number) => {
      const clamped = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(nextZoomRaw * 100) / 100));
      const vp = viewportRef.current;
      const stage = stageRef.current;

      if (!vp || !stage) {
        setZoom(clamped);
        return;
      }

      const vpRect = vp.getBoundingClientRect();
      const stageRect = stage.getBoundingClientRect();
      const anchorX = focalClientX ?? vpRect.left + vpRect.width / 2;
      const anchorY = focalClientY ?? vpRect.top + vpRect.height / 2;

      const offsetInVpX = anchorX - vpRect.left;
      const offsetInVpY = anchorY - vpRect.top;
      const relStageX = stageRect.width > 0 ? (anchorX - stageRect.left) / stageRect.width : 0.5;
      const relStageY = stageRect.height > 0 ? (anchorY - stageRect.top) / stageRect.height : 0.5;

      setZoom(clamped);

      requestAnimationFrame(() => {
        const nextVp = viewportRef.current;
        const nextStage = stageRef.current;
        if (!nextVp || !nextStage) return;
        const newW = nextStage.offsetWidth;
        const newH = nextStage.offsetHeight;
        nextVp.scrollLeft = Math.max(0, relStageX * newW - offsetInVpX);
        nextVp.scrollTop = Math.max(0, relStageY * newH - offsetInVpY);
      });
    },
    []
  );

  const handleZoomIn = useCallback(() => {
    applyZoom(zoom + ZOOM_STEP);
  }, [applyZoom, zoom]);

  const handleZoomOut = useCallback(() => {
    applyZoom(zoom - ZOOM_STEP);
  }, [applyZoom, zoom]);

  const handleResetZoom = useCallback(() => {
    applyZoom(1);
    requestAnimationFrame(() => {
      if (viewportRef.current) {
        viewportRef.current.scrollLeft = 0;
        viewportRef.current.scrollTop = 0;
      }
    });
  }, [applyZoom]);

  // Ctrl / Cmd + Mouse Wheel zoom over CAD viewport
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.14 : 1 / 1.14;
      applyZoom(zoom * factor, e.clientX, e.clientY);
    };
    vp.addEventListener('wheel', onWheel, { passive: false });
    return () => vp.removeEventListener('wheel', onWheel);
  }, [applyZoom, zoom]);

  const pushHistory = useCallback(() => {
    if (!activeSheet) return;
    setUndoStack((prev) => [...prev.slice(-24), JSON.parse(JSON.stringify(activeSheet))]);
    setRedoStack([]);
  }, [activeSheet]);

  const updateActiveSheet = useCallback(
    (updater: (sheet: FloorPlanSheet) => FloorPlanSheet, recordUndo = false) => {
      if (!activeSheet) return;
      if (recordUndo) {
        pushHistory();
      }
      onChange((prev) => ({
        ...prev,
        updatedAt: new Date().toISOString(),
        floorPlans: prev.floorPlans.map((s) => (s.id === activeSheet.id ? updater(s) : s)),
      }));
    },
    [activeSheet, onChange, pushHistory]
  );

  // Layer Visibility & Lock Helpers
  const activeLayerVisibility: LayerVisibility = {
    ...DEFAULT_LAYER_VISIBILITY,
    ...(activeSheet?.layerVisibility || {}),
  };

  const activeLockedLayers: Partial<Record<DrawingLayerKey, boolean>> = {
    ...(activeSheet?.lockedLayers || {}),
  };

  const hiddenLayerKeys = LAYER_DEFINITIONS.filter((l) => !activeLayerVisibility[l.key]).map(
    (l) => l.key
  );
  const visibleLayerCount = LAYER_DEFINITIONS.length - hiddenLayerKeys.length;

  const toggleLayerVisibility = (key: DrawingLayerKey) => {
    if (!activeSheet) return;
    const nextVisible = !activeLayerVisibility[key];
    updateActiveSheet((s) => ({
      ...s,
      layerVisibility: {
        ...DEFAULT_LAYER_VISIBILITY,
        ...(s.layerVisibility || {}),
        [key]: nextVisible,
      },
    }));

    // Clear selection if hiding the layer containing the selected item
    if (!nextVisible && selected) {
      if (selected.kind === 'camera' && key === 'cameras') {
        setSelected(null);
      } else if (selected.kind === 'arch') {
        const el = (activeSheet.elements || []).find((item) => item.id === selected.id);
        if (el && getArchElementLayer(el) === key) {
          setSelected(null);
          setInlineEditId(null);
        }
      }
    }
  };

  const toggleLayerLock = (key: DrawingLayerKey) => {
    if (!activeSheet) return;
    const nextLocked = !activeLockedLayers[key];
    updateActiveSheet((s) => ({
      ...s,
      lockedLayers: {
        ...(s.lockedLayers || {}),
        [key]: nextLocked,
      },
    }));

    if (nextLocked && selected) {
      if (selected.kind === 'camera' && key === 'cameras') {
        setSelected(null);
      } else if (selected.kind === 'arch') {
        const el = (activeSheet.elements || []).find((item) => item.id === selected.id);
        if (el && getArchElementLayer(el) === key) {
          setSelected(null);
          setInlineEditId(null);
        }
      }
    }
  };

  const setAllLayersVisibility = (visible: boolean) => {
    if (!activeSheet) return;
    const nextVisibility: LayerVisibility = {
      cameras: visible,
      walls: visible,
      openings: visible,
      texts: visible,
      notes: visible,
      background: visible,
    };
    updateActiveSheet((s) => ({ ...s, layerVisibility: nextVisibility }));
    if (!visible) {
      setSelected(null);
      setInlineEditId(null);
    }
  };

  const getLayerCount = (key: DrawingLayerKey): number => {
    if (!activeSheet) return 0;
    if (key === 'cameras') return activeSheet.cameras.length;
    if (key === 'background') return activeSheet.imageDataUrl ? 1 : 0;
    return (activeSheet.elements || []).filter((el) => getArchElementLayer(el) === key).length;
  };

  const handleUndo = useCallback(() => {
    if (!activeSheet || undoStack.length === 0) return;
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((s) => s.slice(0, -1));
    setRedoStack((r) => [...r, JSON.parse(JSON.stringify(activeSheet))]);
    onChange((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      floorPlans: prev.floorPlans.map((s) => (s.id === activeSheet.id ? previous : s)),
    }));
    setSelected(null);
  }, [activeSheet, onChange, undoStack]);

  const handleRedo = useCallback(() => {
    if (!activeSheet || redoStack.length === 0) return;
    const nextState = redoStack[redoStack.length - 1];
    setRedoStack((r) => r.slice(0, -1));
    setUndoStack((s) => [...s, JSON.parse(JSON.stringify(activeSheet))]);
    onChange((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      floorPlans: prev.floorPlans.map((s) => (s.id === activeSheet.id ? nextState : s)),
    }));
    setSelected(null);
  }, [activeSheet, onChange, redoStack]);

  const deleteSelected = useCallback(() => {
    if (!selected || !activeSheet) return;
    if (selected.kind === 'arch') {
      updateActiveSheet(
        (s) => ({ ...s, elements: (s.elements || []).filter((el) => el.id !== selected.id) }),
        true
      );
    } else {
      updateActiveSheet(
        (s) => ({ ...s, cameras: s.cameras.filter((c) => c.id !== selected.id) }),
        true
      );
    }
    setSelected(null);
  }, [activeSheet, selected, updateActiveSheet]);

  // Keyboard shortcuts: Ctrl+Z, Ctrl+Y, Delete, Escape, Zoom (+/-/0), Space pan
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.code === 'Space') {
        e.preventDefault();
        setIsSpacePanning(true);
        return;
      }

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      } else if (e.key === '+' || e.key === '=') {
        e.preventDefault();
        handleZoomIn();
      } else if (e.key === '-' || e.key === '_') {
        e.preventDefault();
        handleZoomOut();
      } else if (e.key === '0') {
        e.preventDefault();
        handleResetZoom();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selected) {
          e.preventDefault();
          deleteSelected();
        }
      } else if (e.key === 'Escape') {
        setTool({ kind: 'select' });
        setDraftElement(null);
        setDragState(null);
        setInlineEditId(null);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        setIsSpacePanning(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [deleteSelected, handleRedo, handleResetZoom, handleUndo, handleZoomIn, handleZoomOut, selected]);

  const getNextCameraNumber = (): string => {
    let maxNum = 0;
    for (const sheet of project.floorPlans) {
      for (const cam of sheet.cameras) {
        const n = parseInt(cam.label, 10);
        if (!isNaN(n) && n > maxNum) maxNum = n;
      }
    }
    return String(maxNum + 1);
  };

  const addFloor = () => {
    const newId = `fp-${Date.now()}`;
    const floorCount = project.floorPlans.length;
    const defaultTitle = floorCount === 0 ? 'GROUND FLOOR' : `FLOOR NO.${floorCount}`;
    const newSheet: FloorPlanSheet = {
      id: newId,
      floorTitle: defaultTitle,
      imageDataUrl: null,
      imageOpacity: 1,
      drawingDate: project.reportDate,
      scale: 'NTS',
      elements: [],
      cameras: [],
    };
    onChange((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      floorPlans: [...prev.floorPlans, newSheet],
    }));
    setActiveSheetId(newId);
    setSelected(null);
    setUndoStack([]);
    setRedoStack([]);
  };

  const duplicateActiveFloor = () => {
    if (!activeSheet) return;
    const newId = `fp-${Date.now()}`;
    let nextNum = parseInt(getNextCameraNumber(), 10);
    const clonedCameras: PlacedCamera[] = activeSheet.cameras.map((c, idx) => ({
      ...c,
      id: `pc-${Date.now()}-${idx}`,
      label: c.type === 'SYSTEM' ? c.label : String(nextNum++),
    }));
    const clonedElements: ArchElement[] = (activeSheet.elements || []).map((el, idx) => ({
      ...el,
      id: `el-${Date.now()}-${idx}`,
    }));

    const matchFloorNum = activeSheet.floorTitle.match(/(\d+)$/);
    const nextTitle = matchFloorNum
      ? activeSheet.floorTitle.replace(/\d+$/, String(parseInt(matchFloorNum[1], 10) + 1))
      : `${activeSheet.floorTitle} COPY`;

    const cloned: FloorPlanSheet = {
      ...activeSheet,
      id: newId,
      floorTitle: nextTitle,
      elements: clonedElements,
      cameras: clonedCameras,
    };

    onChange((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      floorPlans: [...prev.floorPlans, cloned],
    }));
    setActiveSheetId(newId);
    setSelected(null);
  };

  const deleteActiveFloor = () => {
    if (!activeSheet || project.floorPlans.length <= 1) return;
    const remaining = project.floorPlans.filter((s) => s.id !== activeSheet.id);
    onChange((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      floorPlans: remaining,
    }));
    setActiveSheetId(remaining[0]?.id || '');
    setSelected(null);
  };

  const handleUploadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeSheet) return;
    const reader = new FileReader();
    reader.onload = () => {
      updateActiveSheet((s) => ({ ...s, imageDataUrl: String(reader.result), imageOpacity: 1 }), true);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const applyArchitecturalPreset = (presetKey: 'ground' | 'typical' | 'roof') => {
    const presetElements =
      presetKey === 'ground'
        ? createGroundFloorPreset()
        : presetKey === 'typical'
        ? createTypicalFloorPreset()
        : createRoofPreset();
    updateActiveSheet((s) => ({ ...s, elements: presetElements }), true);
    setSelected(null);
  };

  // Canvas pointer down (blank canvas click/drag or Hand/Middle-Mouse Pan)
  const handleStagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!activeSheet) return;

    // Middle mouse button, Spacebar hold, or Hand/Pan tool -> pan viewport smoothly
    if (e.button === 1 || tool.kind === 'pan' || isSpacePanning) {
      e.preventDefault();
      const vp = viewportRef.current;
      if (!vp) return;
      setDragState({
        mode: 'pan',
        startClientX: e.clientX,
        startClientY: e.clientY,
        startScrollLeft: vp.scrollLeft,
        startScrollTop: vp.scrollTop,
      });
      return;
    }

    if (e.button !== 0) return;

    const [rawX, rawY] = clientToCad(e.clientX, e.clientY);
    const sx = snapVal(rawX);
    const sy = snapVal(rawY);

    if (inlineEditId) {
      setInlineEditId(null);
      return;
    }

    if (tool.kind === 'select') {
      setSelected(null);
      return;
    }

    if (tool.kind === 'camera') {
      const newCam: PlacedCamera = {
        id: `pc-${Date.now()}`,
        label: tool.type === 'SYSTEM' ? 'SYSTEM' : getNextCameraNumber(),
        type: tool.type,
        x: Number(((sx / CAD_WIDTH) * 100).toFixed(2)),
        y: Number(((sy / CAD_HEIGHT) * 100).toFixed(2)),
        rotation: 0,
      };
      updateActiveSheet(
        (s) => ({
          ...s,
          cameras: [...s.cameras, newCam],
          layerVisibility: { ...DEFAULT_LAYER_VISIBILITY, ...(s.layerVisibility || {}), cameras: true },
        }),
        true
      );
      setSelected({ kind: 'camera', id: newCam.id });
      return;
    }

    // Architectural CAD tools
    const archType = tool.type;
    if (archType === 'wall' || archType === 'room' || archType === 'arrow') {
      setDragState({ mode: 'draw', type: archType, startX: sx, startY: sy });
      if (archType === 'wall') {
        setDraftElement({
          id: 'draft',
          type: 'wall',
          x: sx,
          y: sy,
          x2: sx,
          y2: sy,
          thickness: 5,
          color: '#0f172a',
        });
      } else if (archType === 'arrow') {
        setDraftElement({
          id: 'draft',
          type: 'arrow',
          x: sx,
          y: sy,
          x2: sx,
          y2: sy,
          thickness: 2.5,
          color: '#dc2626',
        });
      } else {
        setDraftElement({
          id: 'draft',
          type: 'room',
          x: sx,
          y: sy,
          width: 10,
          height: 10,
          thickness: 3,
          label: 'ROOM',
          fontSize: 12,
        });
      }
      return;
    }

    // Single-click stampable architectural elements (Door, Window, Stairs, Lift, Parking, Column, Label)
    const id = `el-${Date.now()}`;
    let newEl: ArchElement;

    switch (archType) {
      case 'door':
        newEl = { id, type: 'door', x: sx, y: sy, width: 38, rotation: 0 };
        break;
      case 'window':
        newEl = { id, type: 'window', x: sx - 30, y: sy, width: 60, rotation: 0 };
        break;
      case 'stairs':
        newEl = { id, type: 'stairs', x: sx - 35, y: sy - 45, width: 70, height: 95, rotation: 0, label: 'STAIRS' };
        break;
      case 'lift':
        newEl = { id, type: 'lift', x: sx - 25, y: sy - 25, width: 50, height: 52, rotation: 0, label: 'LIFT' };
        break;
      case 'parking':
        newEl = { id, type: 'parking', x: sx - 26, y: sy - 42, width: 52, height: 85, rotation: 0 };
        break;
      case 'column':
        newEl = { id, type: 'column', x: sx - 9, y: sy - 9, width: 18, height: 18 };
        break;
      case 'title':
        newEl = {
          id,
          type: 'title',
          x: sx,
          y: sy,
          label: draftTextValue.trim() || 'عنوان المخطط',
          fontSize: Math.max(16, draftTextSize),
          fontWeight: 'bold',
          color: draftTextColor,
          bgColor: '#ffffff',
          borderColor: draftTextColor,
          rotation: 0,
        };
        break;
      case 'label':
      default:
        newEl = {
          id,
          type: 'label',
          x: sx,
          y: sy,
          label: draftTextValue.trim() || 'نص توضيحي',
          fontSize: draftTextSize,
          fontWeight: 'bold',
          color: draftTextColor,
          bgColor: draftTextBoxed ? '#ffffff' : 'transparent',
          borderColor: draftTextBoxed ? '#cbd5e1' : 'none',
          rotation: 0,
        };
        break;
    }

    const targetLayer = getArchElementLayer(newEl);
    updateActiveSheet(
      (s) => ({
        ...s,
        elements: [...(s.elements || []), newEl],
        layerVisibility: {
          ...DEFAULT_LAYER_VISIBILITY,
          ...(s.layerVisibility || {}),
          [targetLayer]: true,
        },
      }),
      true
    );
    setSelected({ kind: 'arch', id });
    if ((archType === 'title' || archType === 'label') && !draftTextValue.trim()) {
      setInlineEditId(id);
    }
  };

  const handlePointerDownArch = (e: React.PointerEvent, el: ArchElement) => {
    if (tool.kind !== 'select') return;
    e.stopPropagation();
    const [cadX, cadY] = clientToCad(e.clientX, e.clientY);
    pushHistory();
    setSelected({ kind: 'arch', id: el.id });
    setDragState({
      mode: 'move_arch',
      id: el.id,
      offsetX: cadX - el.x,
      offsetY: cadY - el.y,
      origX: el.x,
      origY: el.y,
      origX2: el.x2,
      origY2: el.y2,
    });
  };

  const handleDoubleClickArch = (e: React.MouseEvent, el: ArchElement) => {
    e.stopPropagation();
    if (el.type === 'title' || el.type === 'label' || el.type === 'room') {
      setTool({ kind: 'select' });
      setSelected({ kind: 'arch', id: el.id });
      setInlineEditId(el.id);
    }
  };

  const handlePointerDownHandle = (
    e: React.PointerEvent,
    el: ArchElement,
    handle: 'start' | 'end'
  ) => {
    e.stopPropagation();
    pushHistory();
    setSelected({ kind: 'arch', id: el.id });
    setDragState({ mode: 'handle_arch', id: el.id, handle });
  };

  const handlePointerDownCamera = (e: React.PointerEvent, cam: PlacedCamera) => {
    if (tool.kind === 'pan' || isSpacePanning || e.button === 1) return;
    e.stopPropagation();
    pushHistory();
    setSelected({ kind: 'camera', id: cam.id });
    setDragState({ mode: 'move_camera', id: cam.id });
  };

  const handleStagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragState || !activeSheet) return;

    if (dragState.mode === 'pan') {
      const vp = viewportRef.current;
      if (!vp) return;
      vp.scrollLeft = dragState.startScrollLeft - (e.clientX - dragState.startClientX);
      vp.scrollTop = dragState.startScrollTop - (e.clientY - dragState.startClientY);
      return;
    }

    const [rawX, rawY] = clientToCad(e.clientX, e.clientY);

    if (dragState.mode === 'draw') {
      if (dragState.type === 'wall' || dragState.type === 'arrow') {
        const [ex, ey] = applyOrtho(dragState.startX, dragState.startY, rawX, rawY);
        setDraftElement((prev) => (prev ? { ...prev, x2: ex, y2: ey } : null));
      } else if (dragState.type === 'room') {
        const cx = snapVal(rawX);
        const cy = snapVal(rawY);
        const rx = Math.min(dragState.startX, cx);
        const ry = Math.min(dragState.startY, cy);
        const rw = Math.max(20, Math.abs(cx - dragState.startX));
        const rh = Math.max(20, Math.abs(cy - dragState.startY));
        setDraftElement((prev) => (prev ? { ...prev, x: rx, y: ry, width: rw, height: rh } : null));
      }
      return;
    }

    if (dragState.mode === 'move_arch') {
      const nx = snapVal(rawX - dragState.offsetX);
      const ny = snapVal(rawY - dragState.offsetY);
      const dx = nx - dragState.origX;
      const dy = ny - dragState.origY;

      updateActiveSheet((s) => ({
        ...s,
        elements: (s.elements || []).map((el) => {
          if (el.id !== dragState.id) return el;
          if (el.type === 'wall' || el.type === 'arrow') {
            return {
              ...el,
              x: dragState.origX + dx,
              y: dragState.origY + dy,
              x2: (dragState.origX2 ?? dragState.origX) + dx,
              y2: (dragState.origY2 ?? dragState.origY) + dy,
            };
          }
          return { ...el, x: nx, y: ny };
        }),
      }));
      return;
    }

    if (dragState.mode === 'handle_arch') {
      updateActiveSheet((s) => ({
        ...s,
        elements: (s.elements || []).map((el) => {
          if (el.id !== dragState.id) return el;
          if (dragState.handle === 'start') {
            const anchorX = el.x2 ?? el.x;
            const anchorY = el.y2 ?? el.y;
            const [nx, ny] = applyOrtho(anchorX, anchorY, rawX, rawY);
            return { ...el, x: nx, y: ny };
          }
          const [nx, ny] = applyOrtho(el.x, el.y, rawX, rawY);
          return { ...el, x2: nx, y2: ny };
        }),
      }));
      return;
    }

    if (dragState.mode === 'move_camera') {
      const sx = snapToGrid ? Math.round(rawX / 5) * 5 : rawX;
      const sy = snapToGrid ? Math.round(rawY / 5) * 5 : rawY;
      const px = Number(((sx / CAD_WIDTH) * 100).toFixed(2));
      const py = Number(((sy / CAD_HEIGHT) * 100).toFixed(2));

      updateActiveSheet((s) => ({
        ...s,
        cameras: s.cameras.map((c) => (c.id === dragState.id ? { ...c, x: px, y: py } : c)),
      }));
    }
  };

  const handleStagePointerUp = () => {
    if (dragState?.mode === 'draw' && draftElement) {
      const isLine = draftElement.type === 'wall' || draftElement.type === 'arrow';
      const valid = isLine
        ? Math.hypot((draftElement.x2 ?? draftElement.x) - draftElement.x, (draftElement.y2 ?? draftElement.y) - draftElement.y) >= 12
        : (draftElement.width || 0) >= 20 && (draftElement.height || 0) >= 20;

      if (valid) {
        const finalEl: ArchElement = {
          ...draftElement,
          id: `el-${Date.now()}`,
        };
        const targetLayer = getArchElementLayer(finalEl);
        updateActiveSheet(
          (s) => ({
            ...s,
            elements: [...(s.elements || []), finalEl],
            layerVisibility: {
              ...DEFAULT_LAYER_VISIBILITY,
              ...(s.layerVisibility || {}),
              [targetLayer]: true,
            },
          }),
          true
        );
        setSelected({ kind: 'arch', id: finalEl.id });
      }
      setDraftElement(null);
    }
    setDragState(null);
  };

  const selectSidebarTextKind = (kind: TextTemplateKind) => {
    const tpl = TEXT_TEMPLATES.find((t) => t.kind === kind) || TEXT_TEMPLATES[0];
    setSidebarTextKind(kind);
    setSidebarTextColor(tpl.defaultColor);
    setSidebarTextSize(tpl.defaultSize);
  };

  const createTextElementFromDrop = useCallback(
    (
      kind: TextTemplateKind,
      x: number,
      y: number,
      text?: string,
      color?: string,
      fontSize?: number
    ) => {
      const tpl = TEXT_TEMPLATES.find((t) => t.kind === kind) || TEXT_TEMPLATES[0];
      const finalColor = color || tpl.defaultColor;
      const finalSize = Math.max(9, Math.min(42, fontSize || tpl.defaultSize));
      const finalLabel = (text || '').trim() || tpl.defaultText(project.facilityName);
      const id = `el-${Date.now()}`;
      const assignedLayer: DrawingLayerKey = kind === 'project_title' ? 'texts' : 'notes';
      const newEl: ArchElement = {
        id,
        type: tpl.archType,
        x: snapVal(x),
        y: snapVal(y),
        label: finalLabel,
        fontSize: finalSize,
        fontWeight: 'bold',
        color: finalColor,
        bgColor: tpl.bgColor,
        borderColor: kind === 'project_title' ? finalColor : tpl.borderColor,
        rotation: 0,
        textRole: kind,
        layer: assignedLayer,
      };
      updateActiveSheet(
        (s) => ({
          ...s,
          elements: [...(s.elements || []), newEl],
          layerVisibility: {
            ...DEFAULT_LAYER_VISIBILITY,
            ...(s.layerVisibility || {}),
            [assignedLayer]: true,
          },
        }),
        true
      );
      setTool({ kind: 'select' });
      setSelected({ kind: 'arch', id });
    },
    [project.facilityName, snapVal, updateActiveSheet]
  );

  const handleCanvasDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    if (e.dataTransfer.types.includes(DRAG_TEXT_MIME) || e.dataTransfer.types.includes('text/plain')) {
      e.preventDefault();
      e.dataTransfer.dropEffect = 'copy';
      if (!isDragOverCanvas) setIsDragOverCanvas(true);
    }
  };

  const handleCanvasDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
      setIsDragOverCanvas(false);
    }
  };

  const handleCanvasDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOverCanvas(false);
    if (!activeSheet) return;

    const rawJson = e.dataTransfer.getData(DRAG_TEXT_MIME) || e.dataTransfer.getData('text/plain');
    if (!rawJson) return;

    try {
      const payload = JSON.parse(rawJson) as {
        kind: TextTemplateKind;
        text?: string;
        color?: string;
        fontSize?: number;
      };
      const [cadX, cadY] = clientToCad(e.clientX, e.clientY);
      createTextElementFromDrop(
        payload.kind || 'project_title',
        cadX,
        cadY,
        payload.text,
        payload.color,
        payload.fontSize
      );
    } catch {
      // ignore non-JSON external drop
    }
  };

  const startDraggingSidebarText = (
    e: React.DragEvent,
    payload: {
      kind: TextTemplateKind;
      text: string;
      color: string;
      fontSize: number;
    }
  ) => {
    const serialized = JSON.stringify(payload);
    e.dataTransfer.setData(DRAG_TEXT_MIME, serialized);
    e.dataTransfer.setData('text/plain', serialized);
    e.dataTransfer.effectAllowed = 'copy';
  };

  const selectedArch =
    selected?.kind === 'arch'
      ? (activeSheet?.elements || []).find((el) => el.id === selected.id) || null
      : null;

  const selectedCam =
    selected?.kind === 'camera'
      ? activeSheet?.cameras.find((c) => c.id === selected.id) || null
      : null;

  const updateSelectedArch = (patch: Partial<ArchElement>) => {
    if (!selectedArch) return;
    updateActiveSheet((s) => ({
      ...s,
      elements: (s.elements || []).map((el) =>
        el.id === selectedArch.id ? { ...el, ...patch } : el
      ),
    }));
  };

  const duplicateSelectedArch = () => {
    if (!selectedArch) return;
    const copy: ArchElement = {
      ...selectedArch,
      id: `el-${Date.now()}`,
      x: selectedArch.x + 20,
      y: selectedArch.y + 20,
      x2: selectedArch.x2 !== undefined ? selectedArch.x2 + 20 : undefined,
      y2: selectedArch.y2 !== undefined ? selectedArch.y2 + 20 : undefined,
    };
    updateActiveSheet((s) => ({ ...s, elements: [...(s.elements || []), copy] }), true);
    setSelected({ kind: 'arch', id: copy.id });
  };

  const legendCounts = activeSheet ? getFloorLegendCounts(activeSheet) : null;

  const activeHint =
    tool.kind === 'pan' || isSpacePanning
      ? tr(
          'وضع تحريك اللوحة: اسحب بالماوس للتنقل داخل المخطط المكبّر (أو استخدم Ctrl + عجلة الماوس للتكبير والتصغير).',
          'Pan mode: drag to move around the zoomed floor plan (or use Ctrl + Mouse Wheel to zoom).'
        )
      : tool.kind === 'select'
      ? tr(
          'وضع التحديد: انقر على أي جدار أو باب أو كاميرا لتعديلها، أو اسحبها لتحريكها (ويمكن التكبير عبر + / - أو Ctrl + عجلة الماوس).',
          'Select mode: click any wall, door, or camera to edit or drag (zoom with + / - or Ctrl + Wheel).'
        )
      : tool.kind === 'arch'
      ? ARCH_TOOLS.find((t) => t.type === tool.type)?.hint || ''
      : tr(
          'انقر في أي مكان على المخطط لوضع الكاميرا بالترقيم التلقائي.',
          'Click anywhere on the floor plan to place an auto-numbered camera.'
        );

  return (
    <div className="space-y-4">
      {/* Studio Header */}
      <div className="border-b border-slate-200 pb-3 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            {tr(
              'استوديو رسم المخططات المعمارية وتوزيع الكاميرات (CAD Studio)',
              'Architectural Floor Plan & CCTV CAD Studio'
            )}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {tr(
              'ارسم الجدران، الغرف، الأبواب، النوافذ، الدرج، المصاعد، والمواقف بدقة هندسية، أو ارفع صورة مخطط للرسم فوقها وتوزيع الكاميرات — وتطابق النتيجة ملف الـ PDF و PNG بنسبة 100%.',
              'Draw walls, rooms, doors, windows, stairs, lifts, parking, and text annotations — or trace over an uploaded plan with 100% PDF & PNG export accuracy.'
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={duplicateActiveFloor}
            disabled={!activeSheet}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <Copy className="w-3.5 h-3.5" />
            {tr('نسخ طابق متكرر', 'Duplicate Floor')}
          </button>
          <button
            type="button"
            onClick={addFloor}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            {tr('إضافة طابق', 'Add Floor')}
          </button>
        </div>
      </div>

      {/* Floor Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {project.floorPlans.map((sheet) => (
          <button
            key={sheet.id}
            type="button"
            onClick={() => {
              setActiveSheetId(sheet.id);
              setSelected(null);
              setUndoStack([]);
              setRedoStack([]);
            }}
            className={`px-3.5 py-2 text-xs font-bold rounded-md border transition-colors cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
              activeSheet?.id === sheet.id
                ? 'bg-blue-700 text-white border-blue-700'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {sheet.floorTitle} ({sheet.cameras.filter((c) => c.type !== 'SYSTEM').length})
          </button>
        ))}
      </div>

      {activeSheet && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
          {/* Left / Main CAD Canvas Column */}
          <div className="xl:col-span-9 space-y-3">
            {/* Top CAD Toolbar: Floor Meta + Presets + Snap/Undo */}
            <div className="p-3 bg-white border border-slate-200 rounded-lg space-y-2.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="w-40">
                  <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                    اسم الطابق
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={activeSheet.floorTitle}
                    onChange={(e) =>
                      updateActiveSheet((s) => ({ ...s, floorTitle: e.target.value.toUpperCase() }))
                    }
                    className="w-full rounded border border-slate-200 px-2 py-1 text-xs font-bold uppercase"
                  />
                </div>

                <div className="w-28">
                  <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                    تاريخ المخطط
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={activeSheet.drawingDate}
                    onChange={(e) => updateActiveSheet((s) => ({ ...s, drawingDate: e.target.value }))}
                    className="w-full rounded border border-slate-200 px-2 py-1 text-xs font-mono"
                  />
                </div>

                <div className="w-20">
                  <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                    Scale
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={activeSheet.scale}
                    onChange={(e) => updateActiveSheet((s) => ({ ...s, scale: e.target.value }))}
                    className="w-full rounded border border-slate-200 px-2 py-1 text-xs font-mono"
                  />
                </div>

                {/* Quick Architectural Presets */}
                <div className="flex items-center gap-1 pt-3.5">
                  <span className="text-[11px] font-semibold text-slate-500 ml-1">قالب جاهز:</span>
                  <button
                    type="button"
                    onClick={() => applyArchitecturalPreset('ground')}
                    className="px-2 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer whitespace-nowrap"
                  >
                    أرضي + مواقف
                  </button>
                  <button
                    type="button"
                    onClick={() => applyArchitecturalPreset('typical')}
                    className="px-2 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer whitespace-nowrap"
                  >
                    طابق متكرر
                  </button>
                  <button
                    type="button"
                    onClick={() => applyArchitecturalPreset('roof')}
                    className="px-2 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded cursor-pointer whitespace-nowrap"
                  >
                    سطح
                  </button>
                </div>

                {/* Image Upload & Delete Floor */}
                <div className="flex items-center gap-1.5 mr-auto pt-3.5">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={handleUploadImage}
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded hover:bg-blue-100 cursor-pointer whitespace-nowrap"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    {activeSheet.imageDataUrl ? 'تغيير الخلفية' : 'رفع صورة مخطط'}
                  </button>
                  {activeSheet.imageDataUrl && (
                    <button
                      type="button"
                      onClick={() => updateActiveSheet((s) => ({ ...s, imageDataUrl: null }), true)}
                      className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                      title="إزالة صورة الخلفية"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                  {project.floorPlans.length > 1 && (
                    <button
                      type="button"
                      onClick={deleteActiveFloor}
                      className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                      title="حذف الطابق"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Second Strip: CAD Precision Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 text-xs">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleUndo}
                    disabled={undoStack.length === 0}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                    title="تراجع (Ctrl+Z)"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                    تراجع
                  </button>
                  <button
                    type="button"
                    onClick={handleRedo}
                    disabled={redoStack.length === 0}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                    title="إعادة (Ctrl+Y)"
                  >
                    <Redo2 className="w-3.5 h-3.5" />
                    إعادة
                  </button>

                  <span className="h-4 w-px bg-slate-200 mx-0.5" />

                  <button
                    type="button"
                    onClick={() => setShowGrid((v) => !v)}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded border cursor-pointer ${
                      showGrid
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    <Grid className="w-3.5 h-3.5" />
                    الشبكة
                  </button>

                  <button
                    type="button"
                    onClick={() => setSnapToGrid((v) => !v)}
                    className={`px-2 py-1 rounded border font-semibold cursor-pointer ${
                      snapToGrid
                        ? 'bg-blue-50 text-blue-800 border-blue-300'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    التقاط الشبكة
                  </button>

                  <button
                    type="button"
                    onClick={() => setOrthoSnap((v) => !v)}
                    className={`px-2 py-1 rounded border font-semibold cursor-pointer ${
                      orthoSnap
                        ? 'bg-blue-50 text-blue-800 border-blue-300'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    استقامة 90°
                  </button>

                  <button
                    type="button"
                    onClick={() => setShowFovCones((v) => !v)}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded border font-semibold cursor-pointer ${
                      showFovCones
                        ? 'bg-blue-50 text-blue-800 border-blue-300'
                        : 'bg-white text-slate-600 border-slate-200'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    زاوية التغطية
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaletteTab((tab) => (tab === 'layers' ? 'arch' : 'layers'))}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border font-semibold cursor-pointer tabular-nums ${
                      paletteTab === 'layers' || hiddenLayerKeys.length > 0
                        ? 'bg-blue-50 text-blue-800 border-blue-300'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                    }`}
                    title={tr('التحكم بإظهار وإخفاء طبقات المخطط', 'Show or hide floor plan layers')}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    <span>{tr('الطبقات', 'Layers')}</span>
                    <span className="font-mono text-[11px] opacity-80">
                      ({visibleLayerCount}/{LAYER_DEFINITIONS.length})
                    </span>
                  </button>

                  <span className="h-4 w-px bg-slate-200 mx-0.5" />

                  <button
                    type="button"
                    onClick={() => {
                      setPaletteTab('arch');
                      setDraftTextSize(18);
                      setTool({ kind: 'arch', type: 'title' });
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border font-bold cursor-pointer ${
                      tool.kind === 'arch' && tool.type === 'title'
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <Heading className="w-3.5 h-3.5" />
                    {tr('+ عنوان', '+ Title')}
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setPaletteTab('arch');
                      setDraftTextSize(13);
                      setTool({ kind: 'arch', type: 'label' });
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border font-bold cursor-pointer ${
                      tool.kind === 'arch' && tool.type === 'label'
                        ? 'bg-blue-700 text-white border-blue-700'
                        : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <TypeIcon className="w-3.5 h-3.5" />
                    {tr('+ كتابة نص', '+ Text')}
                  </button>

                  <span className="h-4 w-px bg-slate-200 mx-0.5" />

                  {/* CAD Zoom & Pan Controls */}
                  <div
                    dir="ltr"
                    className="inline-flex items-center rounded border border-slate-200 bg-white overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={handleZoomOut}
                      disabled={zoom <= MIN_ZOOM}
                      title={tr('تصغير المخطط (-)', 'Zoom Out (-)')}
                      className="p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-35 cursor-pointer transition-colors"
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={handleResetZoom}
                      title={tr('إعادة التكبير إلى 100% (0)', 'Reset Zoom to 100% (0)')}
                      className="px-2 py-1 text-[11px] font-mono font-bold tabular-nums text-slate-800 hover:bg-slate-100 border-x border-slate-200 min-w-[46px] text-center cursor-pointer"
                    >
                      {Math.round(zoom * 100)}%
                    </button>
                    <button
                      type="button"
                      onClick={handleZoomIn}
                      disabled={zoom >= MAX_ZOOM}
                      title={tr('تكبير المخطط (+)', 'Zoom In (+)')}
                      className="p-1.5 text-slate-700 hover:bg-slate-100 disabled:opacity-35 cursor-pointer transition-colors"
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setTool((prev) => (prev.kind === 'pan' ? { kind: 'select' } : { kind: 'pan' }))
                    }
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded border font-semibold cursor-pointer ${
                      tool.kind === 'pan' || isSpacePanning
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                    }`}
                    title={tr('أداة تحريك اللوحة (أو اضغط مطولاً على Space)', 'Pan Canvas (or hold Space)')}
                  >
                    <Hand className="w-3.5 h-3.5" />
                    {tr('تحريك', 'Pan')}
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  {activeSheet.imageDataUrl && (
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-600">
                      <span>شفافية الصورة:</span>
                      <input
                        type="range"
                        min={0.15}
                        max={1}
                        step={0.05}
                        value={activeSheet.imageOpacity ?? 1}
                        onChange={(e) =>
                          updateActiveSheet((s) => ({
                            ...s,
                            imageOpacity: Number(e.target.value),
                          }))
                        }
                        className="w-20 accent-blue-700"
                      />
                    </div>
                  )}

                  {(activeSheet.elements?.length || 0) > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        updateActiveSheet((s) => ({ ...s, elements: [] }), true);
                        setSelected(null);
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50 rounded border border-red-200 cursor-pointer"
                    >
                      <Eraser className="w-3.5 h-3.5" />
                      مسح الجدران
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Text & Title Composer Strip (visible when Title or Text tool is active) */}
            {tool.kind === 'arch' && (tool.type === 'title' || tool.type === 'label') && (
              <div className="p-3 bg-blue-50/70 border border-blue-200 rounded-lg space-y-2 text-xs">
                <div className="flex flex-wrap items-center gap-2.5">
                  <div className="flex-1 min-w-[200px]">
                    <input
                      type="text"
                      dir="auto"
                      value={draftTextValue}
                      onChange={(e) => setDraftTextValue(e.target.value)}
                      placeholder={
                        tool.type === 'title'
                          ? 'اكتب العنوان هنا (مثال: GROUND FLOOR PARKING أو الطابق الأرضي) ثم انقر على المخطط...'
                          : 'اكتب النص أو اسم الغرفة هنا (عربي أو إنجليزي) ثم انقر على المخطط...'
                      }
                      className="w-full px-2.5 py-1.5 rounded-md bg-white border border-blue-300 text-slate-900 font-semibold focus:outline-none focus:border-blue-600"
                    />
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-600 font-semibold">الحجم:</span>
                    <select
                      value={draftTextSize}
                      onChange={(e) => setDraftTextSize(Number(e.target.value))}
                      className="px-2 py-1.5 rounded bg-white border border-slate-300 font-mono font-bold text-slate-900"
                    >
                      <option value={11}>11px</option>
                      <option value={13}>13px</option>
                      <option value={15}>15px</option>
                      <option value={18}>18px</option>
                      <option value={22}>22px</option>
                      <option value={28}>28px</option>
                    </select>
                  </div>

                  <div className="flex items-center gap-1">
                    {TEXT_COLOR_SWATCHES.map((sw) => (
                      <button
                        key={sw.hex}
                        type="button"
                        onClick={() => setDraftTextColor(sw.hex)}
                        title={sw.name}
                        className={`w-5 h-5 rounded-full border-2 cursor-pointer transition-transform ${
                          draftTextColor === sw.hex
                            ? 'border-blue-600 scale-110'
                            : 'border-white shadow-xs'
                        }`}
                        style={{ backgroundColor: sw.hex }}
                      />
                    ))}
                  </div>

                  {tool.type === 'label' && (
                    <label className="inline-flex items-center gap-1.5 text-slate-700 font-semibold cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={draftTextBoxed}
                        onChange={(e) => setDraftTextBoxed(e.target.checked)}
                      />
                      خلفية بيضاء
                    </label>
                  )}
                </div>

                {/* Quick Engineering Label Stamps */}
                <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-blue-200/70">
                  <span className="text-[11px] font-semibold text-blue-900">تسميات جاهزة:</span>
                  {QUICK_LABEL_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setDraftTextValue(preset)}
                      className={`px-2 py-0.5 rounded border text-[11px] font-semibold cursor-pointer transition-colors ${
                        draftTextValue === preset
                          ? 'bg-blue-700 text-white border-blue-700'
                          : 'bg-white text-slate-700 border-slate-200 hover:border-blue-400'
                      }`}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Hidden Layers Quiet Notice Bar */}
            {hiddenLayerKeys.length > 0 && (
              <div className="px-3 py-2 bg-amber-50/80 border border-amber-200 rounded-md flex flex-wrap items-center justify-between gap-2 text-xs text-amber-950">
                <div className="flex items-center gap-2 min-w-0">
                  <EyeOff className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                  <span className="font-semibold">
                    {tr('طبقات مخفية حالياً:', 'Hidden layers:')}
                  </span>
                  <span className="text-amber-800 truncate">
                    {LAYER_DEFINITIONS.filter((l) => !activeLayerVisibility[l.key])
                      .map((l) => (isEn ? l.labelEn : l.labelAr))
                      .join(' · ')}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setAllLayersVisibility(true)}
                  className="text-xs font-bold text-blue-700 hover:text-blue-900 underline cursor-pointer shrink-0"
                >
                  {tr('إظهار جميع الطبقات', 'Show All Layers')}
                </button>
              </div>
            )}

            {/* Active Tool Hint Line */}
            <div className="text-[11px] text-slate-600 px-1 flex items-center justify-between gap-2">
              <span>{activeHint}</span>
              <span className="font-mono text-slate-400 tabular-nums shrink-0" dir="ltr">
                {(activeSheet.elements || []).length} CAD · {activeSheet.cameras.length} CAM
              </span>
            </div>

            {/* Exact 1000 x 700 Zoomable & Pannable Vector CAD Viewport */}
            <div
              className={`relative w-full aspect-[1000/700] bg-slate-100/80 border-2 rounded-lg overflow-hidden transition-colors ${
                isDragOverCanvas
                  ? 'border-blue-600 border-dashed ring-4 ring-blue-500/15'
                  : 'border-slate-300'
              }`}
            >
              {isDragOverCanvas && (
                <div
                  dir={isEn ? 'ltr' : 'rtl'}
                  className="pointer-events-none absolute top-3 left-1/2 -translate-x-1/2 z-20 px-3 py-1.5 rounded-md bg-blue-700 text-white text-xs font-bold shadow-sm"
                >
                  {tr(
                    'أفلت النص هنا لوضعه في هذا الموقع على المخطط',
                    'Drop text here to place on the floor plan'
                  )}
                </div>
              )}

              {/* Scrollable Zoom Container */}
              <div
                ref={viewportRef}
                dir="ltr"
                onPointerMove={handleStagePointerMove}
                onPointerUp={handleStagePointerUp}
                onPointerLeave={handleStagePointerUp}
                className="w-full h-full overflow-auto flex"
              >
                <div
                  ref={stageRef}
                  onPointerDown={handleStagePointerDown}
                  onDragOver={handleCanvasDragOver}
                  onDragLeave={handleCanvasDragLeave}
                  onDrop={handleCanvasDrop}
                  style={{
                    width: `${Math.round(zoom * 100)}%`,
                    aspectRatio: '1000 / 700',
                    margin: zoom <= 1 ? 'auto' : undefined,
                  }}
                  className={`relative shrink-0 bg-white touch-none ${
                    zoom !== 1 ? 'shadow-sm ring-1 ring-slate-300/80' : ''
                  } ${
                    dragState?.mode === 'pan'
                      ? 'cursor-grabbing'
                      : tool.kind === 'pan' || isSpacePanning
                      ? 'cursor-grab'
                      : tool.kind === 'select'
                      ? 'cursor-default'
                      : 'cursor-crosshair'
                  }`}
                >
                  <FloorPlanCanvasSvg
                    sheet={activeSheet}
                    showGrid={showGrid}
                    showFovCones={showFovCones}
                    interactive={tool.kind !== 'pan' && !isSpacePanning}
                    layerVisibility={activeLayerVisibility}
                    lockedLayers={activeLockedLayers}
                    selectedId={selected?.id || null}
                    selectedKind={selected?.kind || null}
                    draftElement={draftElement}
                    onPointerDownArch={handlePointerDownArch}
                    onDoubleClickArch={handleDoubleClickArch}
                    onPointerDownHandle={handlePointerDownHandle}
                    onPointerDownCamera={handlePointerDownCamera}
                  />

                  {/* Floating Inline Text Editor on Double-Click */}
                  {(() => {
                    if (!inlineEditId) return null;
                    const targetEl = (activeSheet.elements || []).find((el) => el.id === inlineEditId);
                    if (!targetEl) return null;
                    const centerX =
                      targetEl.type === 'room'
                        ? targetEl.x + (targetEl.width || 120) / 2
                        : targetEl.x;
                    const centerY =
                      targetEl.type === 'room'
                        ? targetEl.y + (targetEl.height || 90) / 2
                        : targetEl.y;
                    const leftPct = Math.max(12, Math.min(88, (centerX / CAD_WIDTH) * 100));
                    const topPct = Math.max(10, Math.min(88, (centerY / CAD_HEIGHT) * 100));

                    return (
                      <div
                        dir="rtl"
                        onPointerDown={(e) => e.stopPropagation()}
                        className="absolute z-30 -translate-x-1/2 -translate-y-1/2 bg-white border-2 border-blue-600 rounded-md shadow-lg p-1.5 w-64"
                        style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                      >
                        <textarea
                          autoFocus
                          rows={2}
                          dir="auto"
                          value={targetEl.label || ''}
                          onChange={(e) =>
                            updateActiveSheet((s) => ({
                              ...s,
                              elements: (s.elements || []).map((el) =>
                                el.id === targetEl.id ? { ...el, label: e.target.value } : el
                              ),
                            }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Escape' || (e.key === 'Enter' && !e.shiftKey)) {
                              e.preventDefault();
                              setInlineEditId(null);
                            }
                          }}
                          placeholder="اكتب العنوان أو النص هنا..."
                          className="w-full px-2 py-1 text-xs font-bold text-slate-900 border border-slate-200 rounded resize-none focus:outline-none focus:border-blue-500"
                        />
                        <div className="flex items-center justify-between mt-1 text-[10px] text-slate-500">
                          <span>Enter للحفظ · Shift+Enter لسطر جديد</span>
                          <button
                            type="button"
                            onClick={() => setInlineEditId(null)}
                            className="px-2 py-0.5 bg-blue-700 text-white rounded font-bold cursor-pointer"
                          >
                            تم
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* Pinned Floating Zoom Controls (Bottom-Right) */}
              <div
                dir="ltr"
                className="absolute bottom-2.5 right-2.5 z-20 flex items-center gap-0.5 bg-white/95 border border-slate-200 rounded-md p-0.5 shadow-sm"
              >
                <button
                  type="button"
                  onClick={handleZoomOut}
                  disabled={zoom <= MIN_ZOOM}
                  title={tr('تصغير (-)', 'Zoom Out (-)')}
                  className="p-1.5 rounded text-slate-700 hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleResetZoom}
                  title={tr('إعادة الضبط 100%', 'Reset to 100%')}
                  className="px-2 py-1 text-[11px] font-mono font-bold tabular-nums text-slate-800 hover:bg-slate-100 rounded min-w-[44px] text-center cursor-pointer"
                >
                  {Math.round(zoom * 100)}%
                </button>
                <button
                  type="button"
                  onClick={handleZoomIn}
                  disabled={zoom >= MAX_ZOOM}
                  title={tr('تكبير (+)', 'Zoom In (+)')}
                  className="p-1.5 rounded text-slate-700 hover:bg-slate-100 disabled:opacity-35 cursor-pointer"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                {zoom !== 1 && (
                  <button
                    type="button"
                    onClick={handleResetZoom}
                    title={tr('ملاءمة كاملة 100%', 'Fit to View (100%)')}
                    className="p-1.5 rounded text-blue-700 hover:bg-blue-50 cursor-pointer border-l border-slate-200 ml-0.5 pl-2"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Properties Inspector for Selected Architectural Element */}
            {selectedArch && (
              <div className="p-3 bg-slate-900 text-white rounded-lg flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-bold text-blue-300">
                    {ARCH_TOOLS.find((t) => t.type === selectedArch.type)?.label || selectedArch.type}:
                  </span>

                  {(selectedArch.type === 'room' ||
                    selectedArch.type === 'title' ||
                    selectedArch.type === 'label' ||
                    selectedArch.type === 'stairs' ||
                    selectedArch.type === 'lift') && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-slate-400">النص:</span>
                      {selectedArch.type === 'title' || selectedArch.type === 'label' || selectedArch.type === 'room' ? (
                        <textarea
                          ref={inspectorTextRef}
                          rows={1}
                          dir="auto"
                          value={selectedArch.label || ''}
                          onChange={(e) => updateSelectedArch({ label: e.target.value })}
                          placeholder="اكتب النص أو العنوان..."
                          className="w-48 px-2 py-1 rounded bg-slate-800 border border-slate-700 text-white text-xs resize-y min-h-[28px]"
                        />
                      ) : (
                        <input
                          type="text"
                          dir="auto"
                          value={selectedArch.label || ''}
                          onChange={(e) => updateSelectedArch({ label: e.target.value })}
                          placeholder="LABEL"
                          className="w-32 px-2 py-1 rounded bg-slate-800 border border-slate-700 text-white text-xs"
                        />
                      )}
                    </div>
                  )}

                  {(selectedArch.type === 'title' ||
                    selectedArch.type === 'label' ||
                    selectedArch.type === 'room') && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-slate-400">الحجم:</span>
                      <input
                        type="number"
                        min={9}
                        max={42}
                        step={1}
                        value={selectedArch.fontSize || (selectedArch.type === 'title' ? 18 : 13)}
                        onChange={(e) =>
                          updateSelectedArch({
                            fontSize: Math.max(9, Math.min(42, Number(e.target.value) || 13)),
                          })
                        }
                        className="w-14 px-1.5 py-1 rounded bg-slate-800 border border-slate-700 text-white font-mono text-center"
                      />
                    </div>
                  )}

                  {(selectedArch.type === 'title' || selectedArch.type === 'label') && (
                    <>
                      <button
                        type="button"
                        onClick={() =>
                          updateSelectedArch({
                            fontWeight: selectedArch.fontWeight === 'normal' ? 'bold' : 'normal',
                          })
                        }
                        className={`p-1.5 rounded border cursor-pointer ${
                          selectedArch.fontWeight !== 'normal'
                            ? 'bg-blue-600 border-blue-500 text-white'
                            : 'bg-slate-800 border-slate-700 text-slate-300'
                        }`}
                        title="خط عريض (Bold)"
                      >
                        <Bold className="w-3.5 h-3.5" />
                      </button>

                      <div className="flex items-center gap-1">
                        {TEXT_COLOR_SWATCHES.map((sw) => (
                          <button
                            key={sw.hex}
                            type="button"
                            onClick={() => updateSelectedArch({ color: sw.hex })}
                            title={sw.name}
                            className={`w-4 h-4 rounded-full border cursor-pointer ${
                              (selectedArch.color || '#0f172a') === sw.hex
                                ? 'border-white scale-115'
                                : 'border-slate-600'
                            }`}
                            style={{ backgroundColor: sw.hex }}
                          />
                        ))}
                      </div>

                      <div className="flex items-center gap-1">
                        <span className="text-slate-400">الإطار:</span>
                        <select
                          value={
                            selectedArch.bgColor === '#fef3c7'
                              ? 'yellow'
                              : selectedArch.borderColor === '#dc2626'
                              ? 'red-box'
                              : selectedArch.borderColor === '#1d4ed8'
                              ? 'blue-box'
                              : selectedArch.borderColor && selectedArch.borderColor !== 'none'
                              ? 'white-box'
                              : selectedArch.bgColor === '#ffffff'
                              ? 'white-bg'
                              : 'transparent'
                          }
                          onChange={(e) => {
                            const v = e.target.value;
                            if (v === 'transparent') {
                              updateSelectedArch({ bgColor: 'transparent', borderColor: 'none' });
                            } else if (v === 'white-bg') {
                              updateSelectedArch({ bgColor: '#ffffff', borderColor: 'none' });
                            } else if (v === 'white-box') {
                              updateSelectedArch({ bgColor: '#ffffff', borderColor: '#0f172a' });
                            } else if (v === 'red-box') {
                              updateSelectedArch({ bgColor: '#ffffff', borderColor: '#dc2626' });
                            } else if (v === 'blue-box') {
                              updateSelectedArch({ bgColor: '#eff6ff', borderColor: '#1d4ed8' });
                            } else if (v === 'yellow') {
                              updateSelectedArch({ bgColor: '#fef3c7', borderColor: '#b45309' });
                            }
                          }}
                          className="px-2 py-1 rounded bg-slate-800 border border-slate-700 text-white text-xs"
                        >
                          <option value="transparent">بدون خلفية</option>
                          <option value="white-bg">خلفية بيضاء</option>
                          <option value="white-box">إطار أسود</option>
                          <option value="red-box">إطار أحمر</option>
                          <option value="blue-box">إطار أزرق</option>
                          <option value="yellow">تمييز أصفر</option>
                        </select>
                      </div>

                      <div className="flex items-center gap-1">
                        <span className="text-slate-400">{tr('الطبقة:', 'Layer:')}</span>
                        <select
                          value={getArchElementLayer(selectedArch)}
                          onChange={(e) =>
                            updateSelectedArch({ layer: e.target.value as DrawingLayerKey })
                          }
                          className="px-2 py-1 rounded bg-slate-800 border border-slate-700 text-white text-xs"
                        >
                          <option value="texts">{tr('النصوص والعناوين', 'Titles & Texts')}</option>
                          <option value="notes">{tr('الملاحظات والتنبيهات', 'Notes & Alerts')}</option>
                        </select>
                      </div>
                    </>
                  )}

                  {selectedArch.width !== undefined && (
                    <div className="flex items-center gap-1">
                      <span className="text-slate-400">العرض:</span>
                      <input
                        type="number"
                        min={10}
                        max={800}
                        step={5}
                        value={Math.round(selectedArch.width)}
                        onChange={(e) =>
                          updateSelectedArch({ width: Math.max(10, Number(e.target.value) || 20) })
                        }
                        className="w-16 px-1.5 py-1 rounded bg-slate-800 border border-slate-700 text-white font-mono text-center"
                      />
                    </div>
                  )}

                  {selectedArch.height !== undefined && (
                    <div className="flex items-center gap-1">
                      <span className="text-slate-400">الارتفاع:</span>
                      <input
                        type="number"
                        min={10}
                        max={650}
                        step={5}
                        value={Math.round(selectedArch.height)}
                        onChange={(e) =>
                          updateSelectedArch({ height: Math.max(10, Number(e.target.value) || 20) })
                        }
                        className="w-16 px-1.5 py-1 rounded bg-slate-800 border border-slate-700 text-white font-mono text-center"
                      />
                    </div>
                  )}

                  {(selectedArch.type === 'wall' ||
                    selectedArch.type === 'room' ||
                    selectedArch.type === 'arrow') && (
                    <div className="flex items-center gap-1">
                      <span className="text-slate-400">السماكة:</span>
                      <select
                        value={selectedArch.thickness || 3}
                        onChange={(e) => updateSelectedArch({ thickness: Number(e.target.value) })}
                        className="px-2 py-1 rounded bg-slate-800 border border-slate-700 text-white font-mono"
                      >
                        <option value={2}>2px (خفيف)</option>
                        <option value={3}>3px (داخلي)</option>
                        <option value={5}>5px (رئيسي)</option>
                        <option value={7}>7px (خارجي)</option>
                      </select>
                    </div>
                  )}

                  {(selectedArch.type === 'door' ||
                    selectedArch.type === 'window' ||
                    selectedArch.type === 'stairs' ||
                    selectedArch.type === 'lift' ||
                    selectedArch.type === 'parking' ||
                    selectedArch.type === 'title' ||
                    selectedArch.type === 'label') && (
                    <div className="flex items-center gap-1.5">
                      <RotateCw className="w-3.5 h-3.5 text-slate-400" />
                      <input
                        type="range"
                        min={0}
                        max={355}
                        step={15}
                        value={selectedArch.rotation || 0}
                        onChange={(e) => updateSelectedArch({ rotation: Number(e.target.value) })}
                        className="w-20 accent-blue-500"
                      />
                      <span className="font-mono tabular-nums w-8">{selectedArch.rotation || 0}°</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateSelectedArch({ rotation: ((selectedArch.rotation || 0) + 90) % 360 })
                        }
                        className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 font-mono cursor-pointer"
                      >
                        +90°
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={duplicateSelectedArch}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-white font-semibold cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    تكرار
                  </button>
                  <button
                    type="button"
                    onClick={deleteSelected}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-red-600 hover:bg-red-700 text-white font-semibold cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    حذف
                  </button>
                </div>
              </div>
            )}

            {/* Properties Inspector for Selected Camera */}
            {selectedCam && (
              <div className="p-3 bg-slate-900 text-white rounded-lg flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-bold text-slate-300">الكاميرا المحددة:</span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-slate-400">الرقم:</span>
                    <input
                      type="text"
                      dir="ltr"
                      value={selectedCam.label}
                      onChange={(e) =>
                        updateActiveSheet((s) => ({
                          ...s,
                          cameras: s.cameras.map((c) =>
                            c.id === selectedCam.id ? { ...c, label: e.target.value } : c
                          ),
                        }))
                      }
                      className="w-16 px-2 py-1 rounded bg-slate-800 border border-slate-700 text-white font-mono text-center"
                    />
                  </div>

                  {selectedCam.type !== 'SYSTEM' && (
                    <div className="flex items-center gap-1.5">
                      <span className="text-slate-400">النوع:</span>
                      <select
                        dir="ltr"
                        value={selectedCam.type}
                        onChange={(e) =>
                          updateActiveSheet((s) => ({
                            ...s,
                            cameras: s.cameras.map((c) =>
                              c.id === selectedCam.id
                                ? { ...c, type: e.target.value as PlacedSymbolType }
                                : c
                            ),
                          }), true)
                        }
                        className="px-2 py-1 rounded bg-slate-800 border border-slate-700 text-white text-xs font-mono"
                      >
                        {LEGEND_DEFINITIONS.map((def) => (
                          <option key={def.type} value={def.type}>
                            {def.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  {selectedCam.type !== 'SYSTEM' && (
                    <div className="flex items-center gap-2">
                      <RotateCw className="w-3.5 h-3.5 text-slate-400" />
                      <input
                        type="range"
                        min={0}
                        max={355}
                        step={5}
                        value={selectedCam.rotation}
                        onChange={(e) =>
                          updateActiveSheet((s) => ({
                            ...s,
                            cameras: s.cameras.map((c) =>
                              c.id === selectedCam.id
                                ? { ...c, rotation: Number(e.target.value) }
                                : c
                            ),
                          }))
                        }
                        className="w-28 accent-blue-500"
                      />
                      <span className="font-mono tabular-nums w-9">{selectedCam.rotation}°</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateActiveSheet((s) => ({
                            ...s,
                            cameras: s.cameras.map((c) =>
                              c.id === selectedCam.id
                                ? { ...c, rotation: (c.rotation + 45) % 360 }
                                : c
                            ),
                          }))
                        }
                        className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 font-mono cursor-pointer"
                      >
                        +45°
                      </button>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={deleteSelected}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-red-600 hover:bg-red-700 text-white font-semibold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  حذف الرمز
                </button>
              </div>
            )}
          </div>

          {/* Right Toolbox: Segmented Switch between Architectural CAD Tools & CCTV Legend Tools */}
          <div className="xl:col-span-3 bg-white border border-slate-200 rounded-lg p-3 space-y-2.5">
            {/* Always-accessible Select / Move button */}
            <button
              type="button"
              onClick={() => setTool({ kind: 'select' })}
              className={`w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md text-xs font-bold border transition-colors cursor-pointer ${
                tool.kind === 'select'
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              <MousePointer2 className="w-4 h-4 shrink-0" />
              <span>{tr('تحديد وتحريك العناصر (Select)', 'Select & Move Elements')}</span>
            </button>

            {/* Mode Switch Tabs: Arch CAD, Texts, Cameras, and Layers */}
            <div className="grid grid-cols-4 gap-1 p-1 bg-slate-100 rounded-md text-[11px]">
              <button
                type="button"
                onClick={() => setPaletteTab('arch')}
                className={`py-1.5 rounded font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  paletteTab === 'arch'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tr('رسم', 'Draw')}
              </button>
              <button
                type="button"
                onClick={() => setPaletteTab('texts')}
                className={`py-1.5 rounded font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  paletteTab === 'texts'
                    ? 'bg-white text-blue-800 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tr('النصوص', 'Texts')}
              </button>
              <button
                type="button"
                onClick={() => setPaletteTab('cameras')}
                className={`py-1.5 rounded font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  paletteTab === 'cameras'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tr('كاميرات', 'Cams')}
              </button>
              <button
                type="button"
                onClick={() => setPaletteTab('layers')}
                className={`py-1.5 rounded font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  paletteTab === 'layers'
                    ? 'bg-white text-blue-800 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tr('الطبقات', 'Layers')}
              </button>
            </div>

            {paletteTab === 'layers' ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                  <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-blue-700" />
                    <span>{tr('إدارة طبقات المخطط', 'Floor Plan Layers')}</span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setAllLayersVisibility(true)}
                      className="font-semibold text-blue-700 hover:text-blue-900 cursor-pointer"
                    >
                      {tr('إظهار الكل', 'Show All')}
                    </button>
                    <span className="text-slate-300" aria-hidden="true">|</span>
                    <button
                      type="button"
                      onClick={() => setAllLayersVisibility(false)}
                      className="font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      {tr('إخفاء الكل', 'Hide All')}
                    </button>
                  </div>
                </div>

                <div className="divide-y divide-slate-100 border border-slate-200 rounded-md bg-white overflow-hidden">
                  {LAYER_DEFINITIONS.map((layer) => {
                    const isVisible = activeLayerVisibility[layer.key];
                    const isLocked = Boolean(activeLockedLayers[layer.key]);
                    const itemCount = getLayerCount(layer.key);

                    return (
                      <div
                        key={layer.key}
                        className={`flex items-center justify-between gap-2 px-2.5 py-2 transition-colors ${
                          isVisible ? 'bg-white hover:bg-slate-50/80' : 'bg-slate-50/70'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => toggleLayerVisibility(layer.key)}
                          className={`flex-1 flex items-center gap-2.5 min-w-0 cursor-pointer ${
                            isEn ? 'text-left' : 'text-right'
                          }`}
                          title={
                            isVisible
                              ? tr('انقر لإخفاء هذه الطبقة', 'Click to hide this layer')
                              : tr('انقر لإظهار هذه الطبقة', 'Click to show this layer')
                          }
                        >
                          <span
                            className={`w-7 h-7 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                              isVisible
                                ? 'bg-blue-50 border-blue-200 text-blue-700'
                                : 'bg-slate-100 border-slate-200 text-slate-400'
                            }`}
                          >
                            {isVisible ? (
                              <Eye className="w-3.5 h-3.5" />
                            ) : (
                              <EyeOff className="w-3.5 h-3.5" />
                            )}
                          </span>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span
                                className="w-2 h-2 rounded-xs shrink-0"
                                style={{
                                  backgroundColor: isVisible ? layer.accent : '#cbd5e1',
                                }}
                              />
                              <span
                                className={`text-xs font-bold truncate ${
                                  isVisible
                                    ? 'text-slate-900'
                                    : 'text-slate-400 line-through'
                                }`}
                              >
                                {isEn ? layer.labelEn : layer.labelAr}
                              </span>
                            </div>
                            <div className="text-[10px] text-slate-500 truncate mt-0.5">
                              {isVisible
                                ? isEn
                                  ? layer.descEn
                                  : layer.descAr
                                : tr('طبقة مخفية على المخطط', 'Hidden on floor plan')}
                            </div>
                          </div>
                        </button>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span
                            className="font-mono text-[11px] font-bold tabular-nums text-slate-500 min-w-[20px] text-center"
                            title={tr('عدد العناصر في الطبقة', 'Items on this layer')}
                          >
                            {itemCount}
                          </span>

                          {layer.key !== 'background' && (
                            <button
                              type="button"
                              onClick={() => toggleLayerLock(layer.key)}
                              className={`p-1.5 rounded border transition-colors cursor-pointer ${
                                isLocked
                                  ? 'bg-amber-50 border-amber-300 text-amber-700'
                                  : 'bg-white border-slate-200 text-slate-400 hover:text-slate-700'
                              }`}
                              title={
                                isLocked
                                  ? tr('فك قفل الطبقة للتحريك والتعديل', 'Unlock layer for editing')
                                  : tr('قفل الطبقة لمنع التحريك غير المقصود', 'Lock layer to prevent accidental edits')
                              }
                            >
                              {isLocked ? (
                                <Lock className="w-3.5 h-3.5" />
                              ) : (
                                <Unlock className="w-3.5 h-3.5" />
                              )}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="text-[11px] text-slate-500 leading-relaxed flex items-start gap-1.5">
                  <StickyNote className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span>
                    {tr(
                      'يمكنك إخفاء أي طبقة مؤقتاً للتركيز أثناء الرسم، أو قفل طبقة الجدران لمنع تحريكها أثناء توزيع الكاميرات. تنعكس الطبقات المخفية أيضاً عند التصدير.',
                      'Toggle layer visibility to focus while drawing, or lock Walls to avoid moving them while placing cameras. Hidden layers are also respected on export.'
                    )}
                  </span>
                </div>
              </div>
            ) : paletteTab === 'arch' ? (
              <div className="space-y-1.5">
                {ARCH_TOOLS.map((item) => {
                  const active = tool.kind === 'arch' && tool.type === item.type;
                  return (
                    <button
                      key={item.type}
                      type="button"
                      onClick={() => setTool({ kind: 'arch', type: item.type })}
                      className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-xs border transition-colors cursor-pointer text-right ${
                        active
                          ? 'bg-blue-50 border-blue-600 text-blue-950 font-bold'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <span className={active ? 'text-blue-700' : 'text-slate-500'}>
                        {item.icon}
                      </span>
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            ) : paletteTab === 'texts' ? (
              <div className="space-y-3">
                {/* 1. Choose Text Type */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-slate-700">1. نوع النص:</div>
                  <div className="grid grid-cols-1 gap-1.5">
                    {TEXT_TEMPLATES.map((tpl) => {
                      const isActive = sidebarTextKind === tpl.kind;
                      const icon =
                        tpl.kind === 'project_title' ? (
                          <Heading className="w-4 h-4 shrink-0" />
                        ) : tpl.kind === 'camera_note' ? (
                          <Camera className="w-4 h-4 shrink-0" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 shrink-0" />
                        );
                      return (
                        <button
                          key={tpl.kind}
                          type="button"
                          onClick={() => selectSidebarTextKind(tpl.kind)}
                          className={`w-full flex items-center gap-2 px-2.5 py-2 rounded-md text-xs border text-right transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-blue-50 border-blue-600 text-blue-950 font-bold'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <span style={{ color: tpl.defaultColor }}>{icon}</span>
                          <div className="min-w-0 flex-1">
                            <div className="font-bold leading-tight">{tpl.titleAr}</div>
                            <div className="text-[10px] text-slate-500 truncate mt-0.5">
                              {tpl.descAr}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Custom Text Content */}
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">
                    2. محتوى النص:
                  </label>
                  <textarea
                    rows={2}
                    dir="auto"
                    value={sidebarTextContent}
                    onChange={(e) => setSidebarTextContent(e.target.value)}
                    placeholder={
                      (
                        TEXT_TEMPLATES.find((t) => t.kind === sidebarTextKind) ||
                        TEXT_TEMPLATES[0]
                      ).defaultText(project.facilityName)
                    }
                    className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 bg-white text-xs text-slate-900 font-semibold resize-none focus:outline-none focus:border-blue-600"
                  />
                </div>

                {/* 3. Color & Font Size Controls */}
                <div className="space-y-2.5 pt-2 border-t border-slate-100">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <span className="text-[11px] font-bold text-slate-700">3. لون النص:</span>
                      <span className="text-[10px] font-mono text-slate-500 uppercase" dir="ltr">
                        {sidebarTextColor}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {TEXT_COLOR_SWATCHES.map((sw) => (
                        <button
                          key={sw.hex}
                          type="button"
                          onClick={() => setSidebarTextColor(sw.hex)}
                          title={sw.name}
                          className={`w-6 h-6 rounded-full border-2 cursor-pointer transition-transform ${
                            sidebarTextColor === sw.hex
                              ? 'border-blue-600 scale-110'
                              : 'border-white ring-1 ring-slate-200'
                          }`}
                          style={{ backgroundColor: sw.hex }}
                        />
                      ))}
                      <label
                        title="اختيار لون مخصص"
                        className="w-6 h-6 rounded-full border border-slate-300 overflow-hidden cursor-pointer flex items-center justify-center bg-slate-50"
                      >
                        <input
                          type="color"
                          value={sidebarTextColor}
                          onChange={(e) => setSidebarTextColor(e.target.value)}
                          className="w-8 h-8 cursor-pointer border-0 p-0 bg-transparent"
                        />
                      </label>
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[11px] font-bold text-slate-700">4. حجم الخط:</span>
                      <span className="text-xs font-mono font-bold text-slate-900 tabular-nums" dir="ltr">
                        {sidebarTextSize}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={36}
                      step={1}
                      value={sidebarTextSize}
                      onChange={(e) => setSidebarTextSize(Number(e.target.value))}
                      className="w-full accent-blue-700 cursor-pointer"
                    />
                  </div>
                </div>

                {/* 4. Draggable Live Preview Card */}
                {(() => {
                  const activeTpl =
                    TEXT_TEMPLATES.find((t) => t.kind === sidebarTextKind) || TEXT_TEMPLATES[0];
                  const previewLabel =
                    sidebarTextContent.trim() || activeTpl.defaultText(project.facilityName);

                  return (
                    <div className="pt-2 border-t border-slate-100 space-y-2">
                      <div className="text-[11px] font-bold text-blue-900">
                        اسحب البطاقة وأفلتها في أي مكان على المخطط:
                      </div>

                      <div
                        draggable
                        onDragStart={(e) =>
                          startDraggingSidebarText(e, {
                            kind: sidebarTextKind,
                            text: previewLabel,
                            color: sidebarTextColor,
                            fontSize: sidebarTextSize,
                          })
                        }
                        className="group p-2.5 rounded-md border-2 border-dashed cursor-grab active:cursor-grabbing flex items-center gap-2 transition-colors hover:shadow-xs select-none"
                        style={{
                          backgroundColor: activeTpl.bgColor,
                          borderColor:
                            sidebarTextKind === 'project_title'
                              ? sidebarTextColor
                              : activeTpl.borderColor,
                        }}
                      >
                        <GripVertical className="w-4 h-4 text-slate-400 shrink-0 group-hover:text-slate-700" />
                        <div
                          dir="auto"
                          className="flex-1 text-center font-bold leading-snug break-words"
                          style={{
                            color: sidebarTextColor,
                            fontSize: `${Math.min(18, Math.max(11, sidebarTextSize * 0.8))}px`,
                          }}
                        >
                          {previewLabel}
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() =>
                          createTextElementFromDrop(
                            sidebarTextKind,
                            CAD_WIDTH / 2,
                            CAD_HEIGHT / 2,
                            previewLabel,
                            sidebarTextColor,
                            sidebarTextSize
                          )
                        }
                        className="w-full py-1.5 text-[11px] font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md cursor-pointer transition-colors"
                      >
                        أو انقر لإدراج النص في منتصف المخطط
                      </button>

                      {/* Quick Draggable One-Step Cards for all 3 types */}
                      <div className="pt-2 border-t border-slate-100 space-y-1.5">
                        <div className="text-[10px] font-semibold text-slate-500">
                          سحب سريع مباشر:
                        </div>
                        {TEXT_TEMPLATES.map((tpl) => {
                          const defaultTxt = tpl.defaultText(project.facilityName);
                          return (
                            <div
                              key={`quick-drag-${tpl.kind}`}
                              draggable
                              onDragStart={(e) =>
                                startDraggingSidebarText(e, {
                                  kind: tpl.kind,
                                  text: defaultTxt,
                                  color: tpl.defaultColor,
                                  fontSize: tpl.defaultSize,
                                })
                              }
                              className="px-2 py-1.5 rounded border border-slate-200 bg-slate-50 hover:bg-white hover:border-blue-400 flex items-center justify-between gap-2 cursor-grab active:cursor-grabbing text-[11px] select-none"
                            >
                              <div className="flex items-center gap-1.5 min-w-0">
                                <GripVertical className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                <span
                                  className="font-bold truncate"
                                  style={{ color: tpl.defaultColor }}
                                >
                                  {tpl.titleAr}
                                </span>
                              </div>
                              <span className="font-mono text-[10px] text-slate-400 shrink-0" dir="ltr">
                                {tpl.defaultSize}px
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })()}
              </div>
            ) : (
              <div className="space-y-1.5">
                {LEGEND_DEFINITIONS.map((def) => {
                  const count = legendCounts ? legendCounts[def.type] : 0;
                  const active = tool.kind === 'camera' && tool.type === def.type;
                  return (
                    <button
                      key={def.type}
                      type="button"
                      onClick={() => setTool({ kind: 'camera', type: def.type })}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md text-xs border transition-colors cursor-pointer ${
                        active
                          ? 'bg-blue-50 border-blue-600 text-blue-950 font-bold'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <CameraLegendSymbolSvg type={def.type} size={22} />
                        <span className="truncate">{def.shortAr}</span>
                      </div>
                      <span className="font-mono font-bold tabular-nums text-slate-900 shrink-0">
                        {count}
                      </span>
                    </button>
                  );
                })}

                <button
                  type="button"
                  onClick={() => setTool({ kind: 'camera', type: 'SYSTEM' })}
                  className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md text-xs border transition-colors cursor-pointer ${
                    tool.kind === 'camera' && tool.type === 'SYSTEM'
                      ? 'bg-blue-50 border-blue-600 text-blue-950 font-bold'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <CameraLegendSymbolSvg type="SYSTEM" size={22} />
                    <span>موقع النظام (SYSTEM / NVR)</span>
                  </div>
                </button>
              </div>
            )}

            <div className="pt-2.5 border-t border-slate-100 text-[11px] text-slate-500 leading-relaxed">
              اختصارات: <span className="font-mono font-semibold">Ctrl+Z</span> للتراجع ·{' '}
              <span className="font-mono font-semibold">Delete</span> للحذف ·{' '}
              <span className="font-mono font-semibold">Esc</span> للتحديد.
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
