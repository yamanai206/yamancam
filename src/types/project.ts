export type CameraLocation = 'INDOOR' | 'OUTDOOR';

export type CameraFormType =
  | 'WDR_DOME_4MP'
  | 'WDR_DOME_4MP_VF'
  | 'DOME_2MP'
  | 'WDR_BULLET_4MP'
  | 'WDR_BULLET_4MP_VF'
  | 'BULLET_2MP'
  | 'BULLET_4MP'
  | 'BULLET_COLORVU_4MP'
  | 'DOME_4MP';

export interface CameraItem {
  id: string;
  model: string;
  serialNumber: string;
  location: CameraLocation;
  resolution: string; // e.g. '4MP', '2MP', '5MP', '8MP'
  cameraForm: CameraFormType;
  notes?: string;
}

export interface RecorderItem {
  id: string;
  type: 'NVR' | 'DVR' | 'VMS';
  channels: string; // e.g. '16 CH', '32 CH'
  model: string;
  serialNumber: string;
}

export interface HddItem {
  id: string;
  quantity: number;
  capacityTb: number;
}

export interface UpsInfo {
  quantity: number;
  model: string;
  serialNumber: string;
}

export type PlacedSymbolType = CameraFormType | 'SYSTEM';

export interface PlacedCamera {
  id: string;
  label: string; // e.g. "1", "2", "45" or "SYSTEM"
  type: PlacedSymbolType;
  x: number; // percentage 0..100
  y: number; // percentage 0..100
  rotation: number; // degrees 0..360
}

export type ArchElementType =
  | 'wall'
  | 'room'
  | 'door'
  | 'window'
  | 'stairs'
  | 'lift'
  | 'parking'
  | 'column'
  | 'title'
  | 'label'
  | 'arrow';

export type DrawingLayerKey =
  | 'cameras'
  | 'walls'
  | 'openings'
  | 'texts'
  | 'notes'
  | 'background';

export type LayerVisibility = Record<DrawingLayerKey, boolean>;

export interface ArchElement {
  id: string;
  type: ArchElementType;
  /** Coordinates in fixed 1000 x 700 CAD vector space */
  x: number;
  y: number;
  x2?: number;
  y2?: number;
  width?: number;
  height?: number;
  rotation?: number;
  thickness?: number;
  label?: string;
  fontSize?: number;
  fontWeight?: 'normal' | 'bold';
  color?: string;
  bgColor?: string;
  borderColor?: string;
  textRole?: 'project_title' | 'camera_note' | 'alert';
  layer?: DrawingLayerKey;
}

export interface FloorPlanSheet {
  id: string;
  floorTitle: string; // e.g. 'GROUND FLOOR', 'FLOOR NO.1', 'ROOF'
  imageDataUrl: string | null; // base64/object URL of floor plan image
  imageOpacity?: number; // 0.1..1, default 1
  drawingDate: string; // e.g. '22/08/2025'
  scale: string;
  cameras: PlacedCamera[];
  elements?: ArchElement[];
  layerVisibility?: Partial<LayerVisibility>;
  lockedLayers?: Partial<Record<DrawingLayerKey, boolean>>;
  manualLegendOverrides?: Partial<Record<CameraFormType, number>>;
}

export interface ServiceReportData {
  noOfCameraComment: string;
  newCameraCount: string;
  newCameraComment: string;
  replacementCameraCount: string;
  replacementCameraComment: string;
  replacementCablingCount: string;
  replacementCablingComment: string;
  hddNewCount: string;
  hddNewComment: string;
  hddReplacementCount: string;
  hddReplacementComment: string;
  newRecorderDvr: boolean;
  newRecorderNvr: boolean;
  newRecorderCount: string;
  newRecorderComment: string;
}

