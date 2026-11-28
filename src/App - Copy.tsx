import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  Copy,
  Download,
  FileOutput,
  FolderOpen,
  Globe,
  Info,
  Menu,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useLanguage } from './i18n/LanguageContext';
import { YamanCamLogo } from './components/YamanCamLogo';
import { AboutAppModal, DEVELOPER_INFO } from './components/workspace/AboutAppModal';
import { useAuth } from './context/AuthContext';
import { LoginPage } from './pages/LoginPage';
import { UserManagementPanel } from './components/workspace/UserManagementPanel';
import {
  CameraFormType,
  CameraItem,
  CameraLocation,
  CompanySettings,
  ExtractedPayload,
  HddItem,
  ProjectData,
  RecorderItem,
} from './types/project';
import {
  createBlankProject,
  DEFAULT_COMPANY_SETTINGS,
  inferCameraSpecsFromModel,
  STG_TEMPLATE_PROJECT,
} from './data/defaultProject';
import {
  computeCameraStats,
  computeRecordingDays,
  formatHddSummaryLines,
} from './utils/calculations';
import {
  CloudSyncSettings,
  exportAllProjectsAsZip,
  importProjectsFromZip,
  loadCloudSyncSettings,
  saveCloudSyncSettings,
  syncToMockCloudVault,
} from './utils/cloudArchive';
import { SmartExtractorPanel } from './components/workspace/SmartExtractorPanel';
import { FacilityFormPanel } from './components/workspace/FacilityFormPanel';
import { HardwareInventoryPanel } from './components/workspace/HardwareInventoryPanel';
import { DrawingStudioPanel } from './components/workspace/DrawingStudioPanel';
import { CompanySettingsPanel } from './components/workspace/CompanySettingsPanel';
import { DocumentPreviewHub } from './components/workspace/DocumentPreviewHub';

type WorkspaceTab =
  | 'extract'
  | 'facility'
  | 'hardware'
  | 'drawing'
  | 'settings'
  | 'preview'
  | 'users';

const PROJECTS_STORAGE_KEY = 'yamancam_projects_v1';
const COMPANY_STORAGE_KEY = 'yamancam_company_v1';

/** Gemini extractor only available when VITE_GEMINI_API_KEY is provided at build time */
const HAS_GEMINI_KEY = Boolean(
  typeof import.meta !== 'undefined' &&
    (import.meta as any).env?.VITE_GEMINI_API_KEY
);

function loadSavedProjects(): ProjectData[] {
  try {
    const raw = localStorage.getItem(PROJECTS_STORAGE_KEY);
    if (!raw) return [STG_TEMPLATE_PROJECT];
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.map((proj: ProjectData) => {
        if (proj.id !== STG_TEMPLATE_PROJECT.id) return proj;
        return {
          ...proj,
          floorPlans: proj.floorPlans.map((sheet) => {
            if (sheet.elements !== undefined || sheet.imageDataUrl) return sheet;
            const tpl = STG_TEMPLATE_PROJECT.floorPlans.find((s) => s.id === sheet.id);
            return tpl ? { ...sheet, elements: tpl.elements } : sheet;
          }),
        };
      });
    }
  } catch {
    // ignore corrupted local storage
  }
  return [STG_TEMPLATE_PROJECT];
}

function loadCompanySettings(): CompanySettings {
  try {
    const raw = localStorage.getItem(COMPANY_STORAGE_KEY);
    if (!raw) return DEFAULT_COMPANY_SETTINGS;
    const merged: CompanySettings = { ...DEFAULT_COMPANY_SETTINGS, ...JSON.parse(raw) };
    if (merged.consultantName === 'I CAM SECUTRITY & SAFETY CONSULTANCY LLC :') {
      merged.consultantName = 'I CAM SECURITY & SAFETY CONSULTANCY LLC :';
    }
    return merged;
  } catch {
    return DEFAULT_COMPANY_SETTINGS;
  }
}

