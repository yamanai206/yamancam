import { CameraItem, HddItem, ProjectData, RecorderItem } from '../types/project';
import { inferCameraSpecsFromModel } from '../data/defaultProject';

export interface CameraStats {
  total: number;
  indoor: number;
  outdoor: number;
  resolutionSummarySlash: string; 
  resolutionBreakdownLine: string; 
  duplicateSerials: Set<string>;
}

export function roundHddCapacity(rawTb: number): number {
  if (!rawTb || rawTb <= 0) return 0;
  const standardCapacities = [1, 2, 3, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 30, 32, 36, 40];
  return standardCapacities.reduce((prev, curr) => 
    Math.abs(curr - rawTb) < Math.abs(prev - rawTb) ? curr : prev
  );
}

export function computeCameraStats(cameras: CameraItem[]): CameraStats {
  let indoor = 0;
  let outdoor = 0;
  const resCounts = new Map<string, number>();
  const serialSeen = new Map<string, number>();

  for (const cam of cameras) {
    if (cam.location === 'OUTDOOR') outdoor++;
    else indoor++;

    const resKey = (cam.resolution || '4MP').trim().toUpperCase().replace(/\s+/g, '');
    resCounts.set(resKey, (resCounts.get(resKey) || 0) + 1);

    const sn = (cam.serialNumber || '').trim().toUpperCase();
    if (sn) {
      serialSeen.set(sn, (serialSeen.get(sn) || 0) + 1);
    }
  }

  const duplicateSerials = new Set<string>();
  serialSeen.forEach((count, sn) => {
    if (count > 1) duplicateSerials.add(sn);
  });

  const sortedRes = Array.from(resCounts.entries()).sort((a, b) => {
    const numA = parseFloat(a[0]) || 0;
    const numB = parseFloat(b[0]) || 0;
    return numB - numA;
  });

  const resolutionSummarySlash = sortedRes.length > 0 ? sortedRes.map(([res]) => res).join(' / ') : '-';

  const resolutionBreakdownLine = sortedRes.length > 0
      ? sortedRes.map(([res, count]) => {
            const spacedRes = res.replace(/^(\d+(?:\.\d+)?)(MP)$/i, '$1 MP');
            return `${count} CAMERA ${spacedRes}`;
          }).join(' - ')
      : '0 CAMERA';

  return {
    total: cameras.length,
    indoor,
    outdoor,
    resolutionSummarySlash,
    resolutionBreakdownLine,
    duplicateSerials,
  };
}

export function formatRecorderSummaryLines(recorders: RecorderItem[]): string[] {
  if (!recorders || recorders.length === 0) return ['-'];
  const groups = new Map<string, number>();
  for (const r of recorders) {
    const type = (r.type || 'NVR').toUpperCase();
    const ch = (r.channels || '').trim().toUpperCase();
    const key = `${type}|${ch}`;
    groups.set(key, (groups.get(key) || 0) + 1);
  }
  const lines: string[] = [];
  groups.forEach((qty, key) => {
    const [type, ch] = key.split('|');
    lines.push(ch ? `${type} ${qty}X${ch}` : `${type} X${qty}`);
  });
  return lines;
}

export function formatHddSummaryLines(hdds: HddItem[]): {
  lines: string[];
  totalTb: number;
} {
  if (!hdds || hdds.length === 0) return { lines: ['-'], totalTb: 0 };
  let totalTb = 0;
  const lines = hdds.map((h) => {
    const sub = (h.quantity || 0) * (h.capacityTb || 0);
    totalTb += sub;
    return `${h.quantity || 0}X${h.capacityTb || 0}TB = ${sub} TB`;
  });
  return { lines, totalTb };
}

export function parseDDMMYYYY(str: string): Date | null {
  if (!str) return null;
  const m = str.trim().match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);
  if (!m) return null;
  const day = parseInt(m[1], 10);
  const month = parseInt(m[2], 10) - 1;
  let year = parseInt(m[3], 10);
  if (year < 100) year += 2000;
  const dt = new Date(year, month, day);
  if (isNaN(dt.getTime())) return null;
  return dt;
}

export function computeRecordingDays(fromStr: string, toStr: string): number | null {
  const from = parseDDMMYYYY(fromStr || '');
  const to = parseDDMMYYYY(toStr || '');
  if (!from || !to) return null;
  const diffMs = to.getTime() - from.getTime();
  return Math.round(diffMs / (1000 * 60 * 60 * 24));
}

