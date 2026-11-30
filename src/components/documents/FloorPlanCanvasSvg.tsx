import React, { useRef, useState } from 'react';
import {
  ArchElement,
  DrawingLayerKey,
  FloorPlanSheet,
  LayerVisibility,
  PlacedCamera,
  PlacedSymbolType,
} from '../../types/project';

export const CAD_WIDTH = 1000;
export const CAD_HEIGHT = 700;

export const DEFAULT_LAYER_VISIBILITY: LayerVisibility = {
  cameras: true, walls: true, openings: true, texts: true, notes: true, background: true,
};

export function getArchElementLayer(el: ArchElement): DrawingLayerKey {
  if (el.layer) return el.layer;
  switch (el.type) {
    case 'wall': case 'room': case 'column': return 'walls';
    case 'door': case 'window': case 'stairs': case 'lift': case 'parking': return 'openings';
    case 'arrow': return 'notes';
    case 'title': return 'texts';
    case 'label': {
      if (el.textRole === 'camera_note' || el.textRole === 'alert') return 'notes';
      if (el.bgColor === '#eff6ff' || el.bgColor === '#fef2f2' || el.bgColor === '#fef3c7' || el.borderColor === '#1d4ed8' || el.borderColor === '#dc2626' || el.borderColor === '#b45309') return 'notes';
      return 'texts';
    }
    default: return 'walls';
  }
}

interface Props {
  sheet: FloorPlanSheet;
  showGrid?: boolean;
  showFovCones?: boolean;
  interactive?: boolean;
  layerVisibility?: Partial<LayerVisibility>;
  lockedLayers?: Partial<Record<DrawingLayerKey, boolean>>;
  selectedId?: string | null;
  selectedKind?: 'arch' | 'camera' | null;
  draftElement?: ArchElement | null;
  onPointerDownArch?: (e: React.PointerEvent, el: ArchElement) => void;
  onDoubleClickArch?: (e: React.MouseEvent, el: ArchElement) => void;
  onPointerDownHandle?: (e: React.PointerEvent, el: ArchElement, handle: 'start' | 'end') => void;
  onPointerDownCamera?: (e: React.PointerEvent, cam: PlacedCamera) => void;
  onMoveCamera?: (id: string, x: number, y: number) => void; // <--- أضفنا هذا
}

