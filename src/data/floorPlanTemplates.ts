import { ArchElement } from '../types/project';

function uid(prefix: string, idx: number): string {
  return `${prefix}-${idx}-${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Ground Floor Architectural CAD Preset (1000 x 700 vector space):
 * Outer perimeter walls, service rooms (TRANS. ROOM, PUMP ROOM, ELEC, WATCHMAN RM),
 * central lobby with 2 lifts & staircase, and perimeter parking slots.
 */
export function createGroundFloorPreset(): ArchElement[] {
  const els: ArchElement[] = [
    // Outer building perimeter walls (chamfered top-left like STG Building)
    { id: uid('w', 1), type: 'wall', x: 250, y: 65, x2: 790, y2: 65, thickness: 6, color: '#0f172a' },
    { id: uid('w', 2), type: 'wall', x: 195, y: 120, x2: 250, y2: 65, thickness: 6, color: '#0f172a' },
    { id: uid('w', 3), type: 'wall', x: 195, y: 120, x2: 195, y2: 600, thickness: 6, color: '#0f172a' },
    { id: uid('w', 4), type: 'wall', x: 195, y: 600, x2: 790, y2: 600, thickness: 6, color: '#0f172a' },
    { id: uid('w', 5), type: 'wall', x: 790, y: 65, x2: 790, y2: 600, thickness: 6, color: '#0f172a' },

    // Internal service rooms (left wing)
    { id: uid('r', 1), type: 'room', x: 195, y: 315, width: 145, height: 75, thickness: 3, label: 'TRANS. ROOM', fontSize: 12 },
    { id: uid('r', 2), type: 'room', x: 195, y: 390, width: 90, height: 95, thickness: 3, label: 'PUMP\nROOM', fontSize: 11 },
    { id: uid('r', 3), type: 'room', x: 285, y: 410, width: 70, height: 75, thickness: 3, label: 'ELEC', fontSize: 11 },

    // Main Lobby, Lifts & Stairs Core
    { id: uid('r', 4), type: 'room', x: 380, y: 245, width: 225, height: 240, thickness: 3.5, label: '', fontSize: 11 },
    { id: uid('l', 1), type: 'lift', x: 430, y: 270, width: 46, height: 50, label: 'LIFT 1' },
    { id: uid('l', 2), type: 'lift', x: 476, y: 270, width: 46, height: 50, label: 'LIFT 2' },
    { id: uid('s', 1), type: 'stairs', x: 525, y: 270, width: 70, height: 90, rotation: 0, label: 'STAIRS' },
    { id: uid('r', 5), type: 'room', x: 525, y: 395, width: 80, height: 90, thickness: 3, label: 'WATCHMAN\nRM', fontSize: 10 },
    { id: uid('lbl', 1), type: 'label', x: 445, y: 445, label: 'MAIN LOBBY', fontSize: 12, color: '#334155' },

    // Doors
    { id: uid('d', 1), type: 'door', x: 340, y: 355, width: 34, rotation: 90 },
    { id: uid('d', 2), type: 'door', x: 355, y: 450, width: 32, rotation: 90 },
    { id: uid('d', 3), type: 'door', x: 455, y: 485, width: 44, rotation: 0 },
    { id: uid('d', 4), type: 'door', x: 525, y: 420, width: 32, rotation: 270 },
    { id: uid('d', 5), type: 'door', x: 560, y: 245, width: 36, rotation: 180 },

    // Bottom Parking Bays
    { id: uid('p', 1), type: 'parking', x: 235, y: 505, width: 52, height: 85, rotation: 0 },
    { id: uid('p', 2), type: 'parking', x: 315, y: 505, width: 52, height: 85, rotation: 0 },
    { id: uid('p', 3), type: 'parking', x: 395, y: 505, width: 52, height: 85, rotation: 0 },
    { id: uid('p', 4), type: 'parking', x: 485, y: 505, width: 52, height: 85, rotation: 0 },
    { id: uid('p', 5), type: 'parking', x: 575, y: 505, width: 52, height: 85, rotation: 0 },
    { id: uid('p', 6), type: 'parking', x: 665, y: 505, width: 52, height: 85, rotation: 0 },

    // Right-Side Horizontal Parking Bays
    { id: uid('p', 7), type: 'parking', x: 705, y: 185, width: 52, height: 85, rotation: 90 },
    { id: uid('p', 8), type: 'parking', x: 705, y: 275, width: 52, height: 85, rotation: 90 },
    { id: uid('p', 9), type: 'parking', x: 705, y: 365, width: 52, height: 85, rotation: 90 },

    // Structural Columns
    { id: uid('c', 1), type: 'column', x: 350, y: 225, width: 16, height: 16 },
    { id: uid('c', 2), type: 'column', x: 615, y: 225, width: 16, height: 16 },
    { id: uid('c', 3), type: 'column', x: 350, y: 475, width: 16, height: 16 },
    { id: uid('c', 4), type: 'column', x: 615, y: 475, width: 16, height: 16 },

    // Red Pointer Arrow to System Room
    { id: uid('a', 1), type: 'arrow', x: 620, y: 425, x2: 565, y2: 438, thickness: 2.5, color: '#dc2626' },
  ];
  return els;
}

/**
 * Typical Residential Floor Architectural CAD Preset (1000 x 700):
 * Central corridor, 4 apartments around core, 2 lifts, central staircase, doors, windows.
 */
export function createTypicalFloorPreset(): ArchElement[] {
  return [
    // Outer floor outline
    { id: uid('r', 1), type: 'room', x: 235, y: 65, width: 530, height: 505, thickness: 5, label: '', fontSize: 12 },

    // 4 Corner Apartments
    { id: uid('r', 2), type: 'room', x: 235, y: 65, width: 220, height: 175, thickness: 3, label: 'FLAT 01', fontSize: 13 },
    { id: uid('r', 3), type: 'room', x: 545, y: 65, width: 220, height: 175, thickness: 3, label: 'FLAT 02', fontSize: 13 },
    { id: uid('r', 4), type: 'room', x: 235, y: 385, width: 220, height: 185, thickness: 3, label: 'FLAT 03', fontSize: 13 },
    { id: uid('r', 5), type: 'room', x: 545, y: 385, width: 220, height: 185, thickness: 3, label: 'FLAT 04', fontSize: 13 },

    // Side utility / corridor rooms
    { id: uid('r', 6), type: 'room', x: 235, y: 240, width: 130, height: 145, thickness: 2.5, label: 'SERVICES', fontSize: 11 },
    { id: uid('r', 7), type: 'room', x: 635, y: 240, width: 130, height: 145, thickness: 2.5, label: 'SERVICES', fontSize: 11 },

    // Central Core: Lifts & Staircase
    { id: uid('l', 1), type: 'lift', x: 430, y: 280, width: 46, height: 52, label: 'LIFT 1' },
    { id: uid('l', 2), type: 'lift', x: 476, y: 280, width: 46, height: 52, label: 'LIFT 2' },
    { id: uid('s', 1), type: 'stairs', x: 525, y: 280, width: 70, height: 95, rotation: 0, label: 'STAIRS' },

    // Corridor Label
    { id: uid('lbl', 1), type: 'label', x: 500, y: 256, label: 'CORRIDOR', fontSize: 12, color: '#334155' },

    // Apartment Entrance Doors
    { id: uid('d', 1), type: 'door', x: 400, y: 240, width: 34, rotation: 0 },
    { id: uid('d', 2), type: 'door', x: 575, y: 240, width: 34, rotation: 0 },
    { id: uid('d', 3), type: 'door', x: 400, y: 385, width: 34, rotation: 180 },
    { id: uid('d', 4), type: 'door', x: 575, y: 385, width: 34, rotation: 180 },
    { id: uid('d', 5), type: 'door', x: 525, y: 345, width: 32, rotation: 270 },

    // Exterior Windows
    { id: uid('win', 1), type: 'window', x: 310, y: 65, width: 70, rotation: 0 },
    { id: uid('win', 2), type: 'window', x: 620, y: 65, width: 70, rotation: 0 },
    { id: uid('win', 3), type: 'window', x: 310, y: 570, width: 70, rotation: 0 },
    { id: uid('win', 4), type: 'window', x: 620, y: 570, width: 70, rotation: 0 },
  ];
}

/**
 * Roof Floor Architectural CAD Preset (1000 x 700):
 * Roof parapet wall, lift machine room, stair bulkhead door, and OTS shafts.
 */
export function createRoofPreset(): ArchElement[] {
  return [
    // Parapet Perimeter Wall
    { id: uid('w', 1), type: 'wall', x: 240, y: 55, x2: 760, y2: 55, thickness: 5, color: '#0f172a' },
    { id: uid('w', 2), type: 'wall', x: 175, y: 120, x2: 240, y2: 55, thickness: 5, color: '#0f172a' },
    { id: uid('w', 3), type: 'wall', x: 175, y: 120, x2: 175, y2: 590, thickness: 5, color: '#0f172a' },
    { id: uid('w', 4), type: 'wall', x: 175, y: 590, x2: 760, y2: 590, thickness: 5, color: '#0f172a' },
    { id: uid('w', 5), type: 'wall', x: 760, y: 55, x2: 760, y2: 590, thickness: 5, color: '#0f172a' },

    // Central Stair & Lift Machine Room Core
    { id: uid('r', 1), type: 'room', x: 385, y: 265, width: 170, height: 135, thickness: 3.5, label: '', fontSize: 11 },
    { id: uid('l', 1), type: 'lift', x: 400, y: 278, width: 65, height: 55, label: 'LIFT RM' },
    { id: uid('s', 1), type: 'stairs', x: 472, y: 278, width: 72, height: 105, rotation: 0, label: 'STAIRS' },
    { id: uid('d', 1), type: 'door', x: 430, y: 400, width: 38, rotation: 0 },

    // Open Roof Label
    { id: uid('lbl', 1), type: 'label', x: 470, y: 170, label: 'OPEN ROOF TERRACE', fontSize: 14, color: '#475569' },
  ];
}
