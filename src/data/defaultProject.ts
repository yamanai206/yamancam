import {
  CameraFormType,
  CameraItem,
  CameraLocation,
  CompanySettings,
  ProjectData,
} from '../types/project';
import {
  createGroundFloorPreset,
  createRoofPreset,
  createTypicalFloorPreset,
} from './floorPlanTemplates';

export const UAQ_AREAS = [
  'AL QARAIN 1',
  'AL QARAIN 2',
  'AL SALAMA',
  'AL SALAMA 1',
  'AL SALAMA 2',
  'AL SALAMA 3',
  'AL RAAS',
  'AL RAUDAH',
  'AL HADITHA',
  'AL HUMAIDIYAH',
  'AL MAIDAN',
  'AL RAMLAH',
  'AL MAQTA',
  'AL DAR AL BAIDAA',
  'AL KHOR',
  'OLD INDUSTRIAL AREA',
  'NEW INDUSTRIAL AREA',
  'UMM AL THOUB',
  'FALAJ AL MUALLA',
  'AL SINIYAH',
];

export const LEGEND_DEFINITIONS: Array<{
  type: CameraFormType;
  label: string;
  shortAr: string;
}> = [
  { type: 'WDR_DOME_4MP', label: 'WDR DOME 4MP', shortAr: 'دوم WDR 4MP' },
  { type: 'WDR_DOME_4MP_VF', label: 'WDR DOME 4MP VF', shortAr: 'دوم WDR 4MP VF' },
  { type: 'DOME_2MP', label: 'DOME CAMERA 2MP', shortAr: 'دوم 2MP' },
  { type: 'WDR_BULLET_4MP', label: 'WDR BULLET 4MP', shortAr: 'بوليت WDR 4MP' },
  { type: 'WDR_BULLET_4MP_VF', label: 'WDR BULLET 4MP VF', shortAr: 'بوليت WDR 4MP VF' },
  { type: 'BULLET_2MP', label: 'BULLET CAMERA 2MP', shortAr: 'بوليت 2MP' },
  { type: 'BULLET_4MP', label: 'BULLET CAMERA 4MP/5MP', shortAr: 'بوليت 4MP/5MP' },
  { type: 'BULLET_COLORVU_4MP', label: 'BULLET COLOR VU 4MP/5MP', shortAr: 'بوليت ColorVu 4MP/5MP' },
  { type: 'DOME_4MP', label: 'DOME CAMERA 4MP', shortAr: 'دوم 4MP' },
];

export function inferCameraSpecsFromModel(model: string): {
  location: CameraLocation;
  resolution: string;
  cameraForm: CameraFormType;
} {
  const m = model.toUpperCase();
  const isBullet = m.includes('HFW') || m.includes('BULLET') || m.includes('2CD10') || m.includes('2CD20') || m.includes('2CD26');
  const isVf =
    m.includes('VF') ||
    m.includes('VARIFOCAL') ||
    m.includes('2.7-13.5') ||
    m.includes('2.8-12') ||
    m.includes('-ZS') ||
    m.includes('-ZE') ||
    m.includes('-Z') ||
    m.includes('2CD26') ||
    m.includes('2CD27');
  const isWdr = m.includes('HDPW') || m.includes('WDR') || isVf;
  const isColorVu = m.includes('2449') || m.includes('COLOR') || m.includes('-IL') || m.includes('SL');

  let resolution = '4MP';
  if (m.includes('1230') || m.includes('1200') || m.includes('2MP') || m.includes('2230') || m.includes('1023')) {
    resolution = '2MP';
  } else if (m.includes('153') || m.includes('254') || m.includes('5MP')) {
    resolution = '5MP';
  } else if (m.includes('183') || m.includes('284') || m.includes('8MP') || m.includes('4K')) {
    resolution = '8MP';
  } else if (m.includes('1431') || m.includes('2449') || m.includes('2431') || m.includes('4MP')) {
    resolution = '4MP';
  }

  const location: CameraLocation = isBullet ? 'OUTDOOR' : 'INDOOR';
  let cameraForm: CameraFormType = 'DOME_4MP';

  if (isBullet) {
    if (isVf) cameraForm = 'WDR_BULLET_4MP_VF';
    else if (isColorVu) cameraForm = 'BULLET_COLORVU_4MP';
    else if (isWdr) cameraForm = 'WDR_BULLET_4MP';
    else if (resolution === '2MP') cameraForm = 'BULLET_2MP';
    else cameraForm = 'BULLET_4MP';
  } else {
    if (isVf) cameraForm = 'WDR_DOME_4MP_VF';
    else if (isWdr) cameraForm = 'WDR_DOME_4MP';
    else if (resolution === '2MP') cameraForm = 'DOME_2MP';
    else cameraForm = 'DOME_4MP';
  }

  return { location, resolution, cameraForm };
}

