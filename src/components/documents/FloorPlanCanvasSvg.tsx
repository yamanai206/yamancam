import React from 'react';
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
  cameras: true,
  walls: true,
  openings: true,
  texts: true,
  notes: true,
  background: true,
};

export function getArchElementLayer(el: ArchElement): DrawingLayerKey {
  if (el.layer) return el.layer;
  switch (el.type) {
    case 'wall':
    case 'room':
    case 'column':
      return 'walls';
    case 'door':
    case 'window':
    case 'stairs':
    case 'lift':
    case 'parking':
      return 'openings';
    case 'arrow':
      return 'notes';
    case 'title':
      return 'texts';
    case 'label': {
      if (el.textRole === 'camera_note' || el.textRole === 'alert') {
        return 'notes';
      }
      if (
        el.bgColor === '#eff6ff' ||
        el.bgColor === '#fef2f2' ||
        el.bgColor === '#fef3c7' ||
        el.borderColor === '#1d4ed8' ||
        el.borderColor === '#dc2626' ||
        el.borderColor === '#b45309'
      ) {
        return 'notes';
      }
      return 'texts';
    }
    default:
      return 'walls';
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
}

function renderCameraSvgShape(type: PlacedSymbolType, rotation: number, showFov: boolean) {
  if (type === 'SYSTEM') {
    return (
      <g>
        <rect
          x={-30}
          y={-11}
          width={60}
          height={22}
          rx={2}
          fill="#ffffff"
          stroke="#dc2626"
          strokeWidth={1.8}
        />
        <text
          x={0}
          y={4}
          textAnchor="middle"
          fill="#0f172a"
          fontSize={11}
          fontWeight={800}
          fontFamily="Arial, sans-serif"
        >
          SYSTEM
        </text>
      </g>
    );
  }

  const isDome =
    type === 'WDR_DOME_4MP' ||
    type === 'WDR_DOME_4MP_VF' ||
    type === 'DOME_2MP' ||
    type === 'DOME_4MP';
  const isVf = type === 'WDR_DOME_4MP_VF' || type === 'WDR_BULLET_4MP_VF';

  const fovFill = isVf
    ? 'rgba(124,58,237,0.13)'
    : type === 'DOME_2MP'
    ? 'rgba(220,38,38,0.12)'
    : 'rgba(29,78,216,0.12)';
  const fovStroke = isVf
    ? 'rgba(124,58,237,0.45)'
    : type === 'DOME_2MP'
    ? 'rgba(220,38,38,0.35)'
    : 'rgba(29,78,216,0.35)';

  const fovCone = showFov ? (
    <path
      d={
        isDome
          ? isVf
            ? 'M 0 0 L -22 -74 A 78 78 0 0 1 22 -74 Z'
            : 'M 0 0 L -24 -56 A 60 60 0 0 1 24 -56 Z'
          : isVf
          ? 'M 12 0 L 88 -24 A 92 92 0 0 1 88 24 Z'
          : 'M 10 0 L 66 -26 A 70 70 0 0 1 66 26 Z'
      }
      fill={fovFill}
      stroke={fovStroke}
      strokeWidth={0.9}
      strokeDasharray="3 2"
      pointerEvents="none"
    />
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

  let bodyFill = '#1e1b6b';
  let strokeColor = '#0f172a';
  if (type === 'WDR_BULLET_4MP') {
    bodyFill = '#ffffff';
    strokeColor = '#dc2626';
  } else if (type === 'BULLET_2MP') {
    bodyFill = '#111827';
    strokeColor = '#111827';
  } else if (type === 'BULLET_4MP') {
    bodyFill = '#1d4ed8';
    strokeColor = '#dc2626';
  }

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
  el: ArchElement,
  isSelected: boolean,
  interactive: boolean,
  onPointerDownArch?: (e: React.PointerEvent, el: ArchElement) => void,
  onPointerDownHandle?: (e: React.PointerEvent, el: ArchElement, handle: 'start' | 'end') => void,
  onDoubleClickArch?: (e: React.MouseEvent, el: ArchElement) => void,
  showRoomText = true
) {
  const stroke = isSelected ? '#2563eb' : el.color || '#0f172a';
  const cursorClass = interactive ? 'cursor-move' : '';
  const downHandler = interactive && onPointerDownArch ? (e: React.PointerEvent) => onPointerDownArch(e, el) : undefined;
  const dblClickHandler =
    interactive && onDoubleClickArch ? (e: React.MouseEvent) => onDoubleClickArch(e, el) : undefined;

  if (el.type === 'wall') {
    const x2 = el.x2 ?? el.x + 100;
    const y2 = el.y2 ?? el.y;
    const thickness = el.thickness || 5;
    return (
      <g key={el.id} className={cursorClass} onPointerDown={downHandler}>
        {/* Invisible wide hit-area for effortless selection */}
        {interactive && (
          <line x1={el.x} y1={el.y} x2={x2} y2={y2} stroke="transparent" strokeWidth={16} />
        )}
        <line
          x1={el.x}
          y1={el.y}
          x2={x2}
          y2={y2}
          stroke={stroke}
          strokeWidth={thickness}
          strokeLinecap="square"
        />
        {isSelected && interactive && (
          <>
            <circle
              cx={el.x}
              cy={el.y}
              r={6}
              fill="#ffffff"
              stroke="#2563eb"
              strokeWidth={2}
              className="cursor-crosshair"
              onPointerDown={(e) => onPointerDownHandle?.(e, el, 'start')}
            />
            <circle
              cx={x2}
              cy={y2}
              r={6}
              fill="#ffffff"
              stroke="#2563eb"
              strokeWidth={2}
              className="cursor-crosshair"
              onPointerDown={(e) => onPointerDownHandle?.(e, el, 'end')}
            />
          </>
        )}
      </g>
    );
  }

  if (el.type === 'arrow') {
    const x2 = el.x2 ?? el.x + 70;
    const y2 = el.y2 ?? el.y;
    const angle = Math.atan2(y2 - el.y, x2 - el.x);
    const headLen = 11;
    const ax1 = x2 - headLen * Math.cos(angle - Math.PI / 6);
    const ay1 = y2 - headLen * Math.sin(angle - Math.PI / 6);
    const ax2 = x2 - headLen * Math.cos(angle + Math.PI / 6);
    const ay2 = y2 - headLen * Math.sin(angle + Math.PI / 6);
    const arrowColor = isSelected ? '#2563eb' : el.color || '#dc2626';

    return (
      <g key={el.id} className={cursorClass} onPointerDown={downHandler}>
        {interactive && (
          <line x1={el.x} y1={el.y} x2={x2} y2={y2} stroke="transparent" strokeWidth={16} />
        )}
        <line
          x1={el.x}
          y1={el.y}
          x2={x2}
          y2={y2}
          stroke={arrowColor}
          strokeWidth={el.thickness || 2.5}
        />
        <polygon points={`${x2},${y2} ${ax1},${ay1} ${ax2},${ay2}`} fill={arrowColor} />
        {isSelected && interactive && (
          <>
            <circle
              cx={el.x}
              cy={el.y}
              r={5.5}
              fill="#ffffff"
              stroke="#2563eb"
              strokeWidth={2}
              className="cursor-crosshair"
              onPointerDown={(e) => onPointerDownHandle?.(e, el, 'start')}
            />
            <circle
              cx={x2}
              cy={y2}
              r={5.5}
              fill="#ffffff"
              stroke="#2563eb"
              strokeWidth={2}
              className="cursor-crosshair"
              onPointerDown={(e) => onPointerDownHandle?.(e, el, 'end')}
            />
          </>
        )}
      </g>
    );
  }

  if (el.type === 'room') {
    const w = Math.max(10, el.width || 120);
    const h = Math.max(10, el.height || 90);
    const lines = (el.label || '').split('\n').filter(Boolean);
    const fontSize = el.fontSize || 12;

    return (
      <g key={el.id} className={cursorClass} onPointerDown={downHandler} onDoubleClick={dblClickHandler}>
        <rect
          x={el.x}
          y={el.y}
          width={w}
          height={h}
          fill={isSelected ? 'rgba(37, 99, 235, 0.06)' : 'rgba(248, 250, 252, 0.5)'}
          stroke={stroke}
          strokeWidth={el.thickness || 3}
        />
        {showRoomText &&
          lines.map((line, idx) => (
            <text
              key={idx}
              x={el.x + w / 2}
              y={el.y + h / 2 + (idx - (lines.length - 1) / 2) * (fontSize + 3) + 4}
              textAnchor="middle"
              fill="#0f172a"
              fontSize={fontSize}
              fontWeight={700}
              fontFamily="Arial, Cairo, sans-serif"
              pointerEvents="none"
            >
              {line}
            </text>
          ))}
      </g>
    );
  }

  if (el.type === 'door') {
    const w = el.width || 36;
    const rot = el.rotation || 0;
    return (
      <g
        key={el.id}
        transform={`translate(${el.x}, ${el.y}) rotate(${rot})`}
        className={cursorClass}
        onPointerDown={downHandler}
      >
        {/* White wall break */}
        <line x1={0} y1={0} x2={w} y2={0} stroke="#ffffff" strokeWidth={8} />
        {/* Door jamb ticks */}
        <line x1={0} y1={-4} x2={0} y2={4} stroke={stroke} strokeWidth={2} />
        <line x1={w} y1={-4} x2={w} y2={4} stroke={stroke} strokeWidth={2} />
        {/* Open door leaf */}
        <line x1={0} y1={0} x2={0} y2={w} stroke={stroke} strokeWidth={2.2} />
        {/* 90-degree architectural swing arc */}
        <path
          d={`M 0 ${w} A ${w} ${w} 0 0 0 ${w} 0`}
          fill="none"
          stroke={isSelected ? '#2563eb' : '#475569'}
          strokeWidth={1.3}
          strokeDasharray="3 2"
        />
        {interactive && (
          <rect x={-4} y={-6} width={w + 8} height={w + 10} fill="transparent" />
        )}
      </g>
    );
  }

  if (el.type === 'window') {
    const w = el.width || 60;
    const rot = el.rotation || 0;
    return (
      <g
        key={el.id}
        transform={`translate(${el.x}, ${el.y}) rotate(${rot})`}
        className={cursorClass}
        onPointerDown={downHandler}
      >
        <rect x={0} y={-4} width={w} height={8} fill="#ffffff" stroke={stroke} strokeWidth={1.4} />
        <line x1={0} y1={-1.2} x2={w} y2={-1.2} stroke={stroke} strokeWidth={1} />
        <line x1={0} y1={1.2} x2={w} y2={1.2} stroke={stroke} strokeWidth={1} />
        {interactive && <rect x={-4} y={-10} width={w + 8} height={20} fill="transparent" />}
      </g>
    );
  }

  if (el.type === 'stairs') {
    const w = el.width || 70;
    const h = el.height || 95;
    const rot = el.rotation || 0;
    const steps = Math.max(5, Math.floor(h / 10));
    const stepSpacing = h / steps;
    const cx = el.x + w / 2;
    const cy = el.y + h / 2;

    return (
      <g
        key={el.id}
        transform={`rotate(${rot} ${cx} ${cy})`}
        className={cursorClass}
        onPointerDown={downHandler}
      >
        <rect
          x={el.x}
          y={el.y}
          width={w}
          height={h}
          fill="#ffffff"
          stroke={stroke}
          strokeWidth={2.2}
        />
        {/* Step treads */}
        {Array.from({ length: steps - 1 }).map((_, idx) => {
          const sy = el.y + (idx + 1) * stepSpacing;
          return (
            <line
              key={idx}
              x1={el.x}
              y1={sy}
              x2={el.x + w}
              y2={sy}
              stroke={isSelected ? '#2563eb' : '#475569'}
              strokeWidth={1.1}
            />
          );
        })}
        {/* Center handrail divider + UP arrow */}
        <line x1={cx} y1={el.y + 8} x2={cx} y2={el.y + h - 8} stroke={stroke} strokeWidth={1.6} />
        <polyline
          points={`${cx - 6},${el.y + 18} ${cx},${el.y + 8} ${cx + 6},${el.y + 18}`}
          fill="none"
          stroke={stroke}
          strokeWidth={1.8}
        />
        {el.label && (
          <text
            x={cx}
            y={el.y + h - 4}
            textAnchor="middle"
            fill="#0f172a"
            fontSize={8.5}
            fontWeight={700}
            fontFamily="Arial, sans-serif"
          >
            {el.label}
          </text>
        )}
      </g>
    );
  }

  if (el.type === 'lift') {
    const w = el.width || 48;
    const h = el.height || 52;
    const rot = el.rotation || 0;
    const cx = el.x + w / 2;
    const cy = el.y + h / 2;
    return (
      <g
        key={el.id}
        transform={`rotate(${rot} ${cx} ${cy})`}
        className={cursorClass}
        onPointerDown={downHandler}
      >
        <rect
          x={el.x}
          y={el.y}
          width={w}
          height={h}
          fill="#f8fafc"
          stroke={stroke}
          strokeWidth={2.4}
        />
        <line x1={el.x} y1={el.y} x2={el.x + w} y2={el.y + h} stroke="#64748b" strokeWidth={1.1} />
        <line x1={el.x + w} y1={el.y} x2={el.x} y2={el.y + h} stroke="#64748b" strokeWidth={1.1} />
        <rect x={cx - 17} y={cy - 7} width={34} height={14} fill="#ffffff" />
        <text
          x={cx}
          y={cy + 3.5}
          textAnchor="middle"
          fill="#0f172a"
          fontSize={9}
          fontWeight={800}
          fontFamily="Arial, sans-serif"
        >
          {el.label || 'LIFT'}
        </text>
      </g>
    );
  }

  if (el.type === 'parking') {
    const w = el.width || 52;
    const h = el.height || 85;
    const rot = el.rotation || 0;
    const cx = el.x + w / 2;
    const cy = el.y + h / 2;
    return (
      <g
        key={el.id}
        transform={`rotate(${rot} ${cx} ${cy})`}
        className={cursorClass}
        onPointerDown={downHandler}
      >
        {/* Bay lines */}
        <rect
          x={el.x}
          y={el.y}
          width={w}
          height={h}
          fill="rgba(241,245,249,0.35)"
          stroke={isSelected ? '#2563eb' : '#64748b'}
          strokeWidth={1.2}
          strokeDasharray="4 2"
        />
        {/* Clean CAD Top-Down Car Outline */}
        <g transform={`translate(${cx}, ${cy})`}>
          <rect
            x={-15}
            y={-30}
            width={30}
            height={60}
            rx={8}
            fill="#ffffff"
            stroke={isSelected ? '#2563eb' : '#334155'}
            strokeWidth={1.4}
          />
          {/* Windshield & Rear glass */}
          <path d="M -11 -14 Q 0 -18 11 -14 L 9 -4 Q 0 -6 -9 -4 Z" fill="#e2e8f0" stroke="#475569" strokeWidth={1} />
          <path d="M -10 15 Q 0 18 10 15 L 9 7 Q 0 9 -9 7 Z" fill="#e2e8f0" stroke="#475569" strokeWidth={1} />
        </g>
      </g>
    );
  }

  if (el.type === 'column') {
    const w = el.width || 18;
    const h = el.height || 18;
    return (
      <g key={el.id} className={cursorClass} onPointerDown={downHandler}>
        <rect
          x={el.x}
          y={el.y}
          width={w}
          height={h}
          fill={isSelected ? '#2563eb' : '#0f172a'}
          stroke={stroke}
          strokeWidth={1}
        />
      </g>
    );
  }

  // Title Heading or Text Label Annotation (supports Arabic/English, multi-line, rotation, box/background)
  const isTitle = el.type === 'title';
  const fontSize = el.fontSize || (isTitle ? 18 : 13);
  const fontWeight = el.fontWeight === 'normal' ? 500 : 700;
  const rot = el.rotation || 0;
  const rawText = (el.label || (isTitle ? 'FLOOR TITLE' : 'TEXT LABEL')).trim() || (isTitle ? 'FLOOR TITLE' : 'TEXT');
  const lines = rawText.split('\n');
  const lineHeight = fontSize * 1.32;
  const maxChars = Math.max(4, ...lines.map((l) => l.length));
  // Generous width estimate that fits both Latin uppercase and Arabic scripts
  const padX = isTitle ? 14 : 8;
  const padY = isTitle ? 7 : 5;
  const estTextW = Math.max(fontSize * 3.5, maxChars * fontSize * 0.66);
  const boxW = estTextW + padX * 2;
  const boxH = lines.length * lineHeight + padY * 2;

  const hasBg = Boolean(el.bgColor && el.bgColor !== 'transparent');
  const hasBorder = Boolean(el.borderColor && el.borderColor !== 'none' && el.borderColor !== 'transparent');
  const fillBg = hasBg ? el.bgColor : isTitle ? '#ffffff' : 'transparent';
  const strokeBorder = isSelected
    ? '#2563eb'
    : hasBorder
    ? el.borderColor
    : isTitle
    ? el.color || '#0f172a'
    : 'none';
  const borderWidth = isSelected ? 1.5 : isTitle ? 1.5 : hasBorder ? 1.2 : 0;

  return (
    <g
      key={el.id}
      transform={`translate(${el.x}, ${el.y}) rotate(${rot})`}
      className={cursorClass}
      onPointerDown={downHandler}
      onDoubleClick={dblClickHandler}
    >
      {/* Background / Border Box or Interactive Hit Area */}
      {(fillBg !== 'transparent' || strokeBorder !== 'none' || interactive) && (
        <rect
          x={-boxW / 2}
          y={-boxH / 2}
          width={boxW}
          height={boxH}
          rx={isTitle ? 2 : 3}
          fill={
            isSelected && fillBg === 'transparent'
              ? 'rgba(37,99,235,0.08)'
              : fillBg
          }
          stroke={strokeBorder}
          strokeWidth={borderWidth}
          strokeDasharray={isSelected && !hasBorder && !isTitle ? '3 2' : undefined}
        />
      )}

      {lines.map((line, idx) => {
        const yOffset = (idx - (lines.length - 1) / 2) * lineHeight + fontSize * 0.35;
        return (
          <text
            key={idx}
            x={0}
            y={yOffset}
            textAnchor="middle"
            fill={isSelected ? '#2563eb' : el.color || '#0f172a'}
            fontSize={fontSize}
            fontWeight={fontWeight}
            fontFamily="Cairo, Arial, sans-serif"
            pointerEvents="none"
          >
            {line}
          </text>
        );
      })}
    </g>
  );
}

export const FloorPlanCanvasSvg: React.FC<Props> = ({
  sheet,
  showGrid = false,
  showFovCones = false,
  interactive = false,
  layerVisibility,
  lockedLayers,
  selectedId = null,
  selectedKind = null,
  draftElement = null,
  onPointerDownArch,
  onDoubleClickArch,
  onPointerDownHandle,
  onPointerDownCamera,
}) => {
  const elements = sheet.elements || [];
  const imageOpacity = sheet.imageOpacity ?? 1;

  const resolvedVisibility: LayerVisibility = {
    ...DEFAULT_LAYER_VISIBILITY,
    ...(sheet.layerVisibility || {}),
    ...(layerVisibility || {}),
  };

  const resolvedLocks: Partial<Record<DrawingLayerKey, boolean>> = {
    ...(sheet.lockedLayers || {}),
    ...(lockedLayers || {}),
  };

  const visibleElements = elements.filter((el) => resolvedVisibility[getArchElementLayer(el)]);
  const camerasLocked = Boolean(resolvedLocks.cameras);

  return (
    <svg
      viewBox={`0 0 ${CAD_WIDTH} ${CAD_HEIGHT}`}
      preserveAspectRatio="xMidYMid meet"
      className="w-full h-full block select-none"
      style={{ backgroundColor: '#ffffff' }}
    >
      {/* Optional CAD Studio Grid */}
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

      {/* Uploaded Background Floor Plan Image */}
      {sheet.imageDataUrl && resolvedVisibility.background && (
        <image
          href={sheet.imageDataUrl}
          x={20}
          y={15}
          width={CAD_WIDTH - 40}
          height={CAD_HEIGHT - 55}
          preserveAspectRatio="xMidYMid meet"
          opacity={imageOpacity}
          pointerEvents="none"
        />
      )}

      {/* Architectural CAD Elements Layer */}
      <g>
        {visibleElements.map((el) => {
          const elLayer = getArchElementLayer(el);
          const elInteractive = interactive && !resolvedLocks[elLayer];
          return renderArchElement(
            el,
            selectedKind === 'arch' && selectedId === el.id,
            elInteractive,
            onPointerDownArch,
            onPointerDownHandle,
            onDoubleClickArch,
            resolvedVisibility.texts
          );
        })}

        {/* Live Draft Element while Dragging to Draw Wall/Room/Arrow */}
        {draftElement && (
          <g opacity={0.75} pointerEvents="none">
            {renderArchElement(draftElement, true, false)}
          </g>
        )}
      </g>

      {/* CCTV Cameras Layer (x: 0..100 -> 0..1000, y: 0..100 -> 0..700) */}
      {resolvedVisibility.cameras && (
        <g>
          {sheet.cameras.map((cam) => {
            const cx = (cam.x / 100) * CAD_WIDTH;
            const cy = (cam.y / 100) * CAD_HEIGHT;
            const isSelected = selectedKind === 'camera' && selectedId === cam.id;
            const tagWidth = Math.max(20, cam.label.length * 7.5 + 8);
            const camInteractive = interactive && !camerasLocked;

            return (
              <g
                key={cam.id}
                transform={`translate(${cx}, ${cy})`}
                className={camInteractive ? 'cursor-grab active:cursor-grabbing' : ''}
                onPointerDown={
                  camInteractive && onPointerDownCamera
                    ? (e) => onPointerDownCamera(e, cam)
                    : undefined
                }
              >
                {isSelected && camInteractive && (
                  <circle
                    cx={0}
                    cy={0}
                    r={21}
                    fill="rgba(37,99,235,0.12)"
                    stroke="#2563eb"
                    strokeWidth={2}
                    strokeDasharray="4 2"
                  />
                )}

                {renderCameraSvgShape(cam.type, cam.rotation, showFovCones)}

                {/* Exact Red-Bordered Camera Number Label Box */}
                {cam.type !== 'SYSTEM' && (
                  <g transform="translate(-22, -24)">
                    <rect
                      x={-tagWidth / 2}
                      y={-9}
                      width={tagWidth}
                      height={16}
                      fill="#ffffff"
                      stroke="#dc2626"
                      strokeWidth={1.3}
                    />
                    <text
                      x={0}
                      y={3}
                      textAnchor="middle"
                      fill="#0f172a"
                      fontSize={10.5}
                      fontWeight={800}
                      fontFamily="Arial, sans-serif"
                    >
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
