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

export function computeCameraStats(cameras: CameraItem[]): CameraStats {
  let indoor = 0;
  let outdoor = 0;
  const resCounts = new Map<string, number>();
  const serialSeen = new Map<string, number>();

  for (const cam of cameras) {
    if (cam.location === 'OUTDOOR') outdoor++;
    else indoor++;

    // حماية ضد القيم الفارغة
    const resKey = (cam.resolution || '4MP').trim().toUpperCase().replace(/\s+/g, '');
    resCounts.set(resKey, (resCounts.get(resKey) || 0) + 1);

    // حماية ضد الرقم التسلسلي الفارغ (هنا كان سبب المشكلة)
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

  const resolutionSummarySlash =
    sortedRes.length > 0 ? sortedRes.map(([res]) => res).join(' / ') : '-';

  const resolutionBreakdownLine =
    sortedRes.length > 0
      ? sortedRes
          .map(([res, count]) => {
            const spacedRes = res.replace(/^(\d+(?:\.\d+)?)(MP)$/i, '$1 MP');
            return `${count} CAMERA ${spacedRes}`;
          })
          .join(' - ')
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
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const items: CameraItem[] = [];
  const now = Date.now();

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const tokens = line
      .split(/\t|,|;|\s{2,}/)
      .map((t) => t.trim())
      .filter(Boolean);

    const parts = tokens.length >= 2 ? tokens : line.split(/\s+/).filter(Boolean);
    if (parts.length === 0) continue;

    if (/^(no\.?|#|model|serial|s\/n|sn)/i.test(parts[0]) && parts.length <= 4 && /serial|model/i.test(line)) {
      continue;
    }

    let idxOffset = 0;
    if (/^\d+\.?$/.test(parts[0]) && parts.length >= 2) {
      idxOffset = 1;
    }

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
  return (name || 'PROJECT')
    .trim()
    .replace(/[^a-zA-Z0-9\u0600-\u06FF_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .toUpperCase();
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
  const camerasComplete =
    totalCameras > 0 && completeCamerasCount === totalCameras && duplicateSerialCount === 0;

  const storageSufficient =
    totalCameras > 0 && installedTb > 0 && installedTb >= required90Tb;

  const reasons: string[] = [];
  if (totalCameras === 0) {
    reasons.push('لم يتم إضافة كاميرات للمشروع بعد');
  } else {
    if (completeCamerasCount < totalCameras) {
      reasons.push(`توجد ${totalCameras - completeCamerasCount} كاميرا بياناتها غير مكتملة (الموديل أو الرقم التسلسلي)`);
    }
    if (duplicateSerialCount > 0) {
      reasons.push(`يوجد ${duplicateSerialCount} رقم تسلسلي مكرر في قائمة الكاميرات`);
    }
  }

  if (totalCameras > 0) {
    if (installedTb <= 0) {
      reasons.push('لم يتم تحديد أقراص التخزين (HDD)');
    } else if (installedTb < required90Tb) {
      reasons.push(`السعة المركبة (${installedTb} TB) أقل من المطلوب لـ 90 يوماً (${required90Tb} TB)`);
    }
  }

  const isCompliant = camerasComplete && storageSufficient;

  return {
    isCompliant,
    statusLabel: isCompliant ? 'مطابق' : 'غير مطابق',
    camerasComplete,
    completeCamerasCount,
    totalCameras,
    duplicateSerialCount,
    storageSufficient,
    installedTb,
    required90Tb,
    reasons,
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

  // 1. Cameras completeness & duplicate serial check
  const incompleteCameras = (project.cameras || []).filter(
    (c) => !(c.model || '').trim() || !(c.serialNumber || '').trim()
  ).length;

  if (stats.total === 0) {
    checks.push({
      id: 'cameras-list',
      category: 'الكاميرات',
      title: 'قائمة الكاميرات والأرقام التسلسلية',
      status: 'critical',
      detail: 'لم يتم إدخال أي كاميرا في المشروع حتى الآن.',
      requirement: 'يجب توثيق جميع الكاميرات مع الموديل والرقم التسلسلي الفريد لكل كاميرا.',
    });
  } else if (incompleteCameras > 0 || stats.duplicateSerials.size > 0) {
    const msgs: string[] = [];
    if (incompleteCameras > 0) msgs.push(`${incompleteCameras} كاميرا بدون موديل أو رقم تسلسلي`);
    if (stats.duplicateSerials.size > 0) msgs.push(`${stats.duplicateSerials.size} رقم تسلسلي مكرر`);
    checks.push({
      id: 'cameras-list',
      category: 'الكاميرات',
      title: 'قائمة الكاميرات والأرقام التسلسلية',
      status: 'critical',
      detail: `نقص أو تكرار في بيانات الكاميرات: ${msgs.join('، ')}.`,
      requirement: 'يجب أن تحتوي كل كاميرا على موديل ورقم تسلسلي فريد بدون تكرار.',
    });
  } else {
    checks.push({
      id: 'cameras-list',
      category: 'الكاميرات',
      title: 'قائمة الكاميرات والأرقام التسلسلية',
      status: 'pass',
      detail: `جميع الكاميرات (${stats.total}/${stats.total}) مكتملة الموديل والرقم التسلسلي بدون تكرار.`,
      requirement: 'توثيق كامل للموديل والرقم التسلسلي الفريد.',
    });
  }

  // 2. Camera minimum resolution & FPS check
  const lowResCameras = (project.cameras || []).filter((c) => (parseFloat(c.resolution || '0') || 0) < 2).length;
  const fpsVal = parseFloat(project.fps || '0') || 0;
  if (lowResCameras > 0) {
    checks.push({
      id: 'camera-quality',
      category: 'الكاميرات',
      title: 'دقة الكاميرات ومعدل الإطارات (FPS)',
      status: 'critical',
      detail: `توجد ${lowResCameras} كاميرا بدقة أقل من 2MP.`,
      requirement: 'الحد الأدنى المعتمد لدقة الكاميرات هو 2MP (1080p) ومعدل 10 FPS على الأقل.',
    });
  } else if (fpsVal < 10) {
    checks.push({
      id: 'camera-quality',
      category: 'الكاميرات',
      title: 'دقة الكاميرات ومعدل الإطارات (FPS)',
      status: 'warning',
      detail: `معدل اللقطات الحالي (${project.fps || '0'} FPS) أقل من المعدل القياسي الموصى به (10 FPS).`,
      requirement: 'يوصى بضبط معدل الإطارات على 10 FPS أو أعلى لضمان وضوح الحركة.',
    });
  } else {
    checks.push({
      id: 'camera-quality',
      category: 'الكاميرات',
      title: 'دقة الكاميرات ومعدل الإطارات (FPS)',
      status: 'pass',
      detail: `دقة الكاميرات (${stats.resolutionSummarySlash}) ومعدل ${fpsVal} FPS مطابقة للمعايير.`,
      requirement: 'دقة 2MP فأعلى ومعدل 10 FPS فأعلى.',
    });
  }

  // 3. Recorder channel capacity & serial completeness
  const totalRecorderChannels = (project.recorders || []).reduce(
    (sum, r) => sum + parseChannelCount(r.channels || ''),
    0
  );
  const incompleteRecorders = (project.recorders || []).filter(
    (r) => !(r.model || '').trim() || !(r.serialNumber || '').trim()
  ).length;

  if (!project.recorders || project.recorders.length === 0) {
    checks.push({
      id: 'recorder-capacity',
      category: 'أجهزة التسجيل',
      title: 'أجهزة التسجيل (NVR/DVR) وسعة القنوات',
      status: 'critical',
      detail: 'لا يوجد أي جهاز تسجيل مسجل في المشروع.',
      requirement: 'يجب توفر جهاز تسجيل بسعة قنوات تغطي إجمالي عدد الكاميرات مع رقم تسلسلي موثق.',
    });
  } else if (totalRecorderChannels < stats.total) {
    checks.push({
      id: 'recorder-capacity',
      category: 'أجهزة التسجيل',
      title: 'أجهزة التسجيل (NVR/DVR) وسعة القنوات',
      status: 'critical',
      detail: `إجمالي قنوات التسجيل (${totalRecorderChannels} CH) أقل من عدد الكاميرات (${stats.total}).`,
      requirement: 'يجب أن يكون مجموع قنوات أجهزة التسجيل أكبر من أو يساوي عدد الكاميرات.',
    });
  } else if (incompleteRecorders > 0) {
    checks.push({
      id: 'recorder-capacity',
      category: 'أجهزة التسجيل',
      title: 'أجهزة التسجيل (NVR/DVR) وسعة القنوات',
      status: 'critical',
      detail: `يوجد ${incompleteRecorders} جهاز تسجيل بدون موديل أو رقم تسلسلي (S/N).`,
      requirement: 'إلزامي إدراج موديل والرقم التسلسلي لكل NVR/DVR في القائمة التقنية.',
    });
  } else {
    checks.push({
      id: 'recorder-capacity',
      category: 'أجهزة التسجيل',
      title: 'أجهزة التسجيل (NVR/DVR) وسعة القنوات',
      status: 'pass',
      detail: `${project.recorders.length} جهاز تسجيل بإجمالي ${totalRecorderChannels} قناة تغطي ${stats.total} كاميرا مع أرقام تسلسلية مكتملة.`,
      requirement: 'سعة قنوات كافية وتوثيق كامل للأرقام التسلسلية.',
    });
  }

  // 4. 90-Day HDD Storage Capacity
  if (installedTb <= 0) {
    checks.push({
      id: 'storage-90',
      category: 'التخزين 90 يوم',
      title: 'سعة أقراص التخزين المطلوبة لـ 90 يوماً',
      status: 'critical',
      detail: 'لم يتم إدخال أي أقراص تخزين (HDD).',
      requirement: 'يجب توفر سعة تخزين تكفي لحفظ تسجيلات جميع الكاميرات لمدة 90 يوماً متواصلة.',
    });
  } else if (stats.total > 0 && installedTb < required90Tb) {
    const deficit = Number((required90Tb - installedTb).toFixed(1));
    checks.push({
      id: 'storage-90',
      category: 'التخزين 90 يوم',
      title: 'سعة أقراص التخزين المطلوبة لـ 90 يوماً',
      status: 'critical',
      detail: `السعة المركبة (${installedTb} TB) أقل من المقدّر المطلوب (${required90Tb} TB) بعجز ${deficit} TB.`,
      requirement: 'معيار أم القيوين يلزم بالاحتفاظ بـ 90 يوم تسجيل كامل دون انقطاع.',
    });
  } else {
    checks.push({
      id: 'storage-90',
      category: 'التخزين 90 يوم',
      title: 'سعة أقراص التخزين المطلوبة لـ 90 يوماً',
      status: 'pass',
      detail: `السعة المركبة (${installedTb} TB) تغطي السعة المقدرة لـ 90 يوماً (${required90Tb} TB).`,
      requirement: 'سعة HDD كافية لتسجيل 90 يوماً متواصلة.',
    });
  }

  // 5. Continuous Recording Mode & 90-Day Recording Dates
  const isCont = (project.recordingType || '').toUpperCase() === 'CONT';
  if (project.recordingDays90 !== 'YES') {
    checks.push({
      id: 'recording-log',
      category: 'التخزين 90 يوم',
      title: 'سجل تواريخ التسجيل ونوع التسجيل (CONT)',
      status: 'critical',
      detail: 'حقل أيام التسجيل 90 مضبوط على NO.',
      requirement: 'يجب تفعيل التسجيل المستمر (CONT) وإثبات توفر سجل 90 يوماً في تقرير التفتيش.',
    });
  } else if (recordedDays === null) {
    checks.push({
      id: 'recording-log',
      category: 'التخزين 90 يوم',
      title: 'سجل تواريخ التسجيل ونوع التسجيل (CONT)',
      status: 'warning',
      detail: 'تواريخ بداية ونهاية التسجيل غير مكتملة أو بصيغة غير قياسية (DD/MM/YYYY).',
      requirement: 'إدراج أقدم وأحدث تاريخ تسجيل ظاهر على جهاز الـ NVR.',
    });
  } else if (recordedDays < 80) {
    checks.push({
      id: 'recording-log',
      category: 'التخزين 90 يوم',
      title: 'سجل تواريخ التسجيل ونوع التسجيل (CONT)',
      status: 'warning',
      detail: `المدة بين تواريخ التسجيل المدخلة هي ${recordedDays} يوماً فقط (أقل من 90 يوماً).`,
      requirement: 'يفضل أن تغطي فترة التسجيل الفعلية 90 يوماً عند التجديد.',
    });
  } else if (!isCont) {
    checks.push({
      id: 'recording-log',
      category: 'التخزين 90 يوم',
      title: 'سجل تواريخ التسجيل ونوع التسجيل (CONT)',
      status: 'warning',
      detail: `نوع التسجيل مضبوط على (${project.recordingType}) بدلاً من التسجيل المستمر (CONT).`,
      requirement: 'معايير التفتيش تفضل التسجيل المستمر (CONT) على مدار الساعة.',
    });
  } else {
    checks.push({
      id: 'recording-log',
      category: 'التخزين 90 يوم',
      title: 'سجل تواريخ التسجيل ونوع التسجيل (CONT)',
      status: 'pass',
      detail: `التسجيل مستمر (CONT) وفترة التواريخ المسجلة ${recordedDays} يوماً (${project.recordingDateFrom} → ${project.recordingDateTo}).`,
      requirement: 'تسجيل مستمر وتواريخ موثقة في التقرير.',
    });
  }

  // 6. UPS Backup Power Requirement
  const hasUps = project.ups && project.ups.length > 0 && project.ups.some(u => u.quantity > 0);
  const incompleteUps = project.ups && project.ups.some(u => !(u.model || '').trim() || !(u.serialNumber || '').trim());

  if (!hasUps) {
    checks.push({
      id: 'ups-backup',
      category: 'UPS والطاقة',
      title: 'البطارية الاحتياطية (UPS)',
      status: 'critical',
      detail: 'لم يتم توفير وحدة UPS للنظام (العدد = 0).',
      requirement: 'إلزامي توفر بطارية احتياطية UPS لضمان استمرار عمل الكاميرات وجهاز التسجيل عند انقطاع الكهرباء.',
    });
  } else if (incompleteUps) {
    checks.push({
      id: 'ups-backup',
      category: 'UPS والطاقة',
      title: 'البطارية الاحتياطية (UPS)',
      status: 'warning',
      detail: 'بيانات الموديل أو الرقم التسلسلي (S/N) لجهاز UPS غير مكتملة في القائمة التقنية.',
      requirement: 'توثيق موديل UPS والرقم التسلسلي في الصفحة الثانية من القائمة التقنية.',
    });
  } else {
    const totalUps = project.ups.reduce((sum, u) => sum + (u.quantity || 0), 0);
    checks.push({
      id: 'ups-backup',
      category: 'UPS والطاقة',
      title: 'البطارية الاحتياطية (UPS)',
      status: 'pass',
      detail: `متوفر ${totalUps} وحدة UPS.`,
      requirement: 'توفر UPS مع موديل ورقم تسلسلي موثق.',
    });
  }

  // 7. Cabling, Rack & Recorder Safety
  const infraIssues: string[] = [];
  if (project.properCabling !== 'YES') infraIssues.push('حالة التوصيلات غير مطابقة (NO)');
  if (project.recorderSafeAndClean !== 'YES') infraIssues.push('حالة أجهزة التسجيل غير آمنة/نظيفة (NO)');
  if (!(project.cableType || '').trim()) infraIssues.push('نوع التمديد غير محدد');
  if (!(project.rack || '').trim()) infraIssues.push('حجم الخزانة الشبكية (Rack) غير محدد');
  if (!(project.noOfDisplay || '').trim()) infraIssues.push('شاشة العرض غير محددة');

  if (infraIssues.length > 0) {
    checks.push({
      id: 'infra-cabling',
      category: 'البنية التحتية',
      title: 'التمديدات، الخزانة (Rack)، وشاشة العرض',
      status: project.properCabling !== 'YES' || project.recorderSafeAndClean !== 'YES' ? 'critical' : 'warning',
      detail: infraIssues.join(' · '),
      requirement: 'حماية أجهزة التسجيل داخل Rack مغلق وتمديدات سليمة (CAT 6) وشاشة عرض.',
    });
  } else {
    checks.push({
      id: 'infra-cabling',
      category: 'البنية التحتية',
      title: 'التمديدات، الخزانة (Rack)، وشاشة العرض',
      status: 'pass',
      detail: `التمديدات (${project.cableType}) والخزانة (${project.rack}) والشاشة (${project.noOfDisplay}) بحالة سليمة وآمنة.`,
      requirement: 'تمديدات سليمة وخزانة آمنة وشاشة عرض.',
    });
  }

  // 8. Outdoor & Entrance / Lift Coverage Check
  const entrances = parseInt(project.noOfEntrance || '0', 10) || 0;
  const lifts = parseInt(project.noOfLifts || '0', 10) || 0;
  const coverageWarnings: string[] = [];
  if (entrances > 0 && stats.outdoor === 0) {
    coverageWarnings.push(`المبنى يحتوي على ${entrances} مدخل ولا توجد كاميرات خارجية (Outdoor) مسجلة`);
  }
  if (lifts > 0 && stats.indoor < lifts) {
    coverageWarnings.push(`عدد الكاميرات الداخلية (${stats.indoor}) أقل من عدد المصاعد (${lifts})`);
  }
  if (coverageWarnings.length > 0) {
    checks.push({
      id: 'coverage-check',
      category: 'التغطية الأمنية',
      title: 'تغطية المداخل والمحيط الخارجي والمصاعد',
      status: 'warning',
      detail: coverageWarnings.join(' · '),
      requirement: 'تغطية جميع المداخل ومحيط المبنى الخارجي والمصاعد ومخارج الطوارئ.',
    });
  } else {
    checks.push({
      id: 'coverage-check',
      category: 'التغطية الأمنية',
      title: 'تغطية المداخل والمحيط الخارجي والمصاعد',
      status: 'pass',
      detail: `توزيع متوازن (${stats.indoor} داخلي و ${stats.outdoor} خارجي) متناسب مع المداخل (${project.noOfEntrance || '-'}) والمصاعد (${project.noOfLifts || '-'}).`,
      requirement: 'تغطية المداخل والمخارج والمصاعد.',
    });
  }

  // 9. Floor Plan Drawing Parity vs Camera List
  const placedDrawingCameras = (project.floorPlans || []).reduce(
    (sum, sheet) => sum + sheet.cameras.filter((c) => c.type !== 'SYSTEM').length,
    0
  );
  if (!project.floorPlans || project.floorPlans.length === 0 || placedDrawingCameras === 0) {
    checks.push({
      id: 'drawing-parity',
      category: 'المخططات',
      title: 'تطابق المخططات الهندسية مع قائمة الكاميرات',
      status: 'warning',
      detail: 'لم يتم توزيع الكاميرات على مخططات الطوابق بعد.',
      requirement: 'يجب أن يطابق عدد الكاميرات المرسومة في المخططات إجمالي القائمة التقنية.',
    });
  } else if (placedDrawingCameras !== stats.total) {
    checks.push({
      id: 'drawing-parity',
      category: 'المخططات',
      title: 'تطابق المخططات الهندسية مع قائمة الكاميرات',
      status: 'warning',
      detail: `عدد الكاميرات على المخططات (${placedDrawingCameras}) لا يطابق القائمة التقنية (${stats.total}) — فرق ${Math.abs(stats.total - placedDrawingCameras)} كاميرا.`,
      requirement: 'تطابق عدد الكاميرات المرسومة في المخططات الهندسية مع تقرير التفتيش والقائمة التقنية.',
    });
  } else {
    checks.push({
      id: 'drawing-parity',
      category: 'المخططات',
      title: 'تطابق المخططات الهندسية مع قائمة الكاميرات',
      status: 'pass',
      detail: `تطابق كامل: ${placedDrawingCameras} كاميرا موزعة على ${project.floorPlans.length} مخطط طابق.`,
      requirement: 'تطابق تام بين المخططات والقائمة التقنية.',
    });
  }

  // 10. Mandatory Report Identifiers & Login Data
  const missingMeta: string[] = [];
  if (!(project.facilityName || '').trim()) missingMeta.push('اسم المنشأة');
  if (!(project.licenseOrPlotNo || '').trim()) missingMeta.push('رقم الرخصة / مخطط الأرض');
  if (!(project.area || '').trim()) missingMeta.push('المنطقة');
  if (!(project.stickerNumber || '').trim()) missingMeta.push('رقم الملصق / اللوحة (Sticker)');
  if (!(project.loginId || '').trim() || !(project.loginPass || '').trim()) missingMeta.push('بيانات الدخول (ID / PASS)');

  if (missingMeta.length > 0) {
    checks.push({
      id: 'report-metadata',
      category: 'بيانات التقرير',
      title: 'البيانات الإدارية الإلزامية وبيانات الدخول',
      status: 'warning',
      detail: `حقول مفقودة مطلوبة عند التسليم: ${missingMeta.join('، ')}.`,
      requirement: 'استكمال رقم الرخصة/مخطط الأرض، المنطقة، رقم اللوحة، وبيانات دخول المفتش.',
    });
  } else {
    checks.push({
      id: 'report-metadata',
      category: 'بيانات التقرير',
      title: 'البيانات الإدارية الإلزامية وبيانات الدخول',
      status: 'pass',
      detail: `كافة البيانات الإدارية (مخطط ${project.licenseOrPlotNo} · لوحة ${project.stickerNumber}) وبيانات الدخول مكتملة.`,
      requirement: 'توفير كافة المعرفات وبيانات الدخول في تقرير التفتيش.',
    });
  }

  const criticalCount = checks.filter((c) => c.status === 'critical').length;
  const warningCount = checks.filter((c) => c.status === 'warning').length;
  const passedCount = checks.filter((c) => c.status === 'pass').length;
  const gaps = checks.filter((c) => c.status !== 'pass');
  const isCompliant = criticalCount === 0;

  return {
    isCompliant,
    statusLabel: isCompliant ? 'مطابق' : 'غير مطابق',
    passedCount,
    totalChecks: checks.length,
    criticalCount,
    warningCount,
    totalRecorderChannels,
    placedDrawingCameras,
    checks,
    gaps,
  };
}