export const DEFAULT_COMPANY_SETTINGS: CompanySettings = {
  integratorShortName: 'IFPS',
  integratorFullEnglishName: 'INTERNATIONAL FIRE PROTECTION SYSTEM LLC',
  integratorArabicName: 'الدولية لأنظمة الحماية و الإطفاء',
  stampSubtitle: 'CCTV',
  stampCode: '4',
  logoDataUrl: null,
  stampDataUrl: null,
  signatureDataUrl: null,
  showStamp: true,
  showSignature: true,
  consultantName: 'I CAM SECURITY & SAFETY CONSULTANCY LLC :',
  footerLine1: 'Office No. 101, Q CAM King Faisal Road, OPP LULU Hypermarket',
  footerLine2: 'Umm Al Quwain, UAE, P.O. Box: 3330',
  footerLine3: 'Tel: +971 6 7660787 - Email: info@icamsecurity.ae',
};

const STG_CAMERAS_RAW: Array<[string, string, CameraLocation]> = [
  ['QC-IPC-HDW1230T1', 'BC0716FPAG82DBA', 'INDOOR'],
  ['QC-IPC-HDW1230T1', 'BC0716FPAG49F48', 'INDOOR'],
  ['QC-IPC-HDW1230T1', 'BC0716FPAG4817B', 'INDOOR'],
  ['QC-IPC-HDW1230T1', 'BC0716FPAG96916', 'INDOOR'],
  ['QC-IPC-HDW1230T1', 'BC0716FPAG9989C', 'INDOOR'],
  ['QC-IPC-HDW1431T1', 'BC07172PAG4F3C0', 'INDOOR'],
  ['QC-IPC-HDW1431T1', 'BH06361PAG4DB0D', 'INDOOR'],
  ['QC-IPC-HDW1230T1', 'BC0716FPAG7390D', 'INDOOR'],
  ['QC-IPC-HDW1230T1', 'BC0716FPAG12A19', 'INDOOR'],
  ['QC-IPC-HDW1230T1', 'BC0716FPAG4F171', 'INDOOR'],
  ['QC-IPC-HDW1230T1', 'BC0716FPAG2550F', 'INDOOR'],
  ['QC-IPC-HDW1431T1', 'BC07172PAGB0BC9', 'INDOOR'],
  ['QC-IPC-HDW1230T1', 'BC0716FPAG3511F', 'INDOOR'],
  ['QC-IPC-HDW1230T1', 'BC0716FPAGF05E0', 'INDOOR'],
  ['QC-IPC-HDW1230T1', 'BC0716FPAG35C7E', 'INDOOR'],
  ['QC-IPC-HDW1230T1', 'BC0716FPAG09CCF', 'INDOOR'],
  ['QC-IPC-HDPW1431R1P-S4', 'BC0687FPAGDE46E', 'INDOOR'],
  ['QC-IPC-HDW1431T1', 'BC07172PAG26C7E', 'INDOOR'],
  ['QC-IPC-HDPW1431R1P-S4', 'BC0687FPAGBA1F4', 'INDOOR'],
  ['QC-IPC-HDW1230T1', 'BC0716FPAGF42E6', 'INDOOR'],
  ['QC-IPC-HDW1230T1', 'BC0716FPAG27B5A', 'INDOOR'],
  ['QC-IPC-HDW1230T1', 'BC0716FPAGD881E', 'INDOOR'],
  ['QC-IPC-HDW1230T1', 'BC0716FPAG4140F', 'INDOOR'],
  ['QC-IPC-HDW1230T1', 'BC0716FPAG9400D', 'INDOOR'],
  ['QC-IPC-HDW1230T1', 'BC0716FPAG7F081', 'INDOOR'],
  ['QC-IPC-HDW1230T1', 'BC0716FPAG6C178', 'INDOOR'],
  ['QC-IPC-HDW1431T1', 'BC07172PAG280E5', 'INDOOR'],
  ['QC-IPC-HDW1431T1', 'BH06361PAG879C1', 'INDOOR'],
  ['QC-IPC-HDW1431T1', 'BH06361PAG230D4', 'INDOOR'],
  ['QC-IPC-HDW1431T1', 'BH06361PAGDD110', 'INDOOR'],
  ['QC-IPC-HFW2449SP-S-IL', 'BC0681APAG6E56D', 'OUTDOOR'],
  ['QC-IPC-HFW2449SP-S-IL', 'BC0681APAG5F771', 'OUTDOOR'],
  ['QC-IPC-HFW2449SP-S-IL', 'BC0681APAGB09A8', 'OUTDOOR'],
  ['QC-IPC-HFW2449SP-S-IL', 'BC0681APAG6EE95', 'OUTDOOR'],
  ['QC-IPC-HFW2449SP-S-IL', 'BC0681APAGB3739', 'OUTDOOR'],
  ['QC-IPC-HFW2449SP-S-IL', 'BC0681APAG4271E', 'OUTDOOR'],
  ['QC-IPC-HFW2449SP-S-IL', 'BC0681APAGAA26B', 'OUTDOOR'],
  ['QC-IPC-HFW2449SP-S-IL', 'BC0681APAG7D459', 'OUTDOOR'],
  ['QC-IPC-HFW2449SP-S-IL', 'BC0681APAG1E748', 'OUTDOOR'],
  ['QC-IPC-HFW2449SP-S-IL', 'BC0681APAGDF4E7', 'OUTDOOR'],
  ['QC-IPC-HFW2449SP-S-IL', 'BC0681APAG8E0C8', 'OUTDOOR'],
  ['QC-IPC-HFW2449SP-S-IL', 'BC0681APAG7A784', 'INDOOR'],
  ['QC-IPC-HFW2449SP-S-IL', 'BC0681APAGD7FB0', 'INDOOR'],
  ['QC-IPC-HDW1431T1', 'BC07172PAG7CEFC', 'INDOOR'],
  ['QC-IPC-HDW1431T1', 'BC07172PAGE9119', 'INDOOR'],
];