function renderCameraSvgShape(type: PlacedSymbolType, rotation: number, showFov: boolean) {
    // ... (نفس الكود السابق لرسم أشكال الكاميرات) ...
    if (type === 'SYSTEM') {
        return (
          <g>
            <rect x={-30} y={-11} width={60} height={22} rx={2} fill="#ffffff" stroke="#dc2626" strokeWidth={1.8} />
            <text x={0} y={4} textAnchor="middle" fill="#0f172a" fontSize={11} fontWeight={800} fontFamily="Arial, sans-serif">SYSTEM</text>
          </g>
        );
    }
    const isDome = type === 'WDR_DOME_4MP' || type === 'WDR_DOME_4MP_VF' || type === 'DOME_2MP' || type === 'DOME_4MP';
    const isVf = type === 'WDR_DOME_4MP_VF' || type === 'WDR_BULLET_4MP_VF';
    const fovFill = isVf ? 'rgba(124,58,237,0.13)' : type === 'DOME_2MP' ? 'rgba(220,38,38,0.12)' : 'rgba(29,78,216,0.12)';
    const fovStroke = isVf ? 'rgba(124,58,237,0.45)' : type === 'DOME_2MP' ? 'rgba(220,38,38,0.35)' : 'rgba(29,78,216,0.35)';
    const fovCone = showFov ? (
        <path d={ isDome ? (isVf ? 'M 0 0 L -22 -74 A 78 78 0 0 1 22 -74 Z' : 'M 0 0 L -24 -56 A 60 60 0 0 1 24 -56 Z') : (isVf ? 'M 12 0 L 88 -24 A 92 92 0 0 1 88 24 Z' : 'M 10 0 L 66 -26 A 70 70 0 0 1 66 26 Z') }
        fill={fovFill} stroke={fovStroke} strokeWidth={0.9} strokeDasharray="3 2" pointerEvents="none" />
      ) : null;

    if (isDome) {
        if (type === 'WDR_DOME_4MP_VF') {
          return (
            <g transform={`rotate(${rotation})`}>
              {fovCone}
              <circle cx={0} cy={0} r={15.2} fill="#f5f3ff" stroke="#7c3aed" strokeWidth={1.7} strokeDasharray="4 1.5" />
              <circle cx={0} cy={0} r={11.8} fill="#ffffff" stroke="#dc2626" strokeWidth={1.6} />
              <circle cx={0} cy={0} r={8.2} fill="#0284c7" />
              <path d="M 0 -14.5 L 5.5 -4 L -5.5 -4 Z" fill="#ffffff" opacity={0.94} />
              <circle cx={0} cy={0} r={4} fill="none" stroke="#ffffff" strokeWidth={1.2} />
              <circle cx={0} cy={0} r={1.6} fill="#7c3aed" />
            </g>
          );
        }
        if (type === 'WDR_DOME_4MP') {
          return (
            <g transform={`rotate(${rotation})`}>
              {fovCone}
              <circle cx={0} cy={0} r={14} fill="#ffffff" stroke="#dc2626" strokeWidth={2} />
              <circle cx={0} cy={0} r={11.4} fill="none" stroke="#38bdf8" strokeWidth={1.1} />
              <circle cx={0} cy={0} r={9.2} fill="#1d4ed8" />
              <path d="M 0 -13.5 L 5.5 -3.5 L -5.5 -3.5 Z" fill="#ffffff" opacity={0.92} />
              <circle cx={0} cy={0} r={2.8} fill="#ffffff" />
            </g>
          );
        }
        const ringColor = type === 'DOME_4MP' ? '#1d4ed8' : '#dc2626';
        const fillColor = type === 'DOME_4MP' ? '#1d4ed8' : '#dc2626';
        const innerBg = type === 'DOME_4MP' ? '#dbeafe' : '#fee2e2';
        return (
          <g transform={`rotate(${rotation})`}>
            {fovCone}
            <circle cx={0} cy={0} r={14} fill={innerBg} stroke={ringColor} strokeWidth={2} />
            <circle cx={0} cy={0} r={9.5} fill={fillColor} />
            <path d="M 0 -13.5 L 5.5 -3.5 L -5.5 -3.5 Z" fill="#ffffff" opacity={0.9} />
            <circle cx={0} cy={0} r={2.8} fill="#ffffff" />
          </g>
        );
    }

    if (type === 'WDR_BULLET_4MP_VF') {
        return (
          <g transform={`rotate(${rotation})`}>
            {fovCone}
            <line x1={-15} y1={0} x2={-10} y2={0} stroke="#7c3aed" strokeWidth={2.1} />
            <line x1={-15} y1={-6} x2={-15} y2={6} stroke="#7c3aed" strokeWidth={2.1} />
            <rect x={-10} y={-7.5} width={16.5} height={15} rx={1.5} fill="#f5f3ff" stroke="#7c3aed" strokeWidth={1.8} />
            <rect x={0.2} y={-7.5} width={3.6} height={15} fill="#dc2626" />
            <circle cx={-4.6} cy={0} r={2.2} fill="#0284c7" />
            <polygon points="6.5,-5.5 15,-9 15,9 6.5,5.5" fill="#ffffff" stroke="#dc2626" strokeWidth={1.7} />
          </g>
        );
    }
    let bodyFill = '#1e1b6b'; let strokeColor = '#0f172a';
    if (type === 'WDR_BULLET_4MP') { bodyFill = '#ffffff'; strokeColor = '#dc2626'; }
    else if (type === 'BULLET_2MP') { bodyFill = '#111827'; strokeColor = '#111827'; }
    else if (type === 'BULLET_4MP') { bodyFill = '#1d4ed8'; strokeColor = '#dc2626'; }
    return (
        <g transform={`rotate(${rotation})`}>
        {fovCone}
        <line x1={-13} y1={0} x2={-7} y2={0} stroke={strokeColor} strokeWidth={2.2} />
        <line x1={-13} y1={-6} x2={-13} y2={6} stroke={strokeColor} strokeWidth={2.2} />
        <rect x={-7} y={-7} width={14} height={14} rx={1.5} fill={bodyFill} stroke={strokeColor} strokeWidth={1.8} />
        <polygon points="7,-5 14,-8 14,8 7,5" fill={bodyFill} stroke={strokeColor} strokeWidth={1.6} />
        {type === 'WDR_BULLET_4MP' && <circle cx={0} cy={0} r={2.2} fill="#0284c7" />}
        {type === 'BULLET_COLORVU_4MP' && <circle cx={0} cy={0} r={2.2} fill="#60a5fa" />}
      </g>
    );
}

function renderArchElement(
  el: ArchElement, isSelected: boolean, interactive: boolean,
  onPointerDownArch?: (e: React.PointerEvent, el: ArchElement) => void,
  onPointerDownHandle?: (e: React.PointerEvent, el: ArchElement, handle: 'start' | 'end') => void,
  onDoubleClickArch?: (e: React.MouseEvent, el: ArchElement) => void,
  showRoomText = true
) {
  // ... (نفس الكود السابق لرسم العناصر المعمارية، يمكنك نسخه من ملفك الحالي) ...
  // للاختصار، سأفترض أنك ستحتفظ بالكود الموجود لديك هنا. سأركز على تعديل جزء الكاميرات.
  // ...
  return null; // استبدل هذا بالكود الفعلي للعناصر المعمارية
}

