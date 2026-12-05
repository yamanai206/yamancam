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

export type CameraLocation = 'INDOOR' | 'OUTDOOR';
export type PlacedSymbolType = CameraFormType | 'SYSTEM';

export interface CameraItem {
  id: string;
  model: string;
  serialNumber: string;
  location: CameraLocation;
  resolution: string;
  cameraForm: CameraFormType;
  notes?: string;
}

export interface RecorderItem {
  id: string;
  type: 'NVR' | 'DVR' | 'VMS';
  channels: string;
  model: string;
  serialNumber: string;
}

export interface HddItem {
  id: string;
  quantity: number;
  capacityTb: number;
}

export interface UpsItem {
  id: string;
  quantity: number;
  model: string;
  serialNumber: string;
}

export interface MonitorItem {
  id: string;
  quantity: number;
  size: string; // 22, 24, 32, 45, 50, 55
}

export interface PlacedCamera {
  id: string;
  x: number; // 0-100
  y: number; // 0-100
  type: PlacedSymbolType;
  rotation: number;
  label: string;
  model?: string;
  serialNumber?: string;
}

export type DrawingLayerKey = 'cameras' | 'walls' | 'openings' | 'texts' | 'notes' | 'background';

export interface LayerVisibility {
  cameras: boolean;
  walls: boolean;
  openings: boolean;
  texts: boolean;
  notes: boolean;
  background: boolean;
}

export type ArchElementType =
  | 'wall'
  | 'dashed_wall'
  | 'room'
  | 'door'
  | 'window'
  | 'stairs'
  | 'lift'
  | 'parking'
  | 'column'
  | 'arrow'
  | 'title'
  | 'label';

export interface ArchElement {
  id: string;
  type: ArchElementType;
  x: number;
  y: number;
  x2?: number;
  y2?: number;
  width?: number;
  height?: number;
  thickness?: number;
  rotation?: number;
  color?: string;
  label?: string;
  fontSize?: number;
  fontWeight?: 'normal' | 'bold';
  bgColor?: string;
  borderColor?: string;
  layer?: DrawingLayerKey;
  textRole?: string;
}

export interface FloorPlanSheet {
  id: string;
  floorTitle: string;
  scale: string;
  drawingDate: string;
  elements: ArchElement[];
  cameras: PlacedCamera[];
  imageDataUrl?: string | null;
  imageOpacity?: number;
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

export interface ProjectData {
  id: string;
  updatedAt: string;
  facilityName: string;
  referenceNo: string;
  reportDate: string;
  inspectionType: string;
  licenseOrPlotNo: string;
  area: string;
  facilityType: string;
  facilityTier: 'Basic' | 'Advance';
  noOfFloors: string;
  noOfEntrance: string;
  noOfEmExit: string;
  noOfLifts: string;
  basementParking: string;
  noOfDisplay: string;
  monitors: MonitorItem[];
  cameraTechType: string;
  cameraResolutionOverride: string;
  cableType: string;
  properCabling: string;
  fps: string;
  recordingDateTo: string;
  recordingDateFrom: string;
  recordingDays90: string;
  cameraHeight: string;
  rack: string;
  recordingType: string;
  brandSystem: string;
  brandCamera: string;
  recorderSafeAndClean: string;
  recorderResolution: string;
  maintenanceComments: string;
  lastMaintenanceDate: string;
  inspectorName: string;
  inspectorComments: string;
  inspectionDateTime: string;
  stickerNumber: string;
  loginId: string;
  loginPass: string;
  approvalStatus: string;
  cameras: CameraItem[];
  recorders: RecorderItem[];
  hdds: HddItem[];
  ups: UpsItem[];
  floorPlans: FloorPlanSheet[];
  serviceReport: ServiceReportData;
}

export interface CompanySettings {
  integratorShortName: string;
  integratorFullEnglishName: string;
  integratorArabicName: string;
  consultantName: string;
  stampDataUrl: string | null;
  logoDataUrl: string | null;
  signatureDataUrl: string | null;
  stampCode: string;
  stampSubtitle: string;
  showStamp: boolean;
  showSignature: boolean;
  footerLine1: string;
  footerLine2: string;
  footerLine3: string;
}

export interface ExtractedCamera {
  model: string;
  serialNumber: string;
  location: string;
  resolution?: string;
  cameraForm?: string;
  notes?: string;
}

export interface ExtractedRecorder {
  type: string;
  channels: string;
  model: string;
  serialNumber: string;
}

export interface ExtractedHdd {
  quantity: number;
  capacityTb: number;
}

export interface ExtractedUps {
  quantity: number;
  model: string;
  serialNumber: string;
}

export interface ExtractedMonitor {
  quantity: number;
  size: string;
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
  cameras?: ExtractedCamera[];
  recorders?: ExtractedRecorder[];
  hdds?: ExtractedHdd[];
  ups?: ExtractedUps[];
  monitors?: ExtractedMonitor[];
}