const STG_CAMERAS: CameraItem[] = STG_CAMERAS_RAW.map(([model, serialNumber, location], idx) => {
  const inferred = inferCameraSpecsFromModel(model);
  return {
    id: `stg-cam-${idx + 1}`,
    model,
    serialNumber,
    location,
    resolution: inferred.resolution,
    cameraForm: inferred.cameraForm,
  };
});

export const STG_TEMPLATE_PROJECT: ProjectData = {
  id: 'stg-building-2026',
  updatedAt: new Date().toISOString(),
  referenceNo: 'IFPS-00000248',
  reportDate: '16/11/2026',
  inspectionType: 'RENEW',
  facilityName: 'STG BUILDING',
  facilityTier: 'Advance',
  licenseOrPlotNo: '0250',
  area: 'AL QARAIN 1',

  facilityType: 'BUILDING',
  noOfFloors: 'G+5+R',
  noOfEntrance: '1',
  noOfEmExit: '1',
  noOfLifts: '2',
  basementParking: '-',

  cameraTechType: 'IP',
  noOfDisplay: '2 x 24" INCH',
  cableType: 'CAT 6',
  properCabling: 'YES',
  fps: '10',
  cameraResolutionOverride: '',
  recordingDateTo: '17/11/2026',
  recordingDateFrom: '29/08/2026',
  recordingDays90: 'YES',
  cameraHeight: '3.20',
  rack: '1X9U',
  recordingType: 'CONT',
  brandSystem: 'QCAM',
  brandCamera: 'QCAM',
  recorderSafeAndClean: 'YES',
  recorderResolution: '1080',

  maintenanceComments: 'ADD 4 DOME CAMERA 4MP + REP 1x HDD 10 TB - UPDATE CAMERA FW',
  lastMaintenanceDate: '20/11/2026 – 10:00 AM-12:00 PM',
  inspectorName: '',
  inspectionDateTime: '',
  stickerNumber: 'I - 1909',
  inspectorComments: '',

  loginId: 'admin',
  loginPass: 'ifps@1234',
  approvalStatus: 'NONE',

  cameras: STG_CAMERAS,
  recorders: [
    {
      id: 'rec-1',
      type: 'NVR',
      channels: '16 CH',
      model: 'QCI-NVR4216-16P-4KS3',
      serialNumber: 'AH100C2PAZ2EC4C',
    },
    {
      id: 'rec-2',
      type: 'NVR',
      channels: '32 CH',
      model: 'QCI-NVR4432-EI',
      serialNumber: 'AL00F4BPAJ12EEB',
    },
  ],
  hdds: [
    { id: 'hdd-1', quantity: 1, capacityTb: 6 },
    { id: 'hdd-2', quantity: 5, capacityTb: 10 },
  ],
  ups: {
    quantity: 1,
    model: 'QC-PFM350-900',
    serialNumber: '911513730072505100330',
  },

  serviceReport: {
    noOfCameraComment: '',
    newCameraCount: '4',
    newCameraComment: '4x QCAM 4MP DOME CAMERA',
    replacementCameraCount: '-',
    replacementCameraComment: '',
    replacementCablingCount: '-',
    replacementCablingComment: '',
    hddNewCount: '-',
    hddNewComment: '',
    hddReplacementCount: '1',
    hddReplacementComment: '1x 10TB',
    newRecorderDvr: false,
    newRecorderNvr: false,
    newRecorderCount: '-',
    newRecorderComment: '',
  },

  floorPlans: [
    {
      id: 'fp-ground',
      floorTitle: 'GROUND FLOOR',
      imageDataUrl: null,
      imageOpacity: 1,
      drawingDate: '22/08/2025',
      scale: 'NTS',
      elements: createGroundFloorPreset(),
      cameras: [
        { id: 'pc-1', label: '1', type: 'BULLET_COLORVU_4MP', x: 18, y: 84, rotation: 315 },
        { id: 'pc-2', label: '2', type: 'BULLET_COLORVU_4MP', x: 22, y: 87, rotation: 45 },
        { id: 'pc-3', label: '3', type: 'BULLET_COLORVU_4MP', x: 80, y: 87, rotation: 225 },
        { id: 'pc-4', label: '4', type: 'BULLET_COLORVU_4MP', x: 82, y: 83, rotation: 315 },
        { id: 'pc-5', label: '5', type: 'BULLET_COLORVU_4MP', x: 83, y: 12, rotation: 135 },
        { id: 'pc-6', label: '6', type: 'BULLET_COLORVU_4MP', x: 78, y: 9, rotation: 200 },
        { id: 'pc-7', label: '7', type: 'BULLET_COLORVU_4MP', x: 26, y: 9, rotation: 135 },
        { id: 'pc-8', label: '8', type: 'BULLET_COLORVU_4MP', x: 19, y: 17, rotation: 45 },
        { id: 'pc-9', label: '9', type: 'BULLET_COLORVU_4MP', x: 21, y: 71, rotation: 30 },
        { id: 'pc-10', label: '10', type: 'DOME_4MP', x: 34, y: 36, rotation: 180 },
        { id: 'pc-11', label: '11', type: 'WDR_DOME_4MP', x: 37, y: 41, rotation: 0 },
        { id: 'pc-12', label: '12', type: 'WDR_DOME_4MP', x: 54, y: 37, rotation: 90 },
        { id: 'pc-13', label: '13', type: 'DOME_4MP', x: 61, y: 36, rotation: 180 },
        { id: 'pc-14', label: '14', type: 'DOME_4MP', x: 55, y: 42, rotation: 180 },
        { id: 'pc-15', label: '15', type: 'DOME_4MP', x: 50, y: 44, rotation: 180 },
        { id: 'pc-16', label: '16', type: 'DOME_4MP', x: 45, y: 44, rotation: 180 },
        { id: 'pc-17', label: '17', type: 'DOME_4MP', x: 41, y: 51, rotation: 180 },
        { id: 'pc-42', label: '42', type: 'DOME_4MP', x: 33, y: 55, rotation: 180 },
        { id: 'pc-43', label: '43', type: 'DOME_4MP', x: 33, y: 61, rotation: 180 },
        { id: 'pc-44', label: '44', type: 'DOME_4MP', x: 27, y: 66, rotation: 180 },
        { id: 'pc-45', label: '45', type: 'DOME_4MP', x: 51, y: 61, rotation: 180 },
        { id: 'pc-sys', label: 'SYSTEM', type: 'SYSTEM', x: 63, y: 61, rotation: 0 },
      ],
    },
    {
      id: 'fp-1',
      floorTitle: 'FLOOR NO.1',
      imageDataUrl: null,
      imageOpacity: 1,
      drawingDate: '22/08/2025',
      scale: 'NTS',
      elements: createTypicalFloorPreset(),
      cameras: [
        { id: 'pc-18', label: '18', type: 'DOME_2MP', x: 42, y: 37, rotation: 0 },
        { id: 'pc-19', label: '19', type: 'DOME_2MP', x: 46, y: 50, rotation: 90 },
        { id: 'pc-20', label: '20', type: 'DOME_2MP', x: 61, y: 37, rotation: 180 },
        { id: 'pc-21', label: '21', type: 'DOME_2MP', x: 56, y: 43, rotation: 180 },
      ],
    },
    {
      id: 'fp-roof',
      floorTitle: 'ROOF',
      imageDataUrl: null,
      imageOpacity: 1,
      drawingDate: '22/08/2025',
      scale: 'NTS',
      elements: createRoofPreset(),
      cameras: [
        { id: 'pc-38', label: '38', type: 'BULLET_COLORVU_4MP', x: 74, y: 12, rotation: 225 },
        { id: 'pc-39', label: '39', type: 'BULLET_COLORVU_4MP', x: 15, y: 82, rotation: 45 },
        { id: 'pc-40', label: '40', type: 'BULLET_COLORVU_4MP', x: 40, y: 45, rotation: 30 },
        { id: 'pc-41', label: '41', type: 'BULLET_COLORVU_4MP', x: 50, y: 52, rotation: 180 },
      ],
    },
  ],
};