export default function App() {
  const { isEn, dir, toggleLang, tr } = useLanguage();
  const { user, logout, hasPermission, isAdmin, isLoading } = useAuth();

  const [projects, setProjects] = useState<ProjectData[]>(loadSavedProjects);
  const [activeProjectId, setActiveProjectId] = useState<string>(
    () => loadSavedProjects()[0]?.id || STG_TEMPLATE_PROJECT.id
  );
  const [company, setCompany] = useState<CompanySettings>(loadCompanySettings);
  const [cloudSync, setCloudSync] = useState<CloudSyncSettings>(loadCloudSyncSettings);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('preview');
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const importJsonRef = useRef<HTMLInputElement>(null);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) || projects[0],
    [projects, activeProjectId]
  );

  // Auto-save projects
  useEffect(() => {
    try {
      localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(projects));
    } catch {
      // storage quota exceeded if many uncompressed floor plan images are attached
    }
  }, [projects]);

  // Auto-save company branding
  useEffect(() => {
    try {
      localStorage.setItem(COMPANY_STORAGE_KEY, JSON.stringify(company));
    } catch {
      // ignore quota error
    }
  }, [company]);

  const handleChangeCloudSync = (next: CloudSyncSettings) => {
    setCloudSync(next);
    saveCloudSyncSettings(next);
  };

  // Debounced Mock Cloud Auto-Save when enabled
  useEffect(() => {
    if (!cloudSync.enabled || !cloudSync.autoSyncOnChange) return;
    const timer = window.setTimeout(() => {
      setCloudSync((prev) => syncToMockCloudVault(projects, company, prev));
    }, 900);
    return () => window.clearTimeout(timer);
  }, [projects, company, cloudSync.enabled, cloudSync.autoSyncOnChange, cloudSync.includeCompanySettings]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const handleSyncMockCloudNow = async () => {
    await new Promise((resolve) => setTimeout(resolve, 260));
    setCloudSync((prev) => syncToMockCloudVault(projects, company, prev));
    showToast(
      tr(
        `تمت مزامنة ${projects.length} مشروع في الخزنة المحلية بنجاح.`,
        `Synced ${projects.length} project(s) to the local mock cloud vault.`
      )
    );
  };

  const handleExportCloudZip = async () => {
    try {
      const result = await exportAllProjectsAsZip(
        projects,
        company,
        cloudSync.includeCompanySettings
      );
      setCloudSync((prev) => {
        const synced = syncToMockCloudVault(projects, company, prev);
        const updated: CloudSyncSettings = {
          ...synced,
          lastZipExportAt: result.exportedAt,
          lastArchiveSizeKb: result.sizeKb,
        };
        saveCloudSyncSettings(updated);
        return updated;
      });
      showToast(
        tr(
          `تم مزامنة وتحميل الأرشيف المضغوط (${result.filename} — ${result.sizeKb} KB).`,
          `Synced and downloaded ZIP backup (${result.filename} — ${result.sizeKb} KB).`
        )
      );
    } catch {
      showToast(tr('تعذر إنشاء الملف المضغوط ZIP.', 'Failed to create compressed ZIP archive.'));
    }
  };

  const handleRestoreCloudZip = async (file: File) => {
    try {
      const { projects: restoredProjects, company: restoredCompany } =
        await importProjectsFromZip(file);
      if (restoredProjects.length === 0) {
        showToast(
          tr(
            'لم يتم العثور على مشاريع صالحة داخل ملف ZIP.',
            'No valid projects found inside the ZIP archive.'
          )
        );
        return;
      }

      setProjects((prev) => {
        const byId = new Map<string, ProjectData>();
        prev.forEach((p) => byId.set(p.id, p));
        restoredProjects.forEach((p) => byId.set(p.id, p));
        return Array.from(byId.values());
      });
      setActiveProjectId(restoredProjects[0].id);

      if (restoredCompany) {
        setCompany((prev) => ({ ...prev, ...restoredCompany }));
      }

      showToast(
        tr(
          `تمت استعادة ${restoredProjects.length} مشروع من الملف المضغوط بنجاح.`,
          `Restored ${restoredProjects.length} project(s) from ZIP backup.`
        )
      );
    } catch {
      showToast(
        tr(
          'تعذر قراءة ملف ZIP. تأكد من أنه نسخة احتياطية صالحة من YamanCam.',
          'Could not read ZIP file. Make sure it is a valid YamanCam backup.'
        )
      );
    }
  };

  const updateActiveProject = (updater: (prev: ProjectData) => ProjectData) => {
    setProjects((prev) =>
      prev.map((p) => (p.id === activeProject.id ? updater(p) : p))
    );
  };

  const handleNewProject = () => {
    const fresh = createBlankProject(`UAQ PROJECT ${projects.length + 1}`);
    setProjects((prev) => [fresh, ...prev]);
    setActiveProjectId(fresh.id);
    setActiveTab('extract');
    setMobileSidebarOpen(false);
    showToast(
      tr(
        'تم إنشاء مشروع جديد.',
        'New project created.'
      )
    );
  };

  const handleDuplicateProject = (proj: ProjectData) => {
    const copy: ProjectData = {
      ...JSON.parse(JSON.stringify(proj)),
      id: `proj-${Date.now()}`,
      facilityName: `${proj.facilityName} COPY`,
      updatedAt: new Date().toISOString(),
    };
    setProjects((prev) => [copy, ...prev]);
    setActiveProjectId(copy.id);
    showToast(tr(`تم نسخ المشروع: ${copy.facilityName}`, `Duplicated project: ${copy.facilityName}`));
  };

  const handleDeleteProject = (id: string) => {
    if (projects.length <= 1) return;
    const next = projects.filter((p) => p.id !== id);
    setProjects(next);
    if (activeProjectId === id) {
      setActiveProjectId(next[0].id);
    }
    showToast(tr('تم حذف المشروع.', 'Project deleted.'));
  };

  const handleApplyExtracted = (
    payload: ExtractedPayload,
    mode: 'replace_cameras' | 'append_cameras'
  ) => {
    updateActiveProject((prev) => {
      const next: ProjectData = { ...prev, updatedAt: new Date().toISOString() };

      if (payload.facilityName?.trim()) next.facilityName = payload.facilityName.trim().toUpperCase();
      if (payload.referenceNo?.trim()) next.referenceNo = payload.referenceNo.trim();
      if (payload.reportDate?.trim()) next.reportDate = payload.reportDate.trim();
      if (payload.inspectionType?.trim()) next.inspectionType = payload.inspectionType.trim().toUpperCase();
      if (payload.licenseOrPlotNo?.trim()) next.licenseOrPlotNo = payload.licenseOrPlotNo.trim();
      if (payload.area?.trim()) next.area = payload.area.trim().toUpperCase();
      if (payload.facilityType?.trim()) next.facilityType = payload.facilityType.trim().toUpperCase();
      if (payload.noOfFloors?.trim()) next.noOfFloors = payload.noOfFloors.trim().toUpperCase();
      if (payload.noOfEntrance?.trim()) next.noOfEntrance = payload.noOfEntrance.trim();
      if (payload.noOfEmExit?.trim()) next.noOfEmExit = payload.noOfEmExit.trim();
      if (payload.noOfLifts?.trim()) next.noOfLifts = payload.noOfLifts.trim();
      if (payload.basementParking?.trim()) next.basementParking = payload.basementParking.trim();
      if (payload.noOfDisplay?.trim()) next.noOfDisplay = payload.noOfDisplay.trim();
      if (payload.cableType?.trim()) next.cableType = payload.cableType.trim().toUpperCase();
      if (payload.fps?.trim()) next.fps = payload.fps.trim();
      if (payload.cameraHeight?.trim()) next.cameraHeight = payload.cameraHeight.trim();
      if (payload.rack?.trim()) next.rack = payload.rack.trim().toUpperCase();
      if (payload.recordingType?.trim()) next.recordingType = payload.recordingType.trim().toUpperCase();
      if (payload.brandSystem?.trim()) next.brandSystem = payload.brandSystem.trim().toUpperCase();
      if (payload.brandCamera?.trim()) next.brandCamera = payload.brandCamera.trim().toUpperCase();
      if (payload.recordingDateTo?.trim()) next.recordingDateTo = payload.recordingDateTo.trim();
      if (payload.recordingDateFrom?.trim()) next.recordingDateFrom = payload.recordingDateFrom.trim();
      if (payload.stickerNumber?.trim()) next.stickerNumber = payload.stickerNumber.trim();
      if (payload.loginId?.trim()) next.loginId = payload.loginId.trim();
      if (payload.loginPass?.trim()) next.loginPass = payload.loginPass.trim();
      if (payload.maintenanceComments?.trim()) next.maintenanceComments = payload.maintenanceComments.trim().toUpperCase();
      if (payload.lastMaintenanceDate?.trim()) next.lastMaintenanceDate = payload.lastMaintenanceDate.trim();
      if (payload.recorderResolution?.trim()) next.recorderResolution = payload.recorderResolution.trim();

      if (payload.cameras && payload.cameras.length > 0) {
        const now = Date.now();
        const mapped: CameraItem[] = payload.cameras.map((c, idx) => {
          const model = (c.model || '').trim().toUpperCase();
          const inferred = inferCameraSpecsFromModel(model);
          const locUpper = (c.location || '').toUpperCase();
          const location: CameraLocation =
            locUpper === 'OUTDOOR' || locUpper === 'INDOOR'
              ? (locUpper as CameraLocation)
              : inferred.location;

          const validForms: CameraFormType[] = [
            'WDR_DOME_4MP',
            'WDR_DOME_4MP_VF',
            'DOME_2MP',
            'WDR_BULLET_4MP',
            'WDR_BULLET_4MP_VF',
            'BULLET_2MP',
            'BULLET_4MP',
            'BULLET_COLORVU_4MP',
            'DOME_4MP',
          ];
          const formCandidate = (c.cameraForm || '').toUpperCase() as CameraFormType;
          const cameraForm = validForms.includes(formCandidate)
            ? formCandidate
            : inferred.cameraForm;

          return {
            id: `ai-cam-${now}-${idx}`,
            model,
            serialNumber: (c.serialNumber || '').trim().toUpperCase(),
            location,
            resolution: (c.resolution || inferred.resolution).trim().toUpperCase(),
            cameraForm,
            notes: c.notes,
          };
        });

        next.cameras = mode === 'replace_cameras' ? mapped : [...prev.cameras, ...mapped];
      }

      if (payload.recorders && payload.recorders.length > 0) {
        const now = Date.now();
        const mappedRecs: RecorderItem[] = payload.recorders.map((r, idx) => {
          const t = (r.type || 'NVR').toUpperCase();
          const type: RecorderItem['type'] =
            t === 'DVR' || t === 'VMS' ? (t as RecorderItem['type']) : 'NVR';
          return {
            id: `ai-rec-${now}-${idx}`,
            type,
            channels: (r.channels || '16 CH').trim().toUpperCase(),
            model: (r.model || '').trim().toUpperCase(),
            serialNumber: (r.serialNumber || '').trim().toUpperCase(),
          };
        });
        next.recorders = mappedRecs;
      }

      if (payload.hdds && payload.hdds.length > 0) {
        const now = Date.now();
        const mappedHdds: HddItem[] = payload.hdds
          .filter((h) => (h.quantity || 0) > 0 && (h.capacityTb || 0) > 0)
          .map((h, idx) => ({
            id: `ai-hdd-${now}-${idx}`,
            quantity: Math.round(h.quantity || 1),
            capacityTb: Number(h.capacityTb || 10),
          }));
        if (mappedHdds.length > 0) {
          next.hdds = mappedHdds;
        }
      }

      if (payload.ups && (payload.ups.model || payload.ups.serialNumber || payload.ups.quantity)) {
        next.ups = {
          quantity: payload.ups.quantity ?? prev.ups.quantity,
          model: payload.ups.model?.trim().toUpperCase() || prev.ups.model,
          serialNumber: payload.ups.serialNumber?.trim().toUpperCase() || prev.ups.serialNumber,
        };
      }

      const days = computeRecordingDays(next.recordingDateFrom, next.recordingDateTo);
      if (days !== null) {
        next.recordingDays90 = days >= 80 ? 'YES' : 'NO';
      }

      return next;
    });

    showToast(
      tr(
        'تم دمج البيانات المستخرجة في المشروع بنجاح.',
        'Extracted data merged into the project successfully.'
      )
    );
  };

  const handleExportProjectJson = () => {
    const blob = new Blob([JSON.stringify(activeProject, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeProject.facilityName.replace(/\s+/g, '_')}_yamancam.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportProjectJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as ProjectData;
        if (parsed && parsed.facilityName && Array.isArray(parsed.cameras)) {
          const imported: ProjectData = {
            ...parsed,
            id: `proj-${Date.now()}`,
            updatedAt: new Date().toISOString(),
          };
          setProjects((prev) => [imported, ...prev]);
          setActiveProjectId(imported.id);
          showToast(
            tr(
              `تم استيراد المشروع: ${imported.facilityName}`,
              `Imported project: ${imported.facilityName}`
            )
          );
        }
      } catch {
        showToast(tr('تعذر قراءة ملف JSON.', 'Failed to read JSON file.'));
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const stats = useMemo(() => computeCameraStats(activeProject?.cameras || []), [activeProject?.cameras]);
  const hddSummary = useMemo(() => formatHddSummaryLines(activeProject?.hdds || []), [activeProject?.hdds]);

  const filteredProjects = useMemo(() => {
    const q = sidebarSearch.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) =>
        p.facilityName.toLowerCase().includes(q) ||
        p.area.toLowerCase().includes(q) ||
        p.referenceNo.toLowerCase().includes(q)
    );
  }, [projects, sidebarSearch]);

  // Role-aware navigation (extract hidden without Gemini key)
  const allNavLinks: Array<{ id: WorkspaceTab; label: string; perm: string; requiresGemini?: boolean }> = [
    { id: 'extract',  label: tr('استيراد سكرين شوت', 'Screenshot Import'), perm: 'project.write', requiresGemini: true },
    { id: 'facility', label: tr('بيانات المشروع', 'Project Details'),       perm: 'project.write' },
    { id: 'hardware', label: tr('الكاميرات والأجهزة', 'Cameras & Hardware'), perm: 'project.write' },
    { id: 'drawing',  label: tr('المخططات', 'Floor Plans'),                  perm: 'drawing.edit' },
    { id: 'settings', label: tr('الإعدادات', 'Settings'),                    perm: '__admin__' },
    { id: 'users',    label: tr('المستخدمون', 'Users'),                      perm: '__admin__' },
  ];

  const navLinks = allNavLinks.filter((l) => {
    if (l.requiresGemini && !HAS_GEMINI_KEY) return false;
    if (l.perm === '__admin__') return isAdmin;
    return hasPermission(l.perm);
  });

  // Guard against stale activeTab when role changes
  const validTabIds = navLinks.map((l) => l.id);
  const safeTab: WorkspaceTab = validTabIds.includes(activeTab) ? activeTab : 'preview';

  // ----- Auth gate -----
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-sm font-semibold text-slate-600">
          {tr('جارٍ التحميل...', 'Loading...')}
        </div>
      </div>
    );
  }

  if (!user) return <LoginPage />;

  return (
    <div dir={dir} className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Strict 3-Zone Top Bar */}
      <header className="no-print sticky top-0 z-30 bg-white border-b border-slate-200 px-4 lg:px-6 h-14 flex items-center justify-between gap-6">
        {/* Zone 1: Brand Wordmark */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen((v) => !v)}
            className="lg:hidden p-1.5 text-slate-600 hover:text-slate-900 cursor-pointer"
            aria-label={tr('قائمة المشاريع', 'Projects Menu')}
          >
            {mobileSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('preview')}
            aria-label="YamanCam"
            className="flex items-center shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded"
          >
            <YamanCamLogo heightClass="h-10" />
          </button>
        </div>

        {/* Zone 2: Navigation Links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-600">
          {navLinks.map((link) => (
            <button
              key={link.id}
              type="button"
              onClick={() => setActiveTab(link.id)}
              className={`py-4 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                safeTab === link.id
                  ? 'border-blue-700 text-slate-950'
                  : 'border-transparent hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              {link.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: User + Language + CTA */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:flex flex-col items-end leading-tight px-2">
            <span className="text-xs font-bold text-slate-900 truncate max-w-[120px]">{user.name}</span>
            <span className="text-[10px] text-slate-500">{user.role}</span>
          </div>
          <button
            type="button"
            onClick={logout}
            className="px-2.5 py-2 text-xs font-bold text-red-700 bg-white border border-red-200 rounded-md hover:bg-red-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {tr('خروج', 'Logout')}
          </button>
          <button
            type="button"
            onClick={toggleLang}
            title={tr('تبديل اللغة إلى الإنجليزية', 'Switch language to Arabic')}
            className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5 text-slate-500" />
            <span>{isEn ? 'عربي' : 'EN'}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('preview')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              safeTab === 'preview'
                ? 'bg-blue-700 text-white'
                : 'bg-slate-900 text-white hover:bg-slate-800'
            }`}
          >
            <FileOutput className="w-4 h-4" />
            {tr('معاينة وتصدير', 'Preview & Export')}
          </button>
        </div>
      </header>

      {/* Mobile Nav Strip */}
      <div className="no-print md:hidden bg-white border-b border-slate-200 px-3 py-2 flex items-center gap-2 overflow-x-auto">
        {navLinks.map((link) => (
          <button
            key={link.id}
            type="button"
            onClick={() => setActiveTab(link.id)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 cursor-pointer ${
              safeTab === link.id ? 'bg-slate-900 text-white' : 'text-slate-600 bg-slate-100'
            }`}
          >
            {link.label}
          </button>
        ))}
      </div>

      {/* Main Workspace Layout: Sidebar + Fluid Main Content */}
      <div className="flex-1 flex min-h-0 relative">
        {/* Sidebar: Projects Archive */}
        <aside
          className={`no-print ${
            mobileSidebarOpen
              ? `fixed inset-y-14 ${isEn ? 'left-0' : 'right-0'} z-30 shadow-xl`
              : 'hidden'
          } lg:static lg:block w-[264px] shrink-0 bg-white ${
            isEn ? 'border-r' : 'border-l'
          } border-slate-200 flex flex-col`}
        >
          <div className="p-4 border-b border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <FolderOpen className="w-4 h-4 text-slate-500" />
                <span>
                  {tr(
                    `مشاريع أم القيوين (${projects.length})`,
                    `UAQ Projects (${projects.length})`
                  )}
                </span>
              </div>
              <button
                type="button"
                onClick={handleNewProject}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-white bg-blue-700 rounded hover:bg-blue-800 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                {tr('جديد', 'New')}
              </button>
            </div>

            <div className="relative">
              <Search
                className={`w-3.5 h-3.5 text-slate-400 absolute ${
                  isEn ? 'left-2.5' : 'right-2.5'
                } top-1/2 -translate-y-1/2`}
              />
              <input
                type="text"
                value={sidebarSearch}
                onChange={(e) => setSidebarSearch(e.target.value)}
                placeholder={tr('بحث باسم المنشأة أو المنطقة...', 'Search facility or area...')}
                className={`w-full ${
                  isEn ? 'pl-8 pr-2.5' : 'pr-8 pl-2.5'
                } py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:bg-white focus:border-blue-600`}
              />
            </div>
          </div>

          {/* Saved Projects List */}
          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {filteredProjects.map((proj) => {
              const isSelected = proj.id === activeProject.id;
              return (
                <div
                  key={proj.id}
                  onClick={() => {
                    setActiveProjectId(proj.id);
                    setMobileSidebarOpen(false);
                  }}
                  className={`px-4 py-3 cursor-pointer transition-colors group ${
                    isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div
                        className={`text-xs font-bold truncate uppercase ${
                          isSelected ? 'text-blue-900' : 'text-slate-900'
                        }`}
                        dir="ltr"
                      >
                        {proj.facilityName || 'UNTITLED'}
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5 truncate tabular-nums">
                        {proj.area || 'UAQ'} · {proj.cameras.length} {tr('كاميرا', 'cams')} ·{' '}
                        {proj.reportDate}
                      </div>
                    </div>
                    <div
                      className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => handleDuplicateProject(proj)}
                        title={tr('نسخ المشروع', 'Duplicate project')}
                        className="p-1 text-slate-400 hover:text-blue-700 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      {projects.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleDeleteProject(proj.id)}
                          title={tr('حذف المشروع', 'Delete project')}
                          className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Sidebar Footer: JSON Backup */}
          <div className="p-3 border-t border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleExportProjectJson}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 bg-white border border-slate-200 rounded hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              {tr('حفظ نسخة JSON', 'Export JSON')}
            </button>
            <input
              ref={importJsonRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={handleImportProjectJson}
            />
            <button
              type="button"
              onClick={() => importJsonRef.current?.click()}
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 bg-white border border-slate-200 rounded hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              {tr('استيراد JSON', 'Import JSON')}
            </button>
          </div>
        </aside>

        {/* Main Fluid Content Viewport */}
        <main className="flex-1 min-w-0 flex flex-col">
          {/* Active Project Context Bar */}
          <div className="no-print bg-white border-b border-slate-200 px-5 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 tabular-nums">
              <Building2 className="w-4 h-4 text-slate-400 shrink-0" />
              <span dir="ltr" className="text-sm font-extrabold text-slate-950 uppercase">
                {activeProject.facilityName}
              </span>
              <span aria-hidden="true">·</span>
              <span dir="ltr" className="font-mono font-semibold text-slate-700">
                {activeProject.referenceNo}
              </span>
              <span aria-hidden="true">·</span>
              <span>{activeProject.area || tr('أم القيوين', 'Umm Al Quwain')}</span>
              <span aria-hidden="true">·</span>
              <span>
                {tr(
                  `${stats.total} كاميرا (${stats.indoor} داخلي / ${stats.outdoor} خارجي)`,
                  `${stats.total} Cameras (${stats.indoor} Indoor / ${stats.outdoor} Outdoor)`
                )}
              </span>
              <span aria-hidden="true">·</span>
              <span>{activeProject.recorders.length} NVR</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono font-semibold text-slate-800">{hddSummary.totalTb} TB</span>
            </div>

            {toastMessage && (
              <div className="text-xs font-semibold text-emerald-700">{toastMessage}</div>
            )}
          </div>

          {/* Workspace Body */}
          <div className="flex-1 p-5 lg:p-8 max-w-[1320px] w-full mx-auto">
            {safeTab === 'extract' && (
              HAS_GEMINI_KEY ? (
                <SmartExtractorPanel onApplyExtracted={handleApplyExtracted} />
              ) : (
                <div className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-lg p-6 text-center space-y-3">
                  <Sparkles className="w-8 h-8 text-slate-400 mx-auto" />
                  <h2 className="text-base font-bold text-slate-900">
                    {tr('ميزة الاستخراج بالذكاء الاصطناعي غير مفعّلة', 'AI extraction is disabled')}
                  </h2>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {tr(
                      'لا يوجد مفتاح Gemini API. أضف VITE_GEMINI_API_KEY إلى ملف .env.local ثم أعد تشغيل الخادم. يمكنك في الوقت الحالي إدخال بيانات المشروع يدوياً من تبويب «بيانات المشروع» و«الكاميرات والأجهزة».',
                      'No Gemini API key found. Add VITE_GEMINI_API_KEY to .env.local and restart the server. Meanwhile, enter project data manually via the Project Details and Cameras & Hardware tabs.'
                    )}
                  </p>
                </div>
              )
            )}

            {safeTab === 'facility' && (
              <FacilityFormPanel project={activeProject} onChange={updateActiveProject} />
            )}

            {safeTab === 'hardware' && (
              <HardwareInventoryPanel project={activeProject} onChange={updateActiveProject} />
            )}

            {safeTab === 'drawing' && (
              <DrawingStudioPanel project={activeProject} onChange={updateActiveProject} />
            )}

            {safeTab === 'settings' && isAdmin && (
              <CompanySettingsPanel
                company={company}
                onChange={setCompany}
                projectsCount={projects.length}
                cloudSync={cloudSync}
                onChangeCloudSync={handleChangeCloudSync}
                onSyncNow={handleSyncMockCloudNow}
                onExportZip={handleExportCloudZip}
                onRestoreZip={handleRestoreCloudZip}
              />
            )}

            {safeTab === 'users' && isAdmin && <UserManagementPanel />}

            {safeTab === 'preview' && (
              <DocumentPreviewHub project={activeProject} company={company} />
            )}
          </div>

          {/* Quiet Bilingual Footer */}
          <footer className="no-print mt-auto border-t border-slate-200 bg-white px-5 lg:px-8 py-3">
            <div className="max-w-[1320px] mx-auto flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-slate-700">
                  {tr(
                    `جميع الحقوق محفوظة © ${new Date().getFullYear()} — ${DEVELOPER_INFO.nameAr}`,
                    `All Rights Reserved © ${new Date().getFullYear()} — ${DEVELOPER_INFO.nameEn}`
                  )}
                </span>
                <span aria-hidden="true">·</span>
                <a
                  href={`mailto:${DEVELOPER_INFO.email}`}
                  dir="ltr"
                  className="font-mono hover:text-blue-700 transition-colors"
                >
                  {DEVELOPER_INFO.email}
                </a>
                <span aria-hidden="true">·</span>
                <a
                  href={`tel:${DEVELOPER_INFO.phone}`}
                  dir="ltr"
                  className="font-mono tabular-nums hover:text-blue-700 transition-colors"
                >
                  {DEVELOPER_INFO.phone}
                </a>
              </div>

              <button
                type="button"
                onClick={() => setAboutOpen(true)}
                className="inline-flex items-center gap-1.5 font-semibold text-slate-700 hover:text-blue-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Info className="w-3.5 h-3.5" />
                {tr('حول البرنامج', 'About Program')}
              </button>
            </div>
          </footer>
        </main>
      </div>

      <AboutAppModal open={aboutOpen} onClose={() => setAboutOpen(false)} />
    </div>
  );
}