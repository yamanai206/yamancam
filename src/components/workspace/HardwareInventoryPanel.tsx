import React from 'react';
import { Plus, Trash2, ShieldCheck, HardDrive, Monitor as MonitorIcon, Video, Server } from 'lucide-react';
import { ProjectData, CameraItem, RecorderItem, HddItem, UpsItem, MonitorItem } from '../../types/project';
import { roundHddCapacity } from '../../utils/calculations';
import { useLanguage } from '../../i18n/LanguageContext';

interface Props {
  project: ProjectData;
  onChange: (updater: (prev: ProjectData) => ProjectData) => void;
}

const inputCls = "w-full rounded-md border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:border-blue-600 bg-white";
const labelCls = "block text-xs font-semibold text-slate-600 mb-1";

const CAMERA_FORMS = [
  { value: 'WDR_DOME_4MP', label: 'WDR Dome 4MP' },
  { value: 'WDR_DOME_4MP_VF', label: 'WDR Dome 4MP VF' },
  { value: 'DOME_2MP', label: 'Dome 2MP' },
  { value: 'DOME_4MP', label: 'Dome 4MP' },
  { value: 'WDR_BULLET_4MP', label: 'WDR Bullet 4MP' },
  { value: 'WDR_BULLET_4MP_VF', label: 'WDR Bullet 4MP VF' },
  { value: 'BULLET_2MP', label: 'Bullet 2MP' },
  { value: 'BULLET_4MP', label: 'Bullet 4MP' },
  { value: 'BULLET_COLORVU_4MP', label: 'ColorVu Bullet 4MP' },
];

