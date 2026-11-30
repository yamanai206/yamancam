import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ClipboardPaste,
  Copy,
  HardDrive,
  Plus,
  Search,
  Server,
  Trash2,
  Wand2,
  Zap,
} from 'lucide-react';
import { CameraItem, CameraLocation, HddItem, ProjectData, RecorderItem } from '../../types/project';
import { inferCameraSpecsFromModel } from '../../data/defaultProject';
import { computeCameraStats, formatHddSummaryLines, parseBulkCameraText } from '../../utils/calculations';
import { useLanguage } from '../../i18n/LanguageContext';

interface Props {
  project: ProjectData;
  onChange: (updater: (prev: ProjectData) => ProjectData) => void;
}

export const HardwareInventoryPanel: React.FC<Props> = ({ project, onChange }) => {
  const { tr, isEn } = useLanguage();
  const [searchQuery, setSearchQuery] = useState('');
  const [locationFilter, setLocationFilter] = useState<'ALL' | CameraLocation>('ALL');
  const [showBulkPaste, setShowBulkPaste] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [bulkMode, setBulkMode] = useState<'append' | 'replace'>('append');

  const stats = useMemo(() => computeCameraStats(project.cameras), [project.cameras]);
  const hddSummary = useMemo(() => formatHddSummaryLines(project.hdds), [project.hdds]);

  const filteredCameras = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return project.cameras
      .map((cam, originalIdx) => ({ cam, originalIdx }))
      .filter(({ cam }) => {
        if (locationFilter !== 'ALL' && cam.location !== locationFilter) return false;
        if (!q) return true;
        return (
          cam.model.toLowerCase().includes(q) ||
          cam.serialNumber.toLowerCase().includes(q) ||
          cam.resolution.toLowerCase().includes(q)
        );
      });
  }, [project.cameras, searchQuery, locationFilter]);

  const updateCamera = (id: string, patch: Partial<CameraItem>) => {
    onChange((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      cameras: prev.cameras.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  };

  const addCamera = (template?: CameraItem) => {
    const newCam: CameraItem = template
      ? { ...template, id: `cam-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, serialNumber: '' }
      : {
          id: `cam-${Date.now()}`,
          model: 'QC-IPC-HDW1431T1',
          serialNumber: '',
          location: 'INDOOR',
          resolution: '4MP',
          cameraForm: 'DOME_4MP',
        };
    onChange((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      cameras: [...prev.cameras, newCam],
    }));
  };

  const removeCamera = (id: string) => {
    onChange((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      cameras: prev.cameras.filter((c) => c.id !== id),
    }));
  };

  const autoClassifyAll = () => {
    onChange((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      cameras: prev.cameras.map((c) => {
        const inferred = inferCameraSpecsFromModel(c.model);
        return {
          ...c,
          resolution: inferred.resolution,
          cameraForm: inferred.cameraForm,
        };
      }),
    }));
  };

  const handleBulkImport = () => {
    const parsed = parseBulkCameraText(bulkText);
    if (parsed.length === 0) return;
    onChange((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      cameras: bulkMode === 'replace' ? parsed : [...prev.cameras, ...parsed],
    }));
    setBulkText('');
    setShowBulkPaste(false);
  };

  // Recorder handlers
  const updateRecorder = (id: string, patch: Partial<RecorderItem>) => {
    onChange((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      recorders: prev.recorders.map((r) => (r.id === id ? { ...r, ...patch } : r)),
    }));
  };

  const addRecorder = () => {
    onChange((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      recorders: [
        ...prev.recorders,
        {
          id: `rec-${Date.now()}`,
          type: 'NVR',
          channels: '16 CH',
          model: 'QCI-NVR4216-16P-4KS3',
          serialNumber: '',
        },
      ],
    }));
  };

  const removeRecorder = (id: string) => {
    onChange((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      recorders: prev.recorders.filter((r) => r.id !== id),
    }));
  };

  // HDD handlers
  const updateHdd = (id: string, patch: Partial<HddItem>) => {
    onChange((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      hdds: prev.hdds.map((h) => (h.id === id ? { ...h, ...patch } : h)),
    }));
  };

  const addHdd = () => {
    onChange((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      hdds: [...prev.hdds, { id: `hdd-${Date.now()}`, quantity: 1, capacityTb: 10 }],
    }));
  };

  const removeHdd = (id: string) => {
    onChange((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      hdds: prev.hdds.filter((h) => h.id !== id),
    }));
  };

  return (
    <div className="space-y-8">
      {/* Cameras Inventory Section */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-200 pb-3 mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              {tr('1. جدول الكاميرات والأرقام التسلسلية (Camera List)', '1. Camera List & Serial Numbers')}
            </h2>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 mt-1 tabular-nums">
              <span>
                {tr('الإجمالي:', 'Total:')} <strong className="text-slate-900">{stats.total}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {tr('داخلي Indoor:', 'Indoor:')} <strong className="text-slate-900">{stats.indoor}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {tr('خارجي Outdoor:', 'Outdoor:')} <strong className="text-slate-900">{stats.outdoor}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span dir="ltr" className="font-mono text-blue-700 font-semibold">{stats.resolutionBreakdownLine}</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowBulkPaste((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
            >
              <ClipboardPaste className="w-3.5 h-3.5" />
              {tr('لصق جماعي من Excel / ConfigTool', 'Bulk Paste (Excel / ConfigTool)')}
            </button>
            <button
              type="button"
              onClick={autoClassifyAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap"
              title={tr('استنتاج الدقة تلقائياً من رمز الموديل', 'Auto-detect resolution from model code')}
            >
              <Wand2 className="w-3.5 h-3.5" />
              {tr('تصنيف تلقائي من الموديل', 'Auto-Classify by Model')}
            </button>
            <button
              type="button"
              onClick={() => addCamera()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              {tr('إضافة كاميرا', 'Add Camera')}
            </button>
          </div>
        </div>

        {/* Duplicate Serial Warning */}
        {stats.duplicateSerials.size > 0 && (
          <div className="mb-4 p-3 rounded-md border border-amber-300 bg-amber-50 text-amber-900 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-600" />
            <span>
              {tr('تنبيه: يوجد ', 'Warning: ')}
              <strong>{stats.duplicateSerials.size}</strong>
              {tr(
                ' رقم تسلسلي مكرر في القائمة (تم تمييزها باللون الأحمر لتجنب رفض التقرير).',
                ' duplicate serial number(s) detected (highlighted in red to prevent report rejection).'
              )}
            </span>
          </div>
        )}

        {/* Bulk Paste Drawer */}
        {showBulkPaste && (
          <div className="mb-4 p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs font-bold text-slate-800">
                {tr(
                  'الصق جدول الكاميرات مباشرة (كل سطر: الموديل + الرقم التسلسلي، أو مع الترقيم)',
                  'Paste camera table directly (each line: Model + Serial Number, with or without row index)'
                )}
              </div>
              <div className="flex items-center gap-1 bg-slate-200/70 p-0.5 rounded text-xs">
                <button
                  type="button"
                  onClick={() => setBulkMode('append')}
                  className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                    bulkMode === 'append' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {tr('إضافة للقائمة', 'Append to List')}
                </button>
                <button
                  type="button"
                  onClick={() => setBulkMode('replace')}
                  className={`px-2.5 py-1 rounded font-semibold cursor-pointer ${
                    bulkMode === 'replace' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600'
                  }`}
                >
                  {tr('استبدال القائمة بالكامل', 'Replace Entire List')}
                </button>
              </div>
            </div>
            <textarea
              rows={5}
              dir="ltr"
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder={`1\tQC-IPC-HDW1230T1\tBC0716FPAG82DBA\n2\tQC-IPC-HDW1431T1\tBC07172PAG4F3C0\n3\tQC-IPC-HFW2449SP-S-IL\tBC0681APAG6E56D`}
              className="w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-mono focus:outline-none focus:border-blue-600"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowBulkPaste(false)}
                className="px-3 py-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                {tr('إلغاء', 'Cancel')}
              </button>
              <button
                type="button"
                onClick={handleBulkImport}
                disabled={!bulkText.trim()}
                className="px-4 py-1.5 text-xs font-semibold text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
              >
                {tr('استيراد الكاميرات', 'Import Cameras')}
              </button>
            </div>
          </div>
        )}

        {/* Filter & Search Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div className="relative flex-1 min-w-[220px] max-w-md">
            <Search
              className={`w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 ${
                isEn ? 'left-3' : 'right-3'
              }`}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={tr('بحث بالموديل أو الرقم التسلسلي...', 'Search by model or serial number...')}
              className={`w-full py-1.5 text-xs bg-white border border-slate-200 rounded-md focus:outline-none focus:border-blue-600 ${
                isEn ? 'pl-9 pr-3' : 'pr-9 pl-3'
              }`}
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-md text-xs">
            {([
              ['ALL', tr(`الكل (${stats.total})`, `All (${stats.total})`)],
              ['INDOOR', tr(`داخلي (${stats.indoor})`, `Indoor (${stats.indoor})`)],
              ['OUTDOOR', tr(`خارجي (${stats.outdoor})`, `Outdoor (${stats.outdoor})`)],
            ] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setLocationFilter(key)}
                className={`px-3 py-1 rounded font-semibold transition-colors cursor-pointer whitespace-nowrap tabular-nums ${
                  locationFilter === key
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        {/* Cameras Data Grid */}
        <div className="border border-slate-200 rounded-lg bg-white overflow-hidden">
          {filteredCameras.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-500">
              {project.cameras.length === 0
                ? tr(
                    'لا توجد كاميرات بعد. يمكنك استخراجها من سكرين شوت أو إضافتها يدوياً.',
                    'No cameras yet. Extract them from a screenshot or add them manually.'
                  )
                : tr('لا توجد نتائج مطابقة للبحث.', 'No cameras match your search.')}
            </div>
          ) : (
            <div className="max-h-[460px] overflow-y-auto">
              <table className="w-full text-xs border-collapse tabular-nums" dir="ltr">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 sticky top-0 z-10">
                  <tr>
                    <th className="py-2.5 px-2 text-center w-11">#</th>
                    <th className="py-2.5 px-2 text-left">Camera Model</th>
                    <th className="py-2.5 px-2 text-left">Serial Number (S/N)</th>
                    <th className="py-2.5 px-2 text-center w-28">Location</th>
                    <th className="py-2.5 px-2 text-center w-24">Resolution</th>
                    <th className="py-2.5 px-2 text-center w-20">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCameras.map(({ cam, originalIdx }) => {
                    const isDup =
                      cam.serialNumber.trim() !== '' &&
                      stats.duplicateSerials.has(cam.serialNumber.trim().toUpperCase());
                    return (
                      <tr key={cam.id} className={`hover:bg-slate-50/80 ${isDup ? 'bg-red-50/60' : ''}`}>
                        <td className="py-1.5 px-2 text-center font-bold text-slate-500">
                          {originalIdx + 1}
                        </td>
                        <td className="py-1.5 px-2">
                          <input
                            type="text"
                            value={cam.model}
                            onChange={(e) => {
                              const val = e.target.value;
                              updateCamera(cam.id, { model: val });
                            }}
                            placeholder="QC-IPC-HDW1431T1"
                            className="w-full px-2 py-1 rounded border border-transparent hover:border-slate-200 focus:border-blue-600 focus:bg-white bg-transparent font-mono font-medium text-slate-900 focus:outline-none"
                          />
                        </td>
                        <td className="py-1.5 px-2">
                          <input
                            type="text"
                            value={cam.serialNumber}
                            onChange={(e) =>
                              updateCamera(cam.id, { serialNumber: e.target.value.toUpperCase() })
                            }
                            placeholder="BC07172PAG4F3C0"
                            className={`w-full px-2 py-1 rounded border focus:outline-none font-mono ${
                              isDup
                                ? 'border-red-400 bg-red-50 text-red-700 font-semibold'
                                : 'border-transparent hover:border-slate-200 focus:border-blue-600 focus:bg-white bg-transparent text-blue-700 font-medium'
                            }`}
                          />
                        </td>
                        <td className="py-1.5 px-2 text-center">
                          <select
                            value={cam.location}
                            onChange={(e) =>
                              updateCamera(cam.id, { location: e.target.value as CameraLocation })
                            }
                            className="px-2 py-1 rounded border border-slate-200 bg-white text-slate-800 text-[11px] font-semibold focus:outline-none focus:border-blue-600"
                          >
                            <option value="INDOOR">INDOOR</option>
                            <option value="OUTDOOR">OUTDOOR</option>
                          </select>
                        </td>
                        <td className="py-1.5 px-2 text-center">
                          <select
                            value={cam.resolution}
                            onChange={(e) => updateCamera(cam.id, { resolution: e.target.value })}
                            className="px-2 py-1 rounded border border-slate-200 bg-white text-slate-800 text-[11px] font-semibold focus:outline-none focus:border-blue-600"
                          >
                            <option value="2MP">2MP</option>
                            <option value="4MP">4MP</option>
                            <option value="5MP">5MP</option>
                            <option value="6MP">6MP</option>
                            <option value="8MP">8MP</option>
                          </select>
                        </td>
                        <td className="py-1.5 px-2">
                          <div className="flex items-center justify-center gap-1">
                            <button
                              type="button"
                              onClick={() => addCamera(cam)}
                              title={tr('تكرار نفس الموديل', 'Duplicate camera model')}
                              className="p-1 text-slate-400 hover:text-blue-700 cursor-pointer"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeCamera(cam.id)}
                              title={tr('حذف الكاميرا', 'Delete camera')}
                              className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      {/* Recorders Section */}
      <section>
        <div className="flex items-center justify-between border-b border-slate-200 pb-2.5 mb-4">
          <div className="flex items-center gap-2">
            <Server className="w-4 h-4 text-slate-500" />
            <h2 className="text-base font-bold text-slate-900">
              {tr('2. أجهزة التسجيل (NVR / DVR / VMS)', '2. Recorders (NVR / DVR / VMS)')}
            </h2>
          </div>
          <button
            type="button"
            onClick={addRecorder}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            {tr('إضافة جهاز تسجيل', 'Add Recorder')}
          </button>
        </div>

        <div className="space-y-3">
          {project.recorders.map((rec, idx) => (
            <div
              key={rec.id}
              dir="ltr"
              className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center p-3 bg-white border border-slate-200 rounded-lg"
            >
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">Type #{idx + 1}</label>
                <select
                  value={rec.type}
                  onChange={(e) =>
                    updateRecorder(rec.id, { type: e.target.value as RecorderItem['type'] })
                  }
                  className="w-full rounded border border-slate-200 px-2.5 py-1.5 text-xs font-semibold"
                >
                  <option value="NVR">NVR</option>
                  <option value="DVR">DVR</option>
                  <option value="VMS">VMS</option>
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">Channels</label>
                <input
                  type="text"
                  value={rec.channels}
                  onChange={(e) => updateRecorder(rec.id, { channels: e.target.value.toUpperCase() })}
                  placeholder="16 CH"
                  className="w-full rounded border border-slate-200 px-2.5 py-1.5 text-xs font-mono"
                />
              </div>
              <div className="sm:col-span-4">
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">Model No.</label>
                <input
                  type="text"
                  value={rec.model}
                  onChange={(e) => updateRecorder(rec.id, { model: e.target.value.toUpperCase() })}
                  placeholder="QCI-NVR4216-16P-4KS3"
                  className="w-full rounded border border-slate-200 px-2.5 py-1.5 text-xs font-mono font-medium"
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">Serial Number</label>
                <input
                  type="text"
                  value={rec.serialNumber}
                  onChange={(e) => updateRecorder(rec.id, { serialNumber: e.target.value.toUpperCase() })}
                  placeholder="AH100C2PAZ2EC4C"
                  className="w-full rounded border border-slate-200 px-2.5 py-1.5 text-xs font-mono text-blue-700 font-medium"
                />
              </div>
              <div className="sm:col-span-1 flex justify-end pt-4">
                <button
                  type="button"
                  onClick={() => removeRecorder(rec.id)}
                  className="p-1.5 text-slate-400 hover:text-red-600 cursor-pointer"
                  title={tr('حذف', 'Delete')}
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* HDD & UPS Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* HDD Storage */}
        <div>
          <div className="flex items-center justify-between border-b border-slate-200 pb-2.5 mb-4">
            <div className="flex items-center gap-2">
              <HardDrive className="w-4 h-4 text-slate-500" />
              <h2 className="text-base font-bold text-slate-900">
                {tr('3. السعة التخزينية (HDD)', '3. Storage Capacity (HDD)')} —{' '}
                <span className="font-mono text-blue-700 tabular-nums">{hddSummary.totalTb} TB</span>
              </h2>
            </div>
            <button
              type="button"
              onClick={addHdd}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {tr('إضافة', 'Add')}
            </button>
          </div>

          <div className="space-y-2.5">
            {project.hdds.map((hdd) => (
              <div
                key={hdd.id}
                dir="ltr"
                className="flex items-center gap-3 p-3 bg-white border border-slate-200 rounded-lg tabular-nums"
              >
                <div className="w-24">
                  <label className="block text-[11px] text-slate-500 mb-0.5">Qty (NO.)</label>
                  <input
                    type="number"
                    min={1}
                    value={hdd.quantity}
                    onChange={(e) => updateHdd(hdd.id, { quantity: Math.max(1, Number(e.target.value) || 1) })}
                    className="w-full rounded border border-slate-200 px-2.5 py-1.5 text-xs font-mono font-semibold"
                  />
                </div>
                <span className="pt-4 text-slate-400 font-bold">×</span>
                <div className="w-28">
                  <label className="block text-[11px] text-slate-500 mb-0.5">Capacity (TB)</label>
                  <input
                    type="number"
                    min={1}
                    value={hdd.capacityTb}
                    onChange={(e) => updateHdd(hdd.id, { capacityTb: Math.max(1, Number(e.target.value) || 1) })}
                    className="w-full rounded border border-slate-200 px-2.5 py-1.5 text-xs font-mono font-semibold"
                  />
                </div>
                <div className="flex-1 pt-4 font-mono text-xs font-bold text-slate-800">
                  = {hdd.quantity * hdd.capacityTb} TB
                </div>
                <button
                  type="button"
                  onClick={() => removeHdd(hdd.id)}
                  className="pt-4 text-slate-400 hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* UPS */}
        <div>
          <div className="flex items-center gap-2 border-b border-slate-200 pb-2.5 mb-4">
            <Zap className="w-4 h-4 text-slate-500" />
            <h2 className="text-base font-bold text-slate-900">
              {tr('4. البطارية الاحتياطية (UPS)', '4. Backup Power (UPS)')}
            </h2>
          </div>

          <div dir="ltr" className="p-4 bg-white border border-slate-200 rounded-lg space-y-3">
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">Quantity (NO.)</label>
                <input
                  type="number"
                  min={0}
                  value={project.ups.quantity}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      updatedAt: new Date().toISOString(),
                      ups: { ...prev.ups, quantity: Math.max(0, Number(e.target.value) || 0) },
                    }))
                  }
                  className="w-full rounded border border-slate-200 px-2.5 py-1.5 text-xs font-mono font-semibold"
                />
              </div>
              <div className="col-span-2">
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">UPS Model</label>
                <input
                  type="text"
                  value={project.ups.model}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      updatedAt: new Date().toISOString(),
                      ups: { ...prev.ups, model: e.target.value.toUpperCase() },
                    }))
                  }
                  placeholder="QC-PFM350-900"
                  className="w-full rounded border border-slate-200 px-2.5 py-1.5 text-xs font-mono font-semibold"
                />
              </div>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-500 mb-1">UPS Serial Number (S/N)</label>
              <input
                type="text"
                value={project.ups.serialNumber}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    updatedAt: new Date().toISOString(),
                    ups: { ...prev.ups, serialNumber: e.target.value.toUpperCase() },
                  }))
                }
                placeholder="911513730072505100330"
                className="w-full rounded border border-slate-200 px-2.5 py-1.5 text-xs font-mono text-blue-700 font-semibold"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