export const FloorPlanCanvasSvg: React.FC<Props> = ({
  sheet, showGrid = false, showFovCones = false, interactive = false,
  layerVisibility, lockedLayers, selectedId = null, selectedKind = null,
  draftElement = null, onPointerDownArch, onDoubleClickArch,
  onPointerDownHandle, onPointerDownCamera, onMoveCamera
}) => {
  const elements = sheet.elements || [];
  const imageOpacity = sheet.imageOpacity ?? 1;

  const resolvedVisibility: LayerVisibility = { ...DEFAULT_LAYER_VISIBILITY, ...(sheet.layerVisibility || {}), ...(layerVisibility || {}) };
  const resolvedLocks: Partial<Record<DrawingLayerKey, boolean>> = { ...(sheet.lockedLayers || {}), ...(lockedLayers || {}) };

  const visibleElements = elements.filter((el) => resolvedVisibility[getArchElementLayer(el)]);
  const camerasLocked = Boolean(resolvedLocks.cameras);

  const svgRef = useRef<SVGSVGElement>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingId || !onMoveCamera || !svgRef.current) return;
    const rect = svgRef.current.getBoundingClientRect();
    
    // تحويل إحداثيات الماوس إلى نسبة مئوية (0-100)
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yPct = ((e.clientY - rect.top) / rect.height) * 100;
    
    // تقييد الحركة داخل حدود المخطط
    const clampedX = Math.max(0, Math.min(100, xPct));
    const clampedY = Math.max(0, Math.min(100, yPct));
    
    onMoveCamera(draggingId, clampedX, clampedY);
  };

  const handlePointerUp = () => {
    setDraggingId(null);
  };

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${CAD_WIDTH} ${CAD_HEIGHT}`}
      preserveAspectRatio="xMidYMid meet"
      className="w-full h-full block select-none"
      style={{ backgroundColor: '#ffffff' }}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
    >
      {showGrid && (
        <defs>
          <pattern id="cad-grid-sm" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#e2e8f0" strokeWidth="0.6" />
          </pattern>
          <pattern id="cad-grid-lg" width="100" height="100" patternUnits="userSpaceOnUse">
            <rect width="100" height="100" fill="url(#cad-grid-sm)" />
            <path d="M 100 0 L 0 0 0 100" fill="none" stroke="#cbd5e1" strokeWidth="1" />
          </pattern>
        </defs>
      )}
      {showGrid && <rect width={CAD_WIDTH} height={CAD_HEIGHT} fill="url(#cad-grid-lg)" />}

      {sheet.imageDataUrl && resolvedVisibility.background && (
        <image href={sheet.imageDataUrl} x={20} y={15} width={CAD_WIDTH - 40} height={CAD_HEIGHT - 55} preserveAspectRatio="xMidYMid meet" opacity={imageOpacity} pointerEvents="none" />
      )}

      <g>
        {visibleElements.map((el) => {
          const elLayer = getArchElementLayer(el);
          const elInteractive = interactive && !resolvedLocks[elLayer];
          return renderArchElement(el, selectedKind === 'arch' && selectedId === el.id, elInteractive, onPointerDownArch, onPointerDownHandle, onDoubleClickArch, resolvedVisibility.texts);
        })}
        {draftElement && <g opacity={0.75} pointerEvents="none">{renderArchElement(draftElement, true, false)}</g>}
      </g>

      {resolvedVisibility.cameras && (
        <g>
          {sheet.cameras.map((cam) => {
            const cx = (cam.x / 100) * CAD_WIDTH;
            const cy = (cam.y / 100) * CAD_HEIGHT;
            const isSelected = selectedKind === 'camera' && selectedId === cam.id;
            const tagWidth = Math.max(20, cam.label.length * 7.5 + 8); // تم تعديلها لتناسب الأرقام القصيرة
            const camInteractive = interactive && !camerasLocked;

            return (
              <g
                key={cam.id}
                transform={`translate(${cx}, ${cy})`}
                className={camInteractive ? 'cursor-grab active:cursor-grabbing' : ''}
                onPointerDown={
                  camInteractive ? (e) => {
                    e.stopPropagation();
                    if (onPointerDownCamera) onPointerDownCamera(e, cam);
                    if (onMoveCamera) setDraggingId(cam.id); // بدء السحب
                  } : undefined
                }
              >
                {isSelected && camInteractive && (
                  <circle cx={0} cy={0} r={21} fill="rgba(37,99,235,0.12)" stroke="#2563eb" strokeWidth={2} strokeDasharray="4 2" />
                )}

                {renderCameraSvgShape(cam.type, cam.rotation, showFovCones)}

                {/* التسمية (رقم تسلسلي قصير) */}
                {cam.type !== 'SYSTEM' && (
                  <g transform="translate(-22, -24)">
                    <rect x={-tagWidth / 2} y={-9} width={tagWidth} height={16} fill="#ffffff" stroke="#dc2626" strokeWidth={1.3} />
                    <text x={0} y={3} textAnchor="middle" fill="#0f172a" fontSize={10.5} fontWeight={800} fontFamily="Arial, sans-serif">
                      {cam.label}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </g>
      )}
    </svg>
  );
};