export const HardwareInventoryPanel: React.FC<Props> = ({ project, onChange }) => {
  const { tr } = useLanguage();
  
  const update = (key: keyof ProjectData, value: any) => {
    onChange(prev => ({ ...prev, [key]: value }));
  };

  const addCamera = () => {
    const newCam: CameraItem = { id: `cam-${Date.now()}`, model: '', serialNumber: '', location: 'INDOOR', resolution: '4MP', cameraForm: 'WDR_DOME_4MP' };
    update('cameras', [...project.cameras, newCam]);
  };
  const updateCamera = (index: number, key: keyof CameraItem, val: string) => {
    const next = [...project.cameras];
    next[index] = { ...next[index], [key]: val };
    update('cameras', next);
  };
  const removeCamera = (index: number) => update('cameras', project.cameras.filter((_, i) => i !== index));

  const addRecorder = () => {
    const newRec: RecorderItem = { id: `rec-${Date.now()}`, type: 'NVR', channels: '16 CH', model: '', serialNumber: '', recordingDate: '' };
    update('recorders', [...project.recorders, newRec]);
  };
  const updateRecorder = (index: number, key: keyof RecorderItem, val: string) => {
    const next = [...project.recorders];
    next[index] = { ...next[index], [key]: val };
    update('recorders', next);
  };
  const removeRecorder = (index: number) => update('recorders', project.recorders.filter((_, i) => i !== index));

  const addHdd = () => {
    const newHdd: HddItem = { id: `hdd-${Date.now()}`, quantity: 1, capacityTb: 8 };
    update('hdds', [...project.hdds, newHdd]);
  };
  const updateHdd = (index: number, key: keyof HddItem, val: number) => {
    const next = [...project.hdds];
    next[index] = { ...next[index], [key]: key === 'capacityTb' ? roundHddCapacity(val) : val };
    update('hdds', next);
  };
  const removeHdd = (index: number) => update('hdds', project.hdds.filter((_, i) => i !== index));

  const addUps = () => {
    const newUps: UpsItem = { id: `ups-${Date.now()}`, quantity: 1, model: '', serialNumber: '' };
    update('ups', [...(project.ups || []), newUps]);
  };
  const updateUps = (index: number, key: keyof UpsItem, val: any) => {
    const next = [...(project.ups || [])];
    next[index] = { ...next[index], [key]: val };
    update('ups', next);
  };
  const removeUps = (index: number) => update('ups', (project.ups || []).filter((_, i) => i !== index));

  const addMonitor = () => {
    const newMon: MonitorItem = { id: `mon-${Date.now()}`, quantity: 1, size: '24' };
    update('monitors', [...(project.monitors || []), newMon]);
  };
  const updateMonitor = (index: number, key: keyof MonitorItem, val: any) => {
    const next = [...(project.monitors || [])];
    next[index] = { ...next[index], [key]: val };
    update('monitors', next);
  };
  const removeMonitor = (index: number) => update('monitors', (project.monitors || []).filter((_, i) => i !== index));

  return (
    <div className="space-y-8 max-w-5xl mx-auto pb-12">
      
      {/* 1. الكاميرات */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        <div className="bg-slate-50 p-4 border-b border-slate-200 flex justify-between items-center">
          <h2 className="font-bold text-slate-800 flex items-center gap-2"><Video className="w-4 h-4" /> 1. {tr('الكاميرات', 'Cameras')} ({project.cameras.length})</h2>
          <button onClick={addCamera} className="text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-md flex items-center gap-1 transition-colors"><Plus className="w-3.5 h-3.5" /> {tr('إضافة كاميرا', 'Add Camera')}</button>
        </div>
        <div className="p-4 space-y-3 max-h-[400px] overflow-y-auto">
          {project.cameras.map((cam, i) => (
            <div key={cam.id} className="flex gap-2 items-center bg-slate-50/50 p-2 rounded-lg border border-slate-200">
              <span className="text-xs font-bold text-slate-400 w-8 text-center">{i + 1}</span>
              <div className="flex-1"><input type="text" placeholder="Model" value={cam.model} onChange={e => updateCamera(i, 'model', e.target.value.toUpperCase())} className={inputCls} dir="ltr" /></div>
              <div className="flex-1"><input type="text" placeholder="Serial Number" value={cam.serialNumber} onChange={e => updateCamera(i, 'serialNumber', e.target.value.toUpperCase())} className={inputCls} dir="ltr" /></div>
              <div className="w-28">
                <select value={cam.location} onChange={e => updateCamera(i, 'location', e.target.value)} className={inputCls}>
                  <option value="INDOOR">{tr('داخلي', 'Indoor')}</option>
                  <option value="OUTDOOR">{tr('خارجي', 'Outdoor')}</option>
                </select>
              </div>
              <div className="w-36">
                <select value={cam.cameraForm} onChange={e => updateCamera(i, 'cameraForm', e.target.value)} className={inputCls}>
                  {CAMERA_FORMS.map(opt => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                </select>
              </div>
              <button onClick={() => removeCamera(i)} className="p-2 text-red-500 hover:bg-red-50 rounded-md"><Trash2 className="w-4 h-4" /></button>
            </div>
          ))}
          {project.cameras.length === 0 && <div className="text-center text-sm text-slate-400 py-6">{tr('لا توجد كاميرات مضافة. استخدم زر "استيراد سكرين شوت" أو أضف يدوياً.', 'No cameras added. Use Screenshot Import or add manually.')}</div>}
        </div>
      </div>

      {/* 2. أجهزة التسجيل */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        <div className="bg-slate-50 p-4 border-b border-slate-200 flex justify-between items-center">
          <h2 className="font-bold text-slate-800 flex items-center gap-2"><Server className="w-4 h-4" /> 2. {tr('أجهزة التسجيل (NVR / DVR)', 'Recorders (NVR / DVR)')}</h2>
          <button onClick={addRecorder} className="text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-md flex items-center gap-1"><Plus className="w-3.5 h-3.5" /> {tr('إضافة جهاز', 'Add Device')}</button>
        </div>
        <div className="p-4 space-y-3">
          {project.recorders.map((rec, i) => (
            <div key={rec.id} className="flex flex-wrap gap-2 items-center bg-slate-50/50 p-2 rounded-lg border border-slate-200">
              <div className="w-24">
                <select value={rec.type} onChange={e => updateRecorder(i, 'type', e.target.value)} className={inputCls}>
                  <option value="NVR">NVR</option>
                  <option value="DVR">DVR</option>
                  <option value="VMS">VMS</option>
                </select>
              </div>
              <div className="w-24"><input type="text" placeholder="Channels" value={rec.channels} onChange={e => updateRecorder(i, 'channels', e.target.value.toUpperCase())} className={inputCls} dir="ltr" /></div>
              <div className="flex-1 min-w-[150px]"><input type="text" placeholder="Model" value={rec.model} onChange={e => updateRecorder(i, 'model', e.target.value.toUpperCase())} className={inputCls} dir="ltr" /></div>
              <div className="flex-1 min-w-[150px]"><input type="text" placeholder="Serial Number" value={rec.serialNumber} onChange={e => updateRecorder(i, 'serialNumber', e.target.value.toUpperCase())} className={inputCls} dir="ltr" /></div>
              <div className="w-36"><input type="text" placeholder={tr('تاريخ التسجيل (DD/MM/YYYY)', 'Record Date (DD/MM/YYYY)')} value={rec.recordingDate || ''} onChange={e => updateRecorder(i, 'recordingDate', e.target.value)} className={inputCls} dir="ltr" /></div>
              <button onClick={() => removeRecorder(i)} className="p-2 text-red-500 hover:bg-red-50 rounded-md"><Trash2 className="w-4 h-4" /></button>
            </div>
          ))}
          {project.recorders.length === 0 && <div className="text-center text-sm text-slate-400 py-4">{tr('لا توجد أجهزة تسجيل مضافة.', 'No recorders added.')}</div>}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* 3. الهاردات */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm h-fit">
          <div className="bg-slate-50 p-4 border-b border-slate-200 flex justify-between items-center">
            <h2 className="font-bold text-slate-800 flex items-center gap-2"><HardDrive className="w-4 h-4" /> 3. {tr('أقراص التخزين (HDD)', 'Storage (HDD)')}</h2>
            <button onClick={addHdd} className="text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-md flex items-center gap-1"><Plus className="w-3.5 h-3.5" /> {tr('إضافة', 'Add')}</button>
          </div>
          <div className="p-4 space-y-3">
            {project.hdds.map((hdd, i) => (
              <div key={hdd.id} className="flex gap-3 items-center bg-slate-50/50 p-2 rounded-lg border border-slate-200">
                <div className="w-20">
                  <label className={labelCls}>{tr('الكمية', 'Qty')}</label>
                  <input type="number" min="1" value={hdd.quantity} onChange={e => updateHdd(i, 'quantity', parseInt(e.target.value) || 1)} className={inputCls} />
                </div>
                <span className="mt-5 text-slate-400">×</span>
                <div className="w-24">
                  <label className={labelCls}>{tr('السعة (TB)', 'Capacity (TB)')}</label>
                  <input type="number" value={hdd.capacityTb} onChange={e => updateHdd(i, 'capacityTb', parseFloat(e.target.value) || 0)} className={inputCls} />
                </div>
                <button onClick={() => removeHdd(i)} className="mt-5 p-2 text-red-500 hover:bg-red-50 rounded-md"><Trash2 className="w-4 h-4" /></button>
              </div>
            ))}
            {project.hdds.length === 0 && <div className="text-center text-sm text-slate-400 py-4">{tr('لا توجد هاردات مضافة.', 'No HDDs added.')}</div>}
          </div>
        </div>

        {/* 4. الـ UPS */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm h-fit">
          <div className="bg-slate-50 p-4 border-b border-slate-200 flex justify-between items-center">
            <h2 className="font-bold text-slate-800 flex items-center gap-2"><ShieldCheck className="w-4 h-4" /> 4. {tr('البطاريات الاحتياطية (UPS)', 'Battery (UPS)')}</h2>
            <button onClick={addUps} className="text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-md flex items-center gap-1"><Plus className="w-3.5 h-3.5" /> {tr('إضافة', 'Add')}</button>
          </div>
          <div className="p-4 space-y-4">
            {(project.ups || []).map((u, i) => (
              <div key={u.id} className="bg-slate-50/50 p-3 rounded-lg border border-slate-200 space-y-2 relative">
                <div className="flex gap-2">
                  <div className="w-16">
                    <label className={labelCls}>{tr('الكمية', 'Qty')}</label>
                    <input type="number" min="1" value={u.quantity} onChange={e => updateUps(i, 'quantity', parseInt(e.target.value) || 1)} className={inputCls} />
                  </div>
                  <div className="flex-1">
                    <label className={labelCls}>{tr('الموديل (Model)', 'Model')}</label>
                    <input type="text" value={u.model} onChange={e => updateUps(i, 'model', e.target.value.toUpperCase())} className={inputCls} dir="ltr" />
                  </div>
                </div>
                <div>
                  <label className={labelCls}>{tr('الرقم التسلسلي (S/N)', 'Serial No.')}</label>
                  <input type="text" value={u.serialNumber} onChange={e => updateUps(i, 'serialNumber', e.target.value.toUpperCase())} className={`${inputCls} font-mono`} dir="ltr" />
                </div>
                <button onClick={() => removeUps(i)} className="absolute top-2 left-2 p-1 text-red-400 hover:text-red-600"><Trash2 className="w-4 h-4" /></button>
              </div>
            ))}
            {(project.ups || []).length === 0 && <div className="text-center text-sm text-slate-400 py-4">{tr('لا توجد أجهزة UPS مضافة.', 'No UPS added.')}</div>}
          </div>
        </div>
      </div>

      {/* 5. الشاشات */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
        <div className="bg-slate-50 p-4 border-b border-slate-200 flex justify-between items-center">
          <h2 className="font-bold text-slate-800 flex items-center gap-2"><MonitorIcon className="w-4 h-4" /> 5. {tr('شاشات العرض (Monitors)', 'Monitors')}</h2>
          <button onClick={addMonitor} className="text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-md flex items-center gap-1"><Plus className="w-3.5 h-3.5" /> {tr('إضافة شاشة', 'Add Monitor')}</button>
        </div>
        <div className="p-4 space-y-3">
          {(project.monitors || []).map((m, i) => (
            <div key={m.id} className="flex gap-4 items-end bg-slate-50/50 p-3 rounded-lg border border-slate-200 w-full md:w-1/2">
              <div className="w-24">
                <label className={labelCls}>{tr('الكمية', 'Qty')}</label>
                <input type="number" min="1" value={m.quantity} onChange={e => updateMonitor(i, 'quantity', parseInt(e.target.value) || 1)} className={inputCls} />
              </div>
              <div className="flex-1">
                <label className={labelCls}>{tr('المقاس (بوصة)', 'Size (Inch)')}</label>
                <select value={m.size} onChange={e => updateMonitor(i, 'size', e.target.value)} className={inputCls}>
                  <option value="22">22" Inch</option>
                  <option value="24">24" Inch</option>
                  <option value="32">32" Inch</option>
                  <option value="45">45" Inch</option>
                  <option value="50">50" Inch</option>
                  <option value="55">55" Inch</option>
                  <option value="Other">{tr('أخرى', 'Other')}</option>
                </select>
              </div>
              <button onClick={() => removeMonitor(i)} className="p-2 text-red-500 hover:bg-red-50 rounded-md mb-0.5"><Trash2 className="w-4 h-4" /></button>
            </div>
          ))}
          {(project.monitors || []).length === 0 && <div className="text-center text-sm text-slate-400 py-4">{tr('لم يتم إضافة شاشات.', 'No monitors added.')}</div>}
        </div>
      </div>

    </div>
  );
};