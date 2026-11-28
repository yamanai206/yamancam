import JSZip from 'jszip';
import { CompanySettings, ProjectData } from '../types/project';

export interface CloudSyncSettings {
  enabled: boolean;
  autoSyncOnChange: boolean;
  includeCompanySettings: boolean;
  lastSyncedAt: string | null;
  lastZipExportAt: string | null;
  lastArchiveSizeKb: number | null;
  syncedProjectCount: number;
  snapshotCount: number;
  /** True when the last sync had to strip embedded floor-plan images to fit localStorage quota */
  imagesStrippedInLastSync: boolean;
}

export const CLOUD_SYNC_SETTINGS_KEY = 'yamancam_cloud_sync_settings_v1';
export const CLOUD_VAULT_STORAGE_KEY = 'yamancam_cloud_vault_v1';

export const DEFAULT_CLOUD_SYNC_SETTINGS: CloudSyncSettings = {
  enabled: false,
  autoSyncOnChange: true,
  includeCompanySettings: true,
  lastSyncedAt: null,
  lastZipExportAt: null,
  lastArchiveSizeKb: null,
  syncedProjectCount: 0,
  snapshotCount: 0,
  imagesStrippedInLastSync: false,
};

export function loadCloudSyncSettings(): CloudSyncSettings {
  try {
    const raw = localStorage.getItem(CLOUD_SYNC_SETTINGS_KEY);
    if (!raw) return DEFAULT_CLOUD_SYNC_SETTINGS;
    return { ...DEFAULT_CLOUD_SYNC_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_CLOUD_SYNC_SETTINGS;
  }
}

export function saveCloudSyncSettings(settings: CloudSyncSettings): void {
  try {
    localStorage.setItem(CLOUD_SYNC_SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage quota issues
  }
}

function sanitizeFileSegment(raw: string): string {
  const cleaned = (raw || 'PROJECT')
    .trim()
    .replace(/[^a-zA-Z0-9\u0600-\u06FF_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned || 'PROJECT';
}

export interface MockCloudVaultSnapshot {
  version: number;
  syncedAt: string;
  projectCount: number;
  projects: ProjectData[];
  company?: CompanySettings;
}

/**
 * Saves a local mock-cloud vault snapshot to localStorage and returns updated sync stats.
 * If the snapshot exceeds localStorage quota, embedded floor-plan images are stripped
 * and the `imagesStrippedInLastSync` flag is set so the UI can warn the user.
 */
export function syncToMockCloudVault(
  projects: ProjectData[],
  company: CompanySettings,
  current: CloudSyncSettings
): CloudSyncSettings {
  const now = new Date().toISOString();
  const snapshot: MockCloudVaultSnapshot = {
    version: 1,
    syncedAt: now,
    projectCount: projects.length,
    projects,
    ...(current.includeCompanySettings ? { company } : {}),
  };

  const serialized = JSON.stringify(snapshot);
  const sizeKb = Math.max(1, Math.round((new Blob([serialized]).size / 1024) * 10) / 10);

  let imagesStripped = false;

  try {
    localStorage.setItem(CLOUD_VAULT_STORAGE_KEY, serialized);
  } catch {
    // Fallback: store lightweight metadata-only snapshot if large images exceed quota
    try {
      const liteProjects = projects.map((p) => ({
        ...p,
        floorPlans: p.floorPlans.map((fp) => ({ ...fp, imageDataUrl: null })),
      }));
      localStorage.setItem(
        CLOUD_VAULT_STORAGE_KEY,
        JSON.stringify({ ...snapshot, projects: liteProjects })
      );
      imagesStripped = true;
    } catch {
      // ignore if still above quota
    }
  }

  const next: CloudSyncSettings = {
    ...current,
    lastSyncedAt: now,
    lastArchiveSizeKb: sizeKb,
    syncedProjectCount: projects.length,
    snapshotCount: (current.snapshotCount || 0) + 1,
    imagesStrippedInLastSync: imagesStripped,
  };
  saveCloudSyncSettings(next);
  return next;
}

/**
 * Packages all projects (and optionally company settings) into a single compressed .zip archive
 * and triggers a browser download.
 */
export async function exportAllProjectsAsZip(
  projects: ProjectData[],
  company: CompanySettings,
  includeCompanySettings: boolean
): Promise<{ filename: string; sizeKb: number; exportedAt: string }> {
  const zip = new JSZip();
  const exportedAt = new Date().toISOString();
  const dateStamp = exportedAt.slice(0, 10);

  const totalCameras = projects.reduce((sum, p) => sum + p.cameras.length, 0);
  const totalFloors = projects.reduce((sum, p) => sum + p.floorPlans.length, 0);

  const manifest = {
    app: 'YamanCam',
    formatVersion: 1,
    mode: 'cloud-mock-zip-backup',
    exportedAt,
    projectCount: projects.length,
    totalCameras,
    totalFloorPlans: totalFloors,
    includesCompanySettings: includeCompanySettings,
    projects: projects.map((p) => ({
      id: p.id,
      facilityName: p.facilityName,
      referenceNo: p.referenceNo,
      area: p.area,
      cameras: p.cameras.length,
      floorPlans: p.floorPlans.length,
      updatedAt: p.updatedAt,
    })),
  };

  zip.file('manifest.json', JSON.stringify(manifest, null, 2));

  const projectsFolder = zip.folder('projects');
  const usedNames = new Set<string>();

  projects.forEach((proj, idx) => {
    const base = sanitizeFileSegment(proj.facilityName || `PROJECT_${idx + 1}`);
    const ref = sanitizeFileSegment(proj.referenceNo || String(idx + 1));
    let fileName = `${base}_${ref}.json`;
    let counter = 2;
    while (usedNames.has(fileName.toLowerCase())) {
      fileName = `${base}_${ref}_${counter++}.json`;
    }
    usedNames.add(fileName.toLowerCase());
    projectsFolder?.file(fileName, JSON.stringify(proj, null, 2));
  });

  if (includeCompanySettings) {
    zip.file('company-settings.json', JSON.stringify(company, null, 2));
  }

  const readmeLines = [
    'YamanCam — UAQ CCTV Technical Suite Backup Archive',
    `Exported At: ${exportedAt}`,
    `Projects Included: ${projects.length}`,
    `Total Cameras: ${totalCameras}`,
    `Total Floor Plans: ${totalFloors}`,
    '',
    'Contents:',
    '- manifest.json: Archive index and summary',
    '- projects/*.json: Individual project data files (cameras, NVR, HDD, UPS, CAD floor plans)',
    ...(includeCompanySettings ? ['- company-settings.json: Integrator branding, stamp, and signature'] : []),
    '',
    'To restore: Open YamanCam -> Settings -> Cloud Auto-Save -> Restore from ZIP.',
  ];
  zip.file('README.txt', readmeLines.join('\n'));

  const blob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });

  const filename = `YamanCam_Backup_${dateStamp}.zip`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  const sizeKb = Math.max(1, Math.round((blob.size / 1024) * 10) / 10);
  return { filename, sizeKb, exportedAt };
}

/**
 * Restores projects (and optional company settings) from a YamanCam .zip backup file.
 */
export async function importProjectsFromZip(file: File): Promise<{
  projects: ProjectData[];
  company: CompanySettings | null;
}> {
  const zip = await JSZip.loadAsync(file);
  const restoredProjects: ProjectData[] = [];
  let restoredCompany: CompanySettings | null = null;

  const entries = Object.values(zip.files);
  for (const entry of entries) {
    if (entry.dir) continue;
    if (entry.name === 'company-settings.json') {
      try {
        const text = await entry.async('string');
        const parsed = JSON.parse(text) as CompanySettings;
        if (parsed && typeof parsed.integratorShortName === 'string') {
          restoredCompany = parsed;
        }
      } catch {
        // ignore invalid company file
      }
      continue;
    }

    if (entry.name.startsWith('projects/') && entry.name.endsWith('.json')) {
      try {
        const text = await entry.async('string');
        const parsed = JSON.parse(text) as ProjectData;
        if (parsed && parsed.facilityName && Array.isArray(parsed.cameras)) {
          restoredProjects.push(parsed);
        }
      } catch {
        // skip malformed project json
      }
    }
  }

  return { projects: restoredProjects, company: restoredCompany };
}