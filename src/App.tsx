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
  Trash2,
  Upload,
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
  ProjectData,
  RecorderItem,
} from './types/project';
import {
  createBlankProject,
  DEFAULT_COMPANY_SETTINGS,
  inferCameraSpecsFromModel,
} from './data/defaultProject';
import {
  computeCameraStats,
  computeRecordingDays,
  formatHddSummaryLines,
} from './utils/calculations';
import {
  CloudSyncSettings,
  loadCloudSyncSettings,
  saveCloudSyncSettings,
} from './utils/cloudArchive';
import { SmartExtractorPanel } from './components/workspace/SmartExtractorPanel';
import { FacilityFormPanel } from './components/workspace/FacilityFormPanel';
import { HardwareInventoryPanel } from './components/workspace/HardwareInventoryPanel';
import { DrawingStudioPanel } from './components/workspace/DrawingStudioPanel';
import { CompanySettingsPanel } from './components/workspace/CompanySettingsPanel';
import { DocumentPreviewHub } from './components/workspace/DocumentPreviewHub';
import { supabase } from './lib/supabase';

type WorkspaceTab =
  | 'extract'
  | 'facility'
  | 'hardware'
  | 'drawing'
  | 'settings'
  | 'preview'
  | 'users';

export default function App() {
  const { isEn, dir, toggleLang, tr } = useLanguage();
  const { user, logout, hasPermission, isAdmin, isLoading: isAuthLoading } = useAuth();

  const [projects, setProjects] = useState<ProjectData[]>([]);
  const [isProjectsLoading, setIsProjectsLoading] = useState(true);
  const [activeProjectId, setActiveProjectId] = useState<string>('');
  
  const [company, setCompany] = useState<CompanySettings>(DEFAULT_COMPANY_SETTINGS);
  const [cloudSync, setCloudSync] = useState<CloudSyncSettings>(loadCloudSyncSettings);
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('preview');
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const importJsonRef = useRef<HTMLInputElement>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage((prev) => (prev === msg ? null : prev)), 3200);
  };

  const saveProjectToCloud = async (project: ProjectData) => {
    if (!user) return;
    // 1. حفظ المشروع
    const { error } = await supabase.from('projects').upsert({
      id: project.id,
      owner_id: user.id,
      facility_name: project.facilityName,
      data: project,
      updated_at: new Date().toISOString(),
    });

    if (error) {
      console.error('Error saving project:', error);
      showToast(tr('فشل حفظ المشروع في السحابة.', 'Failed to save project to cloud.'));
      return;
    }

    // 2. تسجيل النشاط (Activity Log)
    await supabase.from('activity_logs').insert({
      user_id: user.id,
      user_email: user.email,
      action_type: 'UPDATE_PROJECT',
      target_name: project.facilityName,
      details: tr('تحديث بيانات المشروع', 'Project data updated')
    });
  };

  // جلب إعدادات الشركة والمشاريع من Supabase
  useEffect(() => {
    if (!user) {
      setIsProjectsLoading(false);
      return;
    }

    const fetchCloudData = async () => {
      setIsProjectsLoading(true);
      
      // 1. جلب إعدادات الشركة
      try {
        const { data: compData } = await supabase
          .from('company_settings')
          .select('data')
          .eq('id', 'global')
          .maybeSingle();

        if (compData) {
          setCompany(compData.data as CompanySettings);
        } else if (isAdmin) {
          await supabase.from('company_settings').upsert({ id: 'global', data: DEFAULT_COMPANY_SETTINGS });
        }
      } catch (err) {
        console.error('Error fetching company settings:', err);
      }

      // 2. جلب المشاريع مع تطهير البيانات القديمة والتالفة
      try {
        const { data, error } = await supabase
          .from('projects')
          .select('*')
          .order('updated_at', { ascending: false });

        if (error) throw error;

        const loadedProjects = (data || []).map((row) => {
          const proj = row.data as ProjectData;
          
          if (proj.ups && !Array.isArray(proj.ups)) proj.ups = [proj.ups as any]; 
          else if (!proj.ups) proj.ups = [];
          
          if (!proj.monitors) proj.monitors = [];

          if (proj.floorPlans && Array.isArray(proj.floorPlans)) {
            proj.floorPlans = proj.floorPlans.map(sheet => ({
              ...sheet,
              elements: Array.isArray(sheet.elements) ? sheet.elements : [],
              cameras: Array.isArray(sheet.cameras) ? sheet.cameras : [],
            }));
          } else {
            proj.floorPlans = [{
              id: `sheet-${Date.now()}`,
              floorTitle: 'GROUND FLOOR',
              scale: 'NTS',
              drawingDate: new Date().toLocaleDateString('en-GB'),
              elements: [],
              cameras: []
            }];
          }

          return proj;
        });
        
        if (loadedProjects.length === 0) {
          const fresh = createBlankProject(tr('مشروع جديد', 'New Project'));
          loadedProjects.push(fresh);
          saveProjectToCloud(fresh).catch(console.error); 
        }

        setProjects(loadedProjects);
        setActiveProjectId(loadedProjects[0].id);
      } catch (err) {
        console.error('Error fetching projects:', err);
        showToast(tr('فشل الاتصال بقاعدة البيانات.', 'Failed to connect to database.'));
        const fallbackProject = createBlankProject(tr('مشروع مؤقت (غير متصل)', 'Temporary Project (Offline)'));
        setProjects([fallbackProject]);
        setActiveProjectId(fallbackProject.id);
      } finally {
        setIsProjectsLoading(false);
      }
    };

    fetchCloudData();
  }, [user?.id, isAdmin, tr]);

  const activeProject = useMemo(
    () => projects.find((p) => p.id === activeProjectId) || projects[0],
    [projects, activeProjectId]
  );

  const updateActiveProject = (updater: ProjectData | ((prev: ProjectData) => ProjectData)) => {
    if (!activeProject) return;
    const updated = typeof updater === 'function' ? updater(activeProject) : updater;
    const withTimestamp: ProjectData = {
      ...updated,
      updatedAt: new Date().toISOString(),
    };
    setProjects((prev) =>
      prev.map((p) => (p.id === withTimestamp.id ? withTimestamp : p))
    );
    saveProjectToCloud(withTimestamp).catch(console.error);
  };

  const handleChangeCloudSync = (next: CloudSyncSettings) => {
    setCloudSync(next);
    saveCloudSyncSettings(next);
  };

  const handleCompanySettingsChange = async (newSettings: CompanySettings) => {
    setCompany(newSettings);
    if (!isAdmin) {
      showToast(tr('عذراً، فقط مدير النظام يمكنه تعديل إعدادات الشركة.', 'Only admins can modify company settings.'));
      return;
    }
    try {
      const { error } = await supabase.from('company_settings').upsert({
        id: 'global',
        data: newSettings,
        updated_at: new Date().toISOString(),
      });
      if (error) throw error;
      showToast(tr('تم حفظ إعدادات الشركة في السحابة.', 'Company settings saved to cloud.'));
    } catch (err) {
      console.error(err);
      showToast(tr('فشل حفظ إعدادات الشركة.', 'Failed to save company settings.'));
    }
  };

  const handleNewProject = async () => {
    const fresh = createBlankProject(`${tr('مشروع أم القيوين', 'UAQ PROJECT')} ${projects.length + 1}`);
    setProjects((prev) => [fresh, ...prev]);
    setActiveProjectId(fresh.id);
    await saveProjectToCloud(fresh);
    setActiveTab('extract');
    setMobileSidebarOpen(false);
  };

  const handleDuplicateProject = async (proj: ProjectData, e: React.MouseEvent) => {
    e.stopPropagation();
    const copy: ProjectData = {
      ...JSON.parse(JSON.stringify(proj)),
      id: `proj-${Date.now()}`,
      facilityName: `${proj.facilityName} COPY`,
      updatedAt: new Date().toISOString(),
    };
    setProjects((prev) => [copy, ...prev]);
    setActiveProjectId(copy.id);
    await saveProjectToCloud(copy);
    showToast(tr(`تم نسخ المشروع: ${copy.facilityName}`, `Duplicated project: ${copy.facilityName}`));
  };

  const handleDeleteProject = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (projects.length <= 1) {
      showToast(tr('لا يمكن حذف المشروع الوحيد.', 'Cannot delete the only project.'));
      return;
    }
    
    const isConfirmed = window.confirm(tr(
      'هل أنت متأكد من حذف هذا المشروع؟ لا يمكن التراجع عن هذه الخطوة.',
      'Are you sure you want to delete this project? This cannot be undone.'
    ));

    if (!isConfirmed) return;

    const { error } = await supabase.from('projects').delete().eq('id', id);
    if (error) return showToast(tr('فشل حذف المشروع.', 'Failed to delete project.'));
    
    const next = projects.filter((p) => p.id !== id);
    setProjects(next);
    if (activeProjectId === id) setActiveProjectId(next[0].id);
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
            locUpper === 'OUTDOOR' || locUpper === 'INDOOR' ? (locUpper as CameraLocation) : inferred.location;

          const validForms: CameraFormType[] = [
            'WDR_DOME_4MP', 'WDR_DOME_4MP_VF', 'DOME_2MP', 'WDR_BULLET_4MP', 
            'WDR_BULLET_4MP_VF', 'BULLET_2MP', 'BULLET_4MP', 'BULLET_COLORVU_4MP', 'DOME_4MP'
          ];
          const formCandidate = (c.cameraForm || '').toUpperCase() as CameraFormType;
          const cameraForm = validForms.includes(formCandidate) ? formCandidate : inferred.cameraForm;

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
        next.recorders = payload.recorders.map((r, idx) => {
          const t = (r.type || 'NVR').toUpperCase();
          const type: RecorderItem['type'] = t === 'DVR' || t === 'VMS' ? (t as RecorderItem['type']) : 'NVR';
          return {
            id: `ai-rec-${now}-${idx}`, type,
            channels: (r.channels || '16 CH').trim().toUpperCase(),
            model: (r.model || '').trim().toUpperCase(),
            serialNumber: (r.serialNumber || '').trim().toUpperCase(),
            recordingDate: r.recordingDate || '',
          };
        });
      }

      if (payload.hdds && payload.hdds.length > 0) {
        const now = Date.now();
        const mappedHdds = payload.hdds
          .filter((h) => (h.quantity || 0) > 0 && (h.capacityTb || 0) > 0)
          .map((h, idx) => ({ id: `ai-hdd-${now}-${idx}`, quantity: Math.round(h.quantity || 1), capacityTb: Number(h.capacityTb || 8) }));
        if (mappedHdds.length > 0) next.hdds = mappedHdds;
      }

      if (payload.ups && payload.ups.length > 0) {
        const now = Date.now();
        next.ups = payload.ups.map((u: any, idx: number) => ({
          id: `ups-${now}-${idx}`,
          quantity: u.quantity || 1,
          model: (u.model || '').trim().toUpperCase(),
          serialNumber: (u.serialNumber || '').trim().toUpperCase(),
        }));
      }

      if (payload.monitors && payload.monitors.length > 0) {
        const now = Date.now();
        next.monitors = payload.monitors.map((m, idx) => ({
          id: `mon-${now}-${idx}`,
          quantity: m.quantity || 1,
          size: m.size || '24'
        }));
      }

      const days = computeRecordingDays(next.recordingDateFrom, next.recordingDateTo);
      if (days !== null) next.recordingDays90 = days >= 80 ? 'YES' : 'NO';

      return next;
    });

    showToast(tr('تم دمج البيانات المستخرجة بنجاح.', 'Extracted data merged successfully.'));
  };

  const handleExportProjectJson = () => {
    if (!activeProject) return;
    const blob = new Blob([JSON.stringify(activeProject, null, 2)], { type: 'application/json' });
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
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as ProjectData;
        if (parsed && parsed.facilityName && Array.isArray(parsed.cameras)) {
          if (!parsed.ups || !Array.isArray(parsed.ups)) parsed.ups = [];
          if (!parsed.monitors) parsed.monitors = [];
          if (parsed.floorPlans) {
            parsed.floorPlans = parsed.floorPlans.map(s => ({ ...s, elements: s.elements || [], cameras: s.cameras || [] }));
          }

          const imported: ProjectData = { ...parsed, id: `proj-${Date.now()}`, updatedAt: new Date().toISOString() };
          setProjects((prev) => [imported, ...prev]);
          setActiveProjectId(imported.id);
          await saveProjectToCloud(imported);
          showToast(tr(`تم الاستيراد: ${imported.facilityName}`, `Imported: ${imported.facilityName}`));
        }
      } catch {
        showToast(tr('تعذر قراءة ملف JSON.', 'Failed to read JSON.'));
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const stats = useMemo(() => activeProject ? computeCameraStats(activeProject.cameras) : { total: 0, indoor: 0, outdoor: 0 }, [activeProject?.cameras]);
  const hddSummary = useMemo(() => activeProject ? formatHddSummaryLines(activeProject.hdds) : { totalTb: 0, lines: [] }, [activeProject?.hdds]);

  const filteredProjects = useMemo(() => {
    const q = sidebarSearch.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter(
      (p) => p.facilityName.toLowerCase().includes(q) || p.area.toLowerCase().includes(q) || p.referenceNo.toLowerCase().includes(q)
    );
  }, [projects, sidebarSearch]);

  const allNavLinks: Array<{ id: WorkspaceTab; label: string; perm: string }> = [
    { id: 'extract',  label: tr('استيراد سكرين شوت', 'Screenshot Import'), perm: 'project.write' },
    { id: 'facility', label: tr('بيانات المشروع', 'Project Details'),       perm: 'project.write' },
    { id: 'hardware', label: tr('الكاميرات والأجهزة', 'Cameras & Hardware'), perm: 'project.write' },
    { id: 'drawing',  label: tr('المخططات', 'Floor Plans'),                  perm: 'drawing.edit' },
    { id: 'settings', label: tr('الإعدادات', 'Settings'),                    perm: '__admin__' },
    { id: 'users',    label: tr('المستخدمون', 'Users'),                      perm: '__admin__' },
  ];

  const navLinks = allNavLinks.filter((l) => (l.perm === '__admin__' ? isAdmin : hasPermission(l.perm)));
  const validTabIds = navLinks.map((l) => l.id);
  const safeTab: WorkspaceTab = validTabIds.includes(activeTab) ? activeTab : 'preview';

  if (isAuthLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-sm font-semibold text-slate-600 flex items-center gap-2">
          <div className="w-4 h-4 border-2 border-blue-700 border-t-transparent rounded-full animate-spin"></div>
          {tr('جارٍ التحقق من الهوية...', 'Checking auth...')}
        </div>
      </div>
    );
  }

  if (!user) return <LoginPage />;
  if (isProjectsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-sm font-semibold text-slate-600 flex items-center gap-2">
          <div className="w-4 h-4 border-2 border-blue-700 border-t-transparent rounded-full animate-spin"></div>
          {tr('جارٍ تحميل البيانات...', 'Loading data...')}
        </div>
      </div>
    );
  }
  if (!activeProject) return null;

  return (
    <div dir={dir} className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="no-print sticky top-0 z-30 bg-white border-b border-slate-200 px-4 lg:px-6 h-14 flex items-center justify-between gap-6">
        <div className="flex items-center gap-3 shrink-0">
          <button type="button" onClick={() => setMobileSidebarOpen((v) => !v)} className="lg:hidden p-1.5 text-slate-600 hover:text-slate-900 cursor-pointer">
            {mobileSidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <button type="button" onClick={() => setActiveTab('preview')} className="flex items-center shrink-0 cursor-pointer">
            <YamanCamLogo heightClass="h-10" />
          </button>
        </div>

        <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-600">
          {navLinks.map((link) => (
            <button key={link.id} type="button" onClick={() => setActiveTab(link.id)}
              className={`py-4 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${safeTab === link.id ? 'border-blue-700 text-slate-950' : 'border-transparent hover:text-slate-900 hover:border-slate-300'}`}>
              {link.label}
            </button>
          ))}
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden sm:flex flex-col items-end leading-tight px-2">
            <span className="text-xs font-bold text-slate-900 truncate max-w-[120px]">{user.name}</span>
            <span className="text-[10px] text-slate-500">{user.role}</span>
          </div>
          <button type="button" onClick={logout} className="px-2.5 py-2 text-xs font-bold text-red-700 bg-white border border-red-200 rounded-md hover:bg-red-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer">
            {tr('خروج', 'Logout')}
          </button>
          <button type="button" onClick={toggleLang} className="inline-flex items-center gap-1.5 px-2.5 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer">
            <Globe className="w-3.5 h-3.5 text-slate-500" />
            <span>{isEn ? 'عربي' : 'EN'}</span>
          </button>
          <button type="button" onClick={() => setActiveTab('preview')} className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${safeTab === 'preview' ? 'bg-blue-700 text-white' : 'bg-slate-900 text-white hover:bg-slate-800'}`}>
            <FileOutput className="w-4 h-4" />
            {tr('معاينة وتصدير', 'Preview & Export')}
          </button>
        </div>
      </header>

      <div className="no-print md:hidden bg-white border-b border-slate-200 px-3 py-2 flex items-center gap-2 overflow-x-auto">
        {navLinks.map((link) => (
          <button key={link.id} type="button" onClick={() => setActiveTab(link.id)}
            className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap shrink-0 cursor-pointer ${safeTab === link.id ? 'bg-slate-900 text-white' : 'text-slate-600 bg-slate-100'}`}>
            {link.label}
          </button>
        ))}
      </div>

      <div className="flex-1 flex min-h-0 relative">
        <aside className={`no-print ${mobileSidebarOpen ? `fixed inset-y-14 ${isEn ? 'left-0' : 'right-0'} z-30 shadow-xl` : 'hidden'} lg:static lg:block w-[264px] shrink-0 bg-white ${isEn ? 'border-r' : 'border-l'} border-slate-200 flex flex-col`}>
          <div className="p-4 border-b border-slate-200 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <FolderOpen className="w-4 h-4 text-slate-500" />
                <span>{tr(`مشاريع أم القيوين (${projects.length})`, `UAQ Projects (${projects.length})`)}</span>
              </div>
              <button type="button" onClick={handleNewProject} className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-bold text-white bg-blue-700 rounded hover:bg-blue-800 transition-colors cursor-pointer whitespace-nowrap">
                <Plus className="w-3.5 h-3.5" />
                {tr('جديد', 'New')}
              </button>
            </div>
            <div className="relative">
              <Search className={`w-3.5 h-3.5 text-slate-400 absolute ${isEn ? 'left-2.5' : 'right-2.5'} top-1/2 -translate-y-1/2`} />
              <input type="text" value={sidebarSearch} onChange={(e) => setSidebarSearch(e.target.value)} placeholder={tr('بحث باسم المنشأة...', 'Search facility...')} className={`w-full ${isEn ? 'pl-8 pr-2.5' : 'pr-8 pl-2.5'} py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-md focus:outline-none focus:bg-white focus:border-blue-600`} />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
            {filteredProjects.map((proj) => {
              const isSelected = proj.id === activeProject.id;
              return (
                <div key={proj.id} onClick={() => { setActiveProjectId(proj.id); setMobileSidebarOpen(false); }}
                  className={`px-4 py-3 cursor-pointer transition-colors group ${isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'}`}>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className={`text-xs font-bold truncate uppercase ${isSelected ? 'text-blue-900' : 'text-slate-900'}`} dir="ltr">{proj.facilityName || 'UNTITLED'}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5 truncate tabular-nums">{proj.area || 'UAQ'} · {proj.cameras.length} {tr('كاميرا', 'cams')} · {proj.reportDate}</div>
                    </div>
                    <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" onClick={(e) => e.stopPropagation()}>
                      <button type="button" onClick={(e) => handleDuplicateProject(proj, e)} title={tr('نسخ', 'Duplicate')} className="p-1 text-slate-400 hover:text-blue-700 cursor-pointer"><Copy className="w-3.5 h-3.5" /></button>
                      {projects.length > 1 && (
                        <button type="button" onClick={(e) => handleDeleteProject(proj.id, e)} title={tr('حذف', 'Delete')} className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"><Trash2 className="w-3.5 h-3.5" /></button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="p-3 border-t border-slate-200 bg-slate-50/70 flex items-center justify-between gap-2">
            <button type="button" onClick={handleExportProjectJson} className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 bg-white border border-slate-200 rounded hover:bg-slate-50 cursor-pointer whitespace-nowrap">
              <Download className="w-3.5 h-3.5" /> {tr('تصدير JSON', 'Export JSON')}
            </button>
            <input ref={importJsonRef} type="file" accept="application/json" className="hidden" onChange={handleImportProjectJson} />
            <button type="button" onClick={() => importJsonRef.current?.click()} className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 bg-white border border-slate-200 rounded hover:bg-slate-50 cursor-pointer whitespace-nowrap">
              <Upload className="w-3.5 h-3.5" /> {tr('استيراد', 'Import JSON')}
            </button>
          </div>
        </aside>

        <main className="flex-1 min-w-0 flex flex-col">
          <div className="no-print bg-white border-b border-slate-200 px-5 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 tabular-nums">
              <Building2 className="w-4 h-4 text-slate-400 shrink-0" />
              <span dir="ltr" className="text-sm font-extrabold text-slate-950 uppercase">{activeProject.facilityName}</span>
              <span>·</span><span dir="ltr" className="font-mono font-semibold text-slate-700">{activeProject.referenceNo}</span>
              <span>·</span><span>{activeProject.area || tr('أم القيوين', 'Umm Al Quwain')}</span>
              <span>·</span><span>{tr(`${stats.total} كاميرا (${stats.indoor} داخلي / ${stats.outdoor} خارجي)`, `${stats.total} Cams (${stats.indoor} IN / ${stats.outdoor} OUT)`)}</span>
              <span>·</span><span>{activeProject.recorders.length} NVR</span>
              <span>·</span><span className="font-mono font-semibold text-slate-800">{hddSummary.totalTb} TB</span>
            </div>
            {toastMessage && <div className="text-xs font-semibold text-emerald-700">{toastMessage}</div>}
          </div>

          <div className="flex-1 p-5 lg:p-8 max-w-[1320px] w-full mx-auto">
            {safeTab === 'extract' && <SmartExtractorPanel onApplyExtracted={handleApplyExtracted} />}
            {safeTab === 'facility' && <FacilityFormPanel project={activeProject} onChange={updateActiveProject} />}
            {safeTab === 'hardware' && <HardwareInventoryPanel project={activeProject} onChange={updateActiveProject} />}
            {safeTab === 'drawing' && <DrawingStudioPanel project={activeProject} onChange={updateActiveProject} />}
            {safeTab === 'settings' && isAdmin && (
              <CompanySettingsPanel
                company={company} onChange={handleCompanySettingsChange} projectsCount={projects.length}
                cloudSync={cloudSync} onChangeCloudSync={handleChangeCloudSync}
                onSyncNow={async () => {}} onExportZip={async () => {}} onRestoreZip={async () => {}}
              />
            )}
            {safeTab === 'users' && isAdmin && <UserManagementPanel />}
            {safeTab === 'preview' && <DocumentPreviewHub project={activeProject} company={company} />}
          </div>

          <footer className="no-print mt-auto border-t border-slate-200 bg-white px-5 lg:px-8 py-3">
            <div className="max-w-[1320px] mx-auto flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-slate-700">{tr(`جميع الحقوق محفوظة © ${new Date().getFullYear()} — ${DEVELOPER_INFO.nameAr}`, `All Rights Reserved © ${new Date().getFullYear()} — ${DEVELOPER_INFO.nameEn}`)}</span>
              </div>
              <button type="button" onClick={() => setAboutOpen(true)} className="inline-flex items-center gap-1.5 font-semibold text-slate-700 hover:text-blue-700 transition-colors cursor-pointer whitespace-nowrap shrink-0">
                <Info className="w-3.5 h-3.5" /> {tr('حول البرنامج', 'About')}
              </button>
            </div>
          </footer>
        </main>
      </div>
      <AboutAppModal open={aboutOpen} onClose={() => setAboutOpen(false)} />
    </div>
  );
}