export function parseBulkCameraText(rawText: string): CameraItem[] {
  const lines = rawText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const items: CameraItem[] = [];
  const now = Date.now();

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const tokens = line.split(/\t|,|;|\s{2,}/).map((t) => t.trim()).filter(Boolean);
    const parts = tokens.length >= 2 ? tokens : line.split(/\s+/).filter(Boolean);
    if (parts.length === 0) continue;

    if (/^(no\.?|#|model|serial|s\/n|sn)/i.test(parts[0]) && parts.length <= 4 && /serial|model/i.test(line)) continue;

    let idxOffset = 0;
    if (/^\d+\.?$/.test(parts[0]) && parts.length >= 2) idxOffset = 1;

    const model = parts[idxOffset] || '';
    const serialNumber = parts[idxOffset + 1] || '';
    if (!model && !serialNumber) continue;

    const inferred = inferCameraSpecsFromModel(model || '');
    let location = inferred.location;
    let resolution = inferred.resolution;

    const restJoined = parts.slice(idxOffset + 2).join(' ').toUpperCase();
    if (restJoined.includes('OUTDOOR') || restJoined.includes('خارجي')) location = 'OUTDOOR';
    else if (restJoined.includes('INDOOR') || restJoined.includes('داخلي')) location = 'INDOOR';

    const mpMatch = restJoined.match(/(\d+)\s*MP/);
    if (mpMatch) resolution = `${mpMatch[1]}MP`;

    items.push({
      id: `cam-bulk-${now}-${i}`,
      model: (model || '').toUpperCase(),
      serialNumber: (serialNumber || '').toUpperCase(),
      location,
      resolution: resolution || '4MP',
      cameraForm: inferred.cameraForm,
    });
  }
  return items;
}

export function getDisplayResolution(project: ProjectData, stats: CameraStats): string {
  if ((project.cameraResolutionOverride || '').trim()) {
    return project.cameraResolutionOverride.trim();
  }
  return stats.resolutionSummarySlash;
}

export function sanitizeFilename(name: string): string {
  return (name || 'PROJECT').trim().replace(/[^a-zA-Z0-9\u0600-\u06FF_-]+/g, '_').replace(/^_+|_+$/g, '').toUpperCase();
}

export function estimate90DayStorageTb(project: ProjectData): number {
  if (!project.cameras || project.cameras.length === 0) return 0;
  const fps = Math.max(5, Math.min(30, parseFloat(project.fps || '10') || 10));
  const fpsFactor = fps / 10;
  const motionFactor = (project.recordingType || '').toUpperCase() === 'MOTION' ? 0.65 : 1.0;

  let totalGbPerDay = 0;
  for (const cam of project.cameras) {
    const mp = parseFloat(cam.resolution || '4') || 4;
    let baseGbPerDay = 13.5;
    if (mp <= 2) baseGbPerDay = 8.5;
    else if (mp <= 4) baseGbPerDay = 13.5;
    else if (mp <= 6) baseGbPerDay = 17.5;
    else baseGbPerDay = 24.0;
    totalGbPerDay += baseGbPerDay * fpsFactor * motionFactor;
  }
  const requiredTb = (totalGbPerDay * 90) / 930;
  return Number(requiredTb.toFixed(1));
}

export interface CivilDefenseCompliance {
  isCompliant: boolean;
  statusLabel: 'مطابق' | 'غير مطابق';
  camerasComplete: boolean;
  completeCamerasCount: number;
  totalCameras: number;
  duplicateSerialCount: number;
  storageSufficient: boolean;
  installedTb: number;
  required90Tb: number;
  reasons: string[];
}

export function evaluateCivilDefenseCompliance(project: ProjectData): CivilDefenseCompliance {
  const stats = computeCameraStats(project.cameras || []);
  const hddSummary = formatHddSummaryLines(project.hdds || []);
  const required90Tb = estimate90DayStorageTb(project);
  const installedTb = hddSummary.totalTb;

  const completeCamerasCount = (project.cameras || []).filter(
    (c) => (c.model || '').trim().length > 0 && (c.serialNumber || '').trim().length > 0
  ).length;

  const totalCameras = project.cameras?.length || 0;
  const duplicateSerialCount = stats.duplicateSerials.size;
  const camerasComplete = totalCameras > 0 && completeCamerasCount === totalCameras && duplicateSerialCount === 0;
  const storageSufficient = totalCameras > 0 && installedTb > 0 && installedTb >= required90Tb;

  const reasons: string[] = [];
  if (totalCameras === 0) reasons.push('لم يتم إضافة كاميرات للمشروع بعد');
  else {
    if (completeCamerasCount < totalCameras) reasons.push(`توجد ${totalCameras - completeCamerasCount} كاميرا بياناتها غير مكتملة`);
    if (duplicateSerialCount > 0) reasons.push(`يوجد ${duplicateSerialCount} رقم تسلسلي مكرر في قائمة الكاميرات`);
  }
  if (totalCameras > 0) {
    if (installedTb <= 0) reasons.push('لم يتم تحديد أقراص التخزين (HDD)');
    else if (installedTb < required90Tb) reasons.push(`السعة المركبة (${installedTb} TB) أقل من المطلوب لـ 90 يوماً (${required90Tb} TB)`);
  }

  const isCompliant = camerasComplete && storageSufficient;
  return {
    isCompliant, statusLabel: isCompliant ? 'مطابق' : 'غير مطابق', camerasComplete, completeCamerasCount, totalCameras, duplicateSerialCount, storageSufficient, installedTb, required90Tb, reasons,
  };
}

export type AuditSeverity = 'critical' | 'warning' | 'pass';

export interface ComplianceCheckItem {
  id: string;
  category: string;
  title: string;
  status: AuditSeverity;
  detail: string;
  requirement: string;
}

export interface UaqComplianceAudit {
  isCompliant: boolean;
  statusLabel: 'مطابق' | 'غير مطابق';
  passedCount: number;
  totalChecks: number;
  criticalCount: number;
  warningCount: number;
  totalRecorderChannels: number;
  placedDrawingCameras: number;
  checks: ComplianceCheckItem[];
  gaps: ComplianceCheckItem[];
}

function parseChannelCount(channelsStr: string): number {
  const m = (channelsStr || '').match(/(\d+)/);
  return m ? parseInt(m[1], 10) : 0;
}

export function runUaqComplianceAudit(project: ProjectData): UaqComplianceAudit {
  const stats = computeCameraStats(project.cameras || []);
  const hddSummary = formatHddSummaryLines(project.hdds || []);
  const required90Tb = estimate90DayStorageTb(project);
  const installedTb = hddSummary.totalTb;
  const recordedDays = computeRecordingDays(project.recordingDateFrom || '', project.recordingDateTo || '');
  const checks: ComplianceCheckItem[] = [];

  // 1. Cameras
  const incompleteCameras = (project.cameras || []).filter((c) => !(c.model || '').trim() || !(c.serialNumber || '').trim()).length;
  if (stats.total === 0) {
    checks.push({ id: 'cameras-list', category: 'الكاميرات', title: 'قائمة الكاميرات', status: 'critical', detail: 'لم يتم إدخال أي كاميرا.', requirement: 'توثيق جميع الكاميرات.' });
  } else if (incompleteCameras > 0 || stats.duplicateSerials.size > 0) {
    checks.push({ id: 'cameras-list', category: 'الكاميرات', title: 'قائمة الكاميرات', status: 'critical', detail: 'نقص أو تكرار في بيانات الكاميرات.', requirement: 'موديل ورقم تسلسلي فريد.' });
  } else {
    checks.push({ id: 'cameras-list', category: 'الكاميرات', title: 'قائمة الكاميرات', status: 'pass', detail: 'مكتملة بدون تكرار.', requirement: 'توثيق كامل.' });
  }

  // 2. Camera Quality
  const lowResCameras = (project.cameras || []).filter((c) => (parseFloat(c.resolution || '0') || 0) < 2).length;
  const fpsVal = parseFloat(project.fps || '0') || 0;
  if (lowResCameras > 0) {
    checks.push({ id: 'camera-quality', category: 'الكاميرات', title: 'الدقة و FPS', status: 'critical', detail: `${lowResCameras} كاميرا أقل من 2MP.`, requirement: '2MP و 10 FPS.' });
  } else if (fpsVal < 10) {
    checks.push({ id: 'camera-quality', category: 'الكاميرات', title: 'الدقة و FPS', status: 'warning', detail: `FPS ${fpsVal} أقل من 10.`, requirement: '10 FPS.' });
  } else {
    checks.push({ id: 'camera-quality', category: 'الكاميرات', title: 'الدقة و FPS', status: 'pass', detail: 'مطابقة للمعايير.', requirement: '2MP و 10 FPS.' });
  }

  // 3. Recorder
  const totalRecorderChannels = (project.recorders || []).reduce((sum, r) => sum + parseChannelCount(r.channels || ''), 0);
  const incompleteRecorders = (project.recorders || []).filter((r) => !(r.model || '').trim() || !(r.serialNumber || '').trim()).length;
  if (!project.recorders || project.recorders.length === 0) {
    checks.push({ id: 'recorder-capacity', category: 'أجهزة التسجيل', title: 'سعة القنوات', status: 'critical', detail: 'لا يوجد جهاز تسجيل.', requirement: 'جهاز تسجيل بسعة كافية.' });
  } else if (totalRecorderChannels < stats.total) {
    checks.push({ id: 'recorder-capacity', category: 'أجهزة التسجيل', title: 'سعة القنوات', status: 'critical', detail: `القنوات ${totalRecorderChannels} أقل من الكاميرات ${stats.total}.`, requirement: 'قنوات >= كاميرات.' });
  } else if (incompleteRecorders > 0) {
    checks.push({ id: 'recorder-capacity', category: 'أجهزة التسجيل', title: 'سعة القنوات', status: 'critical', detail: 'بيانات NVR غير مكتملة.', requirement: 'موديل وسيريال.' });
  } else {
    checks.push({ id: 'recorder-capacity', category: 'أجهزة التسجيل', title: 'سعة القنوات', status: 'pass', detail: 'مكتمل.', requirement: 'سعة وتوثيق.' });
  }

  // 4. Storage
  if (installedTb <= 0) {
    checks.push({ id: 'storage-90', category: 'التخزين', title: 'سعة 90 يوماً', status: 'critical', detail: 'لا يوجد HDD.', requirement: 'سعة لـ 90 يوماً.' });
  } else if (stats.total > 0 && installedTb < required90Tb) {
    checks.push({ id: 'storage-90', category: 'التخزين', title: 'سعة 90 يوماً', status: 'critical', detail: `المركب ${installedTb}TB أقل من المطلوب ${required90Tb}TB.`, requirement: 'سعة كافية.' });
  } else {
    checks.push({ id: 'storage-90', category: 'التخزين', title: 'سعة 90 يوماً', status: 'pass', detail: 'السعة كافية.', requirement: 'سعة كافية.' });
  }

  // 5. Log
  const isCont = (project.recordingType || '').toUpperCase() === 'CONT';
  if (project.recordingDays90 !== 'YES') {
    checks.push({ id: 'recording-log', category: 'التخزين', title: 'سجل التسجيل', status: 'critical', detail: 'أيام التسجيل 90 = NO.', requirement: 'تسجيل مستمر 90 يوماً.' });
  } else if (recordedDays === null) {
    checks.push({ id: 'recording-log', category: 'التخزين', title: 'سجل التسجيل', status: 'warning', detail: 'التواريخ غير مكتملة.', requirement: 'تواريخ صحيحة.' });
  } else if (recordedDays < 80) {
    checks.push({ id: 'recording-log', category: 'التخزين', title: 'سجل التسجيل', status: 'warning', detail: `المدة ${recordedDays} يوم فقط.`, requirement: '90 يوماً.' });
  } else if (!isCont) {
    checks.push({ id: 'recording-log', category: 'التخزين', title: 'سجل التسجيل', status: 'warning', detail: 'التسجيل ليس CONT.', requirement: 'CONT.' });
  } else {
    checks.push({ id: 'recording-log', category: 'التخزين', title: 'سجل التسجيل', status: 'pass', detail: 'مكتمل.', requirement: 'تسجيل مستمر.' });
  }

  // 6. UPS
  const hasUps = project.ups && project.ups.length > 0 && project.ups.some(u => u.quantity > 0);
  const incompleteUps = project.ups && project.ups.some(u => !(u.model || '').trim() || !(u.serialNumber || '').trim());
  if (!hasUps) {
    checks.push({ id: 'ups-backup', category: 'UPS', title: 'البطارية الاحتياطية', status: 'critical', detail: 'لا يوجد UPS.', requirement: 'توفير UPS.' });
  } else if (incompleteUps) {
    checks.push({ id: 'ups-backup', category: 'UPS', title: 'البطارية الاحتياطية', status: 'warning', detail: 'بيانات UPS غير مكتملة.', requirement: 'موديل وسيريال.' });
  } else {
    checks.push({ id: 'ups-backup', category: 'UPS', title: 'البطارية الاحتياطية', status: 'pass', detail: 'مكتمل.', requirement: 'توثيق كامل.' });
  }

  // 7. Infra
  const infraIssues: string[] = [];
  if (project.properCabling !== 'YES') infraIssues.push('توصيلات غير مطابقة');
  if (project.recorderSafeAndClean !== 'YES') infraIssues.push('أجهزة التسجيل غير آمنة');
  if (!(project.cableType || '').trim()) infraIssues.push('نوع التمديد غير محدد');
  if (!(project.rack || '').trim()) infraIssues.push('Rack غير محدد');
  if (!(project.noOfDisplay || '').trim() && (!project.monitors || project.monitors.length === 0)) infraIssues.push('شاشة العرض غير محددة');

  if (infraIssues.length > 0) {
    checks.push({ id: 'infra-cabling', category: 'البنية التحتية', title: 'التمديدات والشاشة', status: project.properCabling !== 'YES' || project.recorderSafeAndClean !== 'YES' ? 'critical' : 'warning', detail: infraIssues.join(' · '), requirement: 'بنية تحتية سليمة.' });
  } else {
    checks.push({ id: 'infra-cabling', category: 'البنية التحتية', title: 'التمديدات والشاشة', status: 'pass', detail: 'سليمة.', requirement: 'سليمة.' });
  }

  // 8. Coverage
  const entrances = parseInt(project.noOfEntrance || '0', 10) || 0;
  const lifts = parseInt(project.noOfLifts || '0', 10) || 0;
  const coverageWarnings: string[] = [];
  if (entrances > 0 && stats.outdoor === 0) coverageWarnings.push('لا توجد كاميرات خارجية');
  if (lifts > 0 && stats.indoor < lifts) coverageWarnings.push('كاميرات داخلية أقل من المصاعد');
  if (coverageWarnings.length > 0) {
    checks.push({ id: 'coverage-check', category: 'التغطية', title: 'تغطية المداخل', status: 'warning', detail: coverageWarnings.join(' · '), requirement: 'تغطية شاملة.' });
  } else {
    checks.push({ id: 'coverage-check', category: 'التغطية', title: 'تغطية المداخل', status: 'pass', detail: 'متوازن.', requirement: 'تغطية شاملة.' });
  }

  // 9. Drawings
  const placedDrawingCameras = (project.floorPlans || []).reduce((sum, sheet) => sum + sheet.cameras.filter((c) => c.type !== 'SYSTEM').length, 0);
  if (!project.floorPlans || project.floorPlans.length === 0 || placedDrawingCameras === 0) {
    checks.push({ id: 'drawing-parity', category: 'المخططات', title: 'تطابق المخططات', status: 'warning', detail: 'لم يتم التوزيع.', requirement: 'تطابق تام.' });
  } else if (placedDrawingCameras !== stats.total) {
    checks.push({ id: 'drawing-parity', category: 'المخططات', title: 'تطابق المخططات', status: 'warning', detail: `المخططات ${placedDrawingCameras} لا تطابق القائمة ${stats.total}.`, requirement: 'تطابق تام.' });
  } else {
    checks.push({ id: 'drawing-parity', category: 'المخططات', title: 'تطابق المخططات', status: 'pass', detail: 'تطابق كامل.', requirement: 'تطابق تام.' });
  }

  // 10. Meta
  const missingMeta: string[] = [];
  if (!(project.facilityName || '').trim()) missingMeta.push('اسم المنشأة');
  if (!(project.licenseOrPlotNo || '').trim()) missingMeta.push('رقم الرخصة');
  if (!(project.area || '').trim()) missingMeta.push('المنطقة');
  if (!(project.stickerNumber || '').trim()) missingMeta.push('رقم اللوحة');
  if (!(project.loginId || '').trim() || !(project.loginPass || '').trim()) missingMeta.push('بيانات الدخول');

  if (missingMeta.length > 0) {
    checks.push({ id: 'report-metadata', category: 'بيانات التقرير', title: 'بيانات إدارية', status: 'warning', detail: `مفقود: ${missingMeta.join('، ')}.`, requirement: 'استكمال البيانات.' });
  } else {
    checks.push({ id: 'report-metadata', category: 'بيانات التقرير', title: 'بيانات إدارية', status: 'pass', detail: 'مكتملة.', requirement: 'مكتملة.' });
  }

  const criticalCount = checks.filter((c) => c.status === 'critical').length;
  const warningCount = checks.filter((c) => c.status === 'warning').length;
  const passedCount = checks.filter((c) => c.status === 'pass').length;
  const gaps = checks.filter((c) => c.status !== 'pass');
  const isCompliant = criticalCount === 0;

  return { isCompliant, statusLabel: isCompliant ? 'مطابق' : 'غير مطابق', passedCount, totalChecks: checks.length, criticalCount, warningCount, totalRecorderChannels, placedDrawingCameras, checks, gaps };
}