export function createBlankProject(name = 'NEW PROJECT'): ProjectData {
  const today = formatDateDDMMYYYY(new Date());
  const ninetyDaysAgo = new Date();
  ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 91);
  const fromDate = formatDateDDMMYYYY(ninetyDaysAgo);

  return {
    id: `proj-${Date.now()}`,
    updatedAt: new Date().toISOString(),
    referenceNo: `IFPS-${String(Math.floor(100000 + Math.random() * 900000))}`,
    reportDate: today,
    inspectionType: 'NEW',
    facilityName: name.toUpperCase(),
    facilityTier: 'Advance',
    licenseOrPlotNo: '',
    area: 'AL SALAMA',
    facilityType: 'BUILDING',
    noOfFloors: 'G+1',
    noOfEntrance: '1',
    noOfEmExit: '1',
    noOfLifts: '-',
    basementParking: '-',
    cameraTechType: 'IP',
    noOfDisplay: '1 x 24" INCH',
    cableType: 'CAT 6',
    properCabling: 'YES',
    fps: '10',
    cameraResolutionOverride: '',
    recordingDateTo: today,
    recordingDateFrom: fromDate,
    recordingDays90: 'YES',
    cameraHeight: '3.00',
    rack: '1X6U',
    recordingType: 'CONT',
    brandSystem: 'QCAM',
    brandCamera: 'QCAM',
    recorderSafeAndClean: 'YES',
    recorderResolution: '1080',
    maintenanceComments: 'NEW CCTV SYSTEM INSTALLATION & TESTING',
    lastMaintenanceDate: `${today} – 10:00 AM-12:00 PM`,
    inspectorName: '',
    inspectionDateTime: '',
    stickerNumber: '',
    inspectorComments: '',
    loginId: 'admin',
    loginPass: 'ifps@1234',
    approvalStatus: 'NONE',
    cameras: [],
    recorders: [
      {
        id: `rec-${Date.now()}`,
        type: 'NVR',
        channels: '16 CH',
        model: 'QCI-NVR4216-16P-4KS3',
        serialNumber: '',
      },
    ],
    hdds: [{ id: `hdd-${Date.now()}`, quantity: 2, capacityTb: 8 }],
    ups: {
      quantity: 1,
      model: 'QC-PFM350-900',
      serialNumber: '',
    },
    serviceReport: {
      noOfCameraComment: '',
      newCameraCount: '-',
      newCameraComment: '',
      replacementCameraCount: '-',
      replacementCameraComment: '',
      replacementCablingCount: '-',
      replacementCablingComment: '',
      hddNewCount: '-',
      hddNewComment: '',
      hddReplacementCount: '-',
      hddReplacementComment: '',
      newRecorderDvr: false,
      newRecorderNvr: false,
      newRecorderCount: '-',
      newRecorderComment: '',
    },
    floorPlans: [
      {
        id: `fp-${Date.now()}`,
        floorTitle: 'GROUND FLOOR',
        imageDataUrl: null,
        drawingDate: today,
        scale: 'NTS',
        cameras: [],
      },
    ],
  };
}

export function formatDateDDMMYYYY(d: Date): string {
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}