export interface CompanySettings {
  integratorShortName: string; // e.g. 'IFPS'
  integratorFullEnglishName: string; // e.g. 'INTERNATIONAL FIRE PROTECTION SYSTEM LLC'
  integratorArabicName: string; // e.g. 'الدولية لأنظمة الحماية و الإطفاء'
  stampSubtitle: string; // e.g. 'CCTV'
  stampCode: string; // e.g. '4'
  logoDataUrl: string | null;
  stampDataUrl: string | null;
  signatureDataUrl: string | null;
  showStamp: boolean;
  showSignature: boolean;
  consultantName: string;
  footerLine1: string;
  footerLine2: string;
  footerLine3: string;
}

export interface ProjectData {
  id: string;
  updatedAt: string;

  // Header & Reference
  referenceNo: string; // IFPS-00000248
  reportDate: string; // 16/11/2026
  inspectionType: string; // RENEW / NEW / MODIFICATION
  facilityName: string; // STG BUILDING
  facilityTier: 'Basic' | 'Advance'; // Technical Details Basic / Advance
  licenseOrPlotNo: string; // 0250
  area: string; // AL QARAIN 1

  // Building Specs
  facilityType: string; // BUILDING
  noOfFloors: string; // G+5+R
  noOfEntrance: string; // 1
  noOfEmExit: string; // 1
  noOfLifts: string; // 2
  basementParking: string; // -

  // System Specs
  cameraTechType: 'IP' | 'Analog' | 'AHD/SDI/CVI/TVL';
  noOfDisplay: string; // 2 x 24" INCH
  cableType: string; // CAT 6
  properCabling: string; // YES
  fps: string; // 10
  cameraResolutionOverride: string; // empty = auto from cameras e.g. "4MP / 2MP"
  recordingDateTo: string; // 17/11/2026
  recordingDateFrom: string; // 29/08/2026
  recordingDays90: string; // YES / NO
  cameraHeight: string; // 3.20
  rack: string; // 1X9U
  recordingType: string; // CONT / MOTION
  brandSystem: string; // QCAM
  brandCamera: string; // QCAM
  recorderSafeAndClean: string; // YES
  recorderResolution: string; // 1080

  // Maintenance & Inspection
  maintenanceComments: string;
  lastMaintenanceDate: string;
  inspectorName: string;
  inspectionDateTime: string;
  stickerNumber: string;
  inspectorComments: string;

  // Login & Approval
  loginId: string;
  loginPass: string;
  approvalStatus: 'NONE' | 'APPROVED' | 'NOT_APPROVED';

  // Hardware Inventory
  cameras: CameraItem[];
  recorders: RecorderItem[];
  hdds: HddItem[];
  ups: UpsInfo;

  // Service Report
  serviceReport: ServiceReportData;

  // Architectural Floor Plans
  floorPlans: FloorPlanSheet[];
}

export interface ExtractedPayload {
  facilityName?: string;
  referenceNo?: string;
  reportDate?: string;
  inspectionType?: string;
  licenseOrPlotNo?: string;
  area?: string;
  facilityType?: string;
  noOfFloors?: string;
  noOfEntrance?: string;
  noOfEmExit?: string;
  noOfLifts?: string;
  basementParking?: string;
  noOfDisplay?: string;
  cableType?: string;
  fps?: string;
  cameraHeight?: string;
  rack?: string;
  recordingType?: string;
  brandSystem?: string;
  brandCamera?: string;
  recordingDateTo?: string;
  recordingDateFrom?: string;
  stickerNumber?: string;
  loginId?: string;
  loginPass?: string;
  maintenanceComments?: string;
  lastMaintenanceDate?: string;
  recorderResolution?: string;
  cameras?: Array<{
    model?: string;
    serialNumber?: string;
    location?: string;
    resolution?: string;
    cameraForm?: string;
    notes?: string;
  }>;
  recorders?: Array<{
    type?: string;
    channels?: string;
    model?: string;
    serialNumber?: string;
  }>;
  hdds?: Array<{
    quantity?: number;
    capacityTb?: number;
  }>;
  ups?: {
    quantity?: number;
    model?: string;
    serialNumber?: string;
  };
  extractionNotes?: string;
}
