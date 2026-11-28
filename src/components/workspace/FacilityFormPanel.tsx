import React from 'react';
import { RefreshCw, CheckCircle2, AlertCircle } from 'lucide-react';
import { ProjectData } from '../../types/project';
import { UAQ_AREAS } from '../../data/defaultProject';
import {
  computeCameraStats,
  computeRecordingDays,
} from '../../utils/calculations';
import { UaqComplianceAuditPanel } from './UaqComplianceAuditPanel';
import { useLanguage } from '../../i18n/LanguageContext';

interface Props {
  project: ProjectData;
  onChange: (updater: (prev: ProjectData) => ProjectData) => void;
}

const inputCls =
  'w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-blue-600 transition-colors';
const labelCls = 'block text-xs font-semibold text-slate-700 mb-1';

export const FacilityFormPanel: React.FC<Props> = ({ project, onChange }) => {
  const { tr, isEn } = useLanguage();
  const stats = computeCameraStats(project.cameras);
  const daysDiff = computeRecordingDays(project.recordingDateFrom, project.recordingDateTo);

  const setField = <K extends keyof ProjectData>(key: K, value: ProjectData[K]) => {
    onChange((prev) => ({ ...prev, [key]: value, updatedAt: new Date().toISOString() }));
  };

  const setServiceField = <K extends keyof ProjectData['serviceReport']>(
    key: K,
    value: ProjectData['serviceReport'][K]
  ) => {
    onChange((prev) => ({
      ...prev,
      updatedAt: new Date().toISOString(),
      serviceReport: { ...prev.serviceReport, [key]: value },
    }));
  };

  const syncMaintenanceFromService = () => {
    const sr = project.serviceReport;
    const parts: string[] = [];
    if (sr.newCameraCount && sr.newCameraCount !== '-' && sr.newCameraCount !== '0') {
      parts.push(`ADD ${sr.newCameraComment || `${sr.newCameraCount} CAMERA`}`);
    }
    if (sr.replacementCameraCount && sr.replacementCameraCount !== '-' && sr.replacementCameraCount !== '0') {
      parts.push(`REP ${sr.replacementCameraComment || `${sr.replacementCameraCount} CAMERA`}`);
    }
    if (sr.hddNewCount && sr.hddNewCount !== '-' && sr.hddNewCount !== '0') {
      parts.push(`ADD HDD ${sr.hddNewComment || sr.hddNewCount}`);
    }
    if (sr.hddReplacementCount && sr.hddReplacementCount !== '-' && sr.hddReplacementCount !== '0') {
      parts.push(`REP HDD ${sr.hddReplacementComment || sr.hddReplacementCount}`);
    }
    if (parts.length > 0) {
      setField('maintenanceComments', parts.join(' + '));
    }
  };

  return (
    <div className="space-y-8">
      {/* Section 1: Basic Facility Information */}
      <section>
        <div className="border-b border-slate-200 pb-2.5 mb-4">
          <h2 className="text-base font-bold text-slate-900">
            {tr('1. بيانات المنشأة والتقرير', '1. Facility & Report Details')}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {tr(
              'تتحدث هذه الحقول تلقائياً في تقرير التفتيش، القائمة التقنية، تقرير الخدمة، والمخططات الهندسية.',
              'These fields automatically sync across the Inspection Report, Technical List, Service Report, and Engineering Drawings.'
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className={labelCls}>
              {tr('اسم المنشأة / المشروع (Facility Name)', 'Facility / Project Name')}
            </label>
            <input
              type="text"
              dir="ltr"
              value={project.facilityName}
              onChange={(e) => setField('facilityName', e.target.value)}
              placeholder="STG BUILDING"
              className={`${inputCls} font-semibold uppercase`}
            />
          </div>

          <div>
            <label className={labelCls}>
              {tr('نوع التقرير (Inspection Type)', 'Inspection Type')}
            </label>
            <select
              dir="ltr"
              value={project.inspectionType}
              onChange={(e) => setField('inspectionType', e.target.value)}
              className={inputCls}
            >
              <option value="RENEW">{tr('RENEW (تجديد)', 'RENEW')}</option>
              <option value="NEW">{tr('NEW (جديد)', 'NEW')}</option>
              <option value="MODIFICATION">{tr('MODIFICATION (تعديل)', 'MODIFICATION')}</option>
              <option value="RE-INSPECTION">{tr('RE-INSPECTION (إعادة تفتيش)', 'RE-INSPECTION')}</option>
            </select>
          </div>

          <div>
            <label className={labelCls}>
              {tr('الرقم المرجعي للتقرير (Reference No.)', 'Reference No.')}
            </label>
            <input
              type="text"
              dir="ltr"
              value={project.referenceNo}
              onChange={(e) => setField('referenceNo', e.target.value)}
              placeholder="IFPS-00000248"
              className={`${inputCls} font-mono`}
            />
          </div>

          <div>
            <label className={labelCls}>
              {tr('تاريخ التقرير (Report Date — DD/MM/YYYY)', 'Report Date (DD/MM/YYYY)')}
            </label>
            <input
              type="text"
              dir="ltr"
              value={project.reportDate}
              onChange={(e) => setField('reportDate', e.target.value)}
              placeholder="16/11/2026"
              className={`${inputCls} font-mono tabular-nums`}
            />
          </div>

          <div>
            <label className={labelCls}>
              {tr('تصنيف القائمة التقنية (Facility Tier)', 'Facility Tier')}
            </label>
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-md">
              {(['Basic', 'Advance'] as const).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setField('facilityTier', tier)}
                  className={`py-1.5 text-xs font-semibold rounded transition-colors cursor-pointer ${
                    project.facilityTier === tier
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tier}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className={labelCls}>
              {tr('رقم الرخصة / مخطط الأرض (License / Plot No.)', 'License / Plot No.')}
            </label>
            <input
              type="text"
              dir="ltr"
              value={project.licenseOrPlotNo}
              onChange={(e) => setField('licenseOrPlotNo', e.target.value)}
              placeholder="0250"
              className={`${inputCls} font-mono`}
            />
          </div>

          <div>
            <label className={labelCls}>
              {tr('المنطقة في أم القيوين (Area)', 'UAQ Area')}
            </label>
            <input
              type="text"
              dir="ltr"
              list="uaq-areas-list"
              value={project.area}
              onChange={(e) => setField('area', e.target.value)}
              placeholder="AL QARAIN 1"
              className={`${inputCls} uppercase`}
            />
            <datalist id="uaq-areas-list">
              {UAQ_AREAS.map((area) => (
                <option key={area} value={area} />
              ))}
            </datalist>
          </div>

          <div>
            <label className={labelCls}>
              {tr('نوع المنشأة (Facility Type)', 'Facility Type')}
            </label>
            <input
              type="text"
              dir="ltr"
              value={project.facilityType}
              onChange={(e) => setField('facilityType', e.target.value)}
              placeholder="BUILDING / VILLA / WAREHOUSE / SHOP"
              className={`${inputCls} uppercase`}
            />
          </div>
        </div>

        {/* Building structure counts */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mt-4 pt-4 border-t border-slate-100">
          <div>
            <label className={labelCls}>{tr('عدد الأدوار (Floors)', 'No. of Floors')}</label>
            <input
              type="text"
              dir="ltr"
              value={project.noOfFloors}
              onChange={(e) => setField('noOfFloors', e.target.value)}
              placeholder="G+5+R"
              className={`${inputCls} font-mono`}
            />
          </div>
          <div>
            <label className={labelCls}>{tr('المداخل (Entrances)', 'Entrances')}</label>
            <input
              type="text"
              dir="ltr"
              value={project.noOfEntrance}
              onChange={(e) => setField('noOfEntrance', e.target.value)}
              className={`${inputCls} font-mono`}
            />
          </div>
          <div>
            <label className={labelCls}>{tr('مخارج الطوارئ (Em. Exit)', 'Emergency Exits')}</label>
            <input
              type="text"
              dir="ltr"
              value={project.noOfEmExit}
              onChange={(e) => setField('noOfEmExit', e.target.value)}
              className={`${inputCls} font-mono`}
            />
          </div>
          <div>
            <label className={labelCls}>{tr('المصاعد (Lifts)', 'Lifts')}</label>
            <input
              type="text"
              dir="ltr"
              value={project.noOfLifts}
              onChange={(e) => setField('noOfLifts', e.target.value)}
              className={`${inputCls} font-mono`}
            />
          </div>
          <div>
            <label className={labelCls}>{tr('مواقف السيارات (Basement)', 'Basement Parking')}</label>
            <input
              type="text"
              dir="ltr"
              value={project.basementParking}
              onChange={(e) => setField('basementParking', e.target.value)}
              className={`${inputCls} font-mono`}
            />
          </div>
        </div>

        {/* Automatic UAQ Civil Defense Compliance Audit & Gaps Tool */}
        <UaqComplianceAuditPanel project={project} />
      </section>

      {/* Section 2: Technical System & Recording Settings */}
      <section>
        <div className="border-b border-slate-200 pb-2.5 mb-4">
          <h2 className="text-base font-bold text-slate-900">
            {tr('2. المواصفات التقنية والتسجيل (90 يوم)', '2. Technical Specifications & 90-Day Recording')}
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div>
            <label className={labelCls}>{tr('تقنية الكاميرات (Camera Type)', 'Camera Technology')}</label>
            <select
              dir="ltr"
              value={project.cameraTechType}
              onChange={(e) => setField('cameraTechType', e.target.value as ProjectData['cameraTechType'])}
              className={inputCls}
            >
              <option value="IP">IP</option>
              <option value="Analog">Analog</option>
              <option value="AHD/SDI/CVI/TVL">AHD/SDI/CVI/TVL</option>
            </select>
          </div>

          <div>
            <label className={labelCls}>{tr('شاشة العرض (No. of Display)', 'No. of Displays')}</label>
            <input
              type="text"
              dir="ltr"
              value={project.noOfDisplay}
              onChange={(e) => setField('noOfDisplay', e.target.value)}
              placeholder='2 x 24" INCH'
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>{tr('نوع التمديد (Cable Type)', 'Cable Type')}</label>
            <input
              type="text"
              dir="ltr"
              value={project.cableType}
              onChange={(e) => setField('cableType', e.target.value)}
              placeholder="CAT 6"
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>{tr('حالة التوصيلات (Proper Cabling)', 'Proper Cabling')}</label>
            <select
              dir="ltr"
              value={project.properCabling}
              onChange={(e) => setField('properCabling', e.target.value)}
              className={inputCls}
            >
              <option value="YES">YES</option>
              <option value="NO">NO</option>
            </select>
          </div>

          <div>
            <label className={labelCls}>{tr('معدل اللقطات (FPS)', 'Frame Rate (FPS)')}</label>
            <input
              type="text"
              dir="ltr"
              value={project.fps}
              onChange={(e) => setField('fps', e.target.value)}
              className={`${inputCls} font-mono`}
            />
          </div>

          <div>
            <label className={labelCls}>
              {tr(`دقة الكاميرات (تلقائي: ${stats.resolutionSummarySlash})`, `Camera Resolution (Auto: ${stats.resolutionSummarySlash})`)}
            </label>
            <input
              type="text"
              dir="ltr"
              value={project.cameraResolutionOverride}
              onChange={(e) => setField('cameraResolutionOverride', e.target.value)}
              placeholder={tr(`تلقائي (${stats.resolutionSummarySlash})`, `Auto (${stats.resolutionSummarySlash})`)}
              className={inputCls}
            />
          </div>

          <div>
            <label className={labelCls}>{tr('ارتفاع الكاميرات (Camera Height)', 'Camera Height (m)')}</label>
            <input
              type="text"
              dir="ltr"
              value={project.cameraHeight}
              onChange={(e) => setField('cameraHeight', e.target.value)}
              placeholder="3.20"
              className={`${inputCls} font-mono`}
            />
          </div>

          <div>
            <label className={labelCls}>{tr('الخزانة الشبكية (Rack)', 'Network Rack')}</label>
            <input
              type="text"
              dir="ltr"
              value={project.rack}
              onChange={(e) => setField('rack', e.target.value)}
              placeholder="1X9U"
              className={`${inputCls} font-mono uppercase`}
            />
          </div>

          <div>
            <label className={labelCls}>{tr('نوع التسجيل (Recording Type)', 'Recording Type')}</label>
            <select
              dir="ltr"
              value={project.recordingType}
              onChange={(e) => setField('recordingType', e.target.value)}
              className={inputCls}
            >
              <option value="CONT">{tr('CONT (مستمر)', 'CONT (Continuous)')}</option>
              <option value="MOTION">{tr('MOTION (حركة)', 'MOTION')}</option>
            </select>
          </div>

          <div>
            <label className={labelCls}>{tr('ماركة جهاز التشغيل (Brand System)', 'System Brand')}</label>
            <input
              type="text"
              dir="ltr"
              value={project.brandSystem}
              onChange={(e) => setField('brandSystem', e.target.value)}
              placeholder="QCAM"
              className={`${inputCls} uppercase`}
            />
          </div>

          <div>
            <label className={labelCls}>{tr('ماركة الكاميرات (Brand Camera)', 'Camera Brand')}</label>
            <input
              type="text"
              dir="ltr"
              value={project.brandCamera}
              onChange={(e) => setField('brandCamera', e.target.value)}
              placeholder="QCAM"
              className={`${inputCls} uppercase`}
            />
          </div>

          <div>
            <label className={labelCls}>{tr('دقة المسجل (Recorder Resolution)', 'Recorder Resolution')}</label>
            <input
              type="text"
              dir="ltr"
              value={project.recorderResolution}
              onChange={(e) => setField('recorderResolution', e.target.value)}
              placeholder="1080"
              className={`${inputCls} font-mono`}
            />
          </div>
        </div>

        {/* Recording 90-Day Range Checker */}
        <div className="mt-4 p-4 bg-slate-50 border border-slate-200 rounded-lg grid grid-cols-1 sm:grid-cols-4 gap-4 items-end">
          <div>
            <label className={labelCls}>{tr('أحدث تاريخ تسجيل (Recording Date To)', 'Latest Recording Date (To)')}</label>
            <input
              type="text"
              dir="ltr"
              value={project.recordingDateTo}
              onChange={(e) => setField('recordingDateTo', e.target.value)}
              placeholder="17/11/2026"
              className={`${inputCls} font-mono tabular-nums`}
            />
          </div>
          <div>
            <label className={labelCls}>{tr('أقدم تاريخ تسجيل (Recording Date From)', 'Oldest Recording Date (From)')}</label>
            <input
              type="text"
              dir="ltr"
              value={project.recordingDateFrom}
              onChange={(e) => setField('recordingDateFrom', e.target.value)}
              placeholder="29/08/2026"
              className={`${inputCls} font-mono tabular-nums`}
            />
          </div>
          <div>
            <label className={labelCls}>{tr('أيام التسجيل 90 (Recording Days 90)', '90-Day Recording Met')}</label>
            <select
              dir="ltr"
              value={project.recordingDays90}
              onChange={(e) => setField('recordingDays90', e.target.value)}
              className={inputCls}
            >
              <option value="YES">YES</option>
              <option value="NO">NO</option>
            </select>
          </div>
          <div className="text-xs pb-2">
            {daysDiff !== null ? (
              <div
                className={`flex items-center gap-1.5 font-semibold ${
                  daysDiff >= 80 ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {daysDiff >= 80 ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0" />
                )}
                <span className="tabular-nums">
                  {tr(`الفترة المحسوبة: ${daysDiff} يوم`, `Calculated Span: ${daysDiff} days`)}
                </span>
              </div>
            ) : (
              <span className="text-slate-500">
                {tr('أدخل التاريخ بصيغة DD/MM/YYYY لحساب الأيام', 'Enter dates as DD/MM/YYYY to calculate span')}
              </span>
            )}
          </div>
        </div>
      </section>

      {/* Section 3: Maintenance, Sticker & Login Credentials */}
      <section>
        <div className="border-b border-slate-200 pb-2.5 mb-4 flex items-center justify-between gap-2 flex-wrap">
          <h2 className="text-base font-bold text-slate-900">
            {tr('3. الصيانة، بيانات الدخول، والتفتيش', '3. Maintenance, Login Credentials & Inspection')}
          </h2>
          <button
            type="button"
            onClick={syncMaintenanceFromService}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-900 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            {tr('تعبئة ملاحظة الصيانة من تقرير الخدمة', 'Auto-fill from Service Report')}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="sm:col-span-2">
            <label className={labelCls}>{tr('ملاحظات الصيانة (Maintenance Comments)', 'Maintenance Comments')}</label>
            <input
              type="text"
              dir="ltr"
              value={project.maintenanceComments}
              onChange={(e) => setField('maintenanceComments', e.target.value)}
              placeholder="ADD 4 DOME CAMERA 4MP + REP 1x HDD 10 TB - UPDATE CAMERA FW"
              className={`${inputCls} uppercase`}
            />
          </div>

          <div>
            <label className={labelCls}>{tr('تاريخ آخر زيارة صيانة (Last Maintenance)', 'Last Maintenance Visit')}</label>
            <input
              type="text"
              dir="ltr"
              value={project.lastMaintenanceDate}
              onChange={(e) => setField('lastMaintenanceDate', e.target.value)}
              placeholder="20/11/2026 – 10:00 AM-12:00 PM"
              className={`${inputCls} tabular-nums`}
            />
          </div>

          <div>
            <label className={labelCls}>{tr('رقم اللوحة / الملصق (Sticker / Board Number)', 'Sticker / Board Number')}</label>
            <input
              type="text"
              dir="ltr"
              value={project.stickerNumber}
              onChange={(e) => setField('stickerNumber', e.target.value)}
              placeholder="I - 1909"
              className={`${inputCls} font-mono font-semibold`}
            />
          </div>

          <div>
            <label className={labelCls}>{tr('اسم المستخدم للدخول (Login ID)', 'Recorder Login ID')}</label>
            <input
              type="text"
              dir="ltr"
              value={project.loginId}
              onChange={(e) => setField('loginId', e.target.value)}
              placeholder="admin"
              className={`${inputCls} font-mono`}
            />
          </div>

          <div>
            <label className={labelCls}>{tr('كلمة المرور للدخول (Login Password)', 'Recorder Login Password')}</label>
            <input
              type="text"
              dir="ltr"
              value={project.loginPass}
              onChange={(e) => setField('loginPass', e.target.value)}
              placeholder="ifps@1234"
              className={`${inputCls} font-mono`}
            />
          </div>

          <div>
            <label className={labelCls}>{tr('حالة أجهزة التسجيل (Recorder Safe & Clean)', 'Recorder Safe & Clean')}</label>
            <select
              dir="ltr"
              value={project.recorderSafeAndClean}
              onChange={(e) => setField('recorderSafeAndClean', e.target.value)}
              className={inputCls}
            >
              <option value="YES">YES</option>
              <option value="NO">NO</option>
            </select>
          </div>

          <div>
            <label className={labelCls}>{tr('حالة الاعتماد في النموذج (Approval Checkbox)', 'Report Approval Checkbox')}</label>
            <select
              dir="ltr"
              value={project.approvalStatus}
              onChange={(e) =>
                setField('approvalStatus', e.target.value as ProjectData['approvalStatus'])
              }
              className={inputCls}
            >
              <option value="NONE">{tr('فارغ للمفتش (Blank for Inspector)', 'Blank for Inspector')}</option>
              <option value="APPROVED">APPROVED ✓</option>
              <option value="NOT_APPROVED">NOT APPROVED ✓</option>
            </select>
          </div>

          <div>
            <label className={labelCls}>
              {tr('اسم المفتش (اختياري — يترك فارغاً عادة)', 'Inspector Name (Optional — usually blank)')}
            </label>
            <input
              type="text"
              dir="ltr"
              value={project.inspectorName}
              onChange={(e) => setField('inspectorName', e.target.value)}
              className={inputCls}
            />
          </div>
        </div>
      </section>

      {/* Section 4: Service Report Checklist */}
      <section>
        <div className="border-b border-slate-200 pb-2.5 mb-4">
          <h2 className="text-base font-bold text-slate-900">
            {tr('4. بنود تقرير الخدمة (Service Report Checklist)', '4. Service Report Checklist')}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            {tr('تظهر هذه البنود مباشرة داخل ملف ', 'These checklist items render directly inside the ')}
            <span className="font-mono">SERVICE REPORT</span>
            {tr('.', ' document.')}
          </p>
        </div>

        <div className="border border-slate-200 rounded-lg overflow-hidden bg-white">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
              <tr>
                <th className={`py-2.5 px-3 ${isEn ? 'text-left' : 'text-right'}`}>
                  {tr('البند (Checklist Item)', 'Checklist Item')}
                </th>
                <th className="py-2.5 px-3 text-center w-28">{tr('العدد / القيمة', 'Count / Value')}</th>
                <th className={`py-2.5 px-3 ${isEn ? 'text-left' : 'text-right'}`}>
                  {tr('الملاحظات (Comments)', 'Comments')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr>
                <td className="py-2 px-3 font-semibold text-slate-800">
                  NO. OF CAMERA{' '}
                  <span className="text-xs text-slate-400 font-normal">{tr('(تلقائي)', '(Auto)')}</span>
                </td>
                <td className="py-2 px-3 text-center font-mono font-bold text-slate-900 tabular-nums">
                  {stats.total}
                </td>
                <td className="py-2 px-3">
                  <input
                    type="text"
                    dir="ltr"
                    value={project.serviceReport.noOfCameraComment}
                    onChange={(e) => setServiceField('noOfCameraComment', e.target.value)}
                    className={inputCls}
                  />
                </td>
              </tr>

              <tr>
                <td className="py-2 px-3 font-semibold text-slate-800">NEW CAMERA INSTALLATION</td>
                <td className="py-2 px-3">
                  <input
                    type="text"
                    dir="ltr"
                    value={project.serviceReport.newCameraCount}
                    onChange={(e) => setServiceField('newCameraCount', e.target.value)}
                    className={`${inputCls} text-center font-mono`}
                  />
                </td>
                <td className="py-2 px-3">
                  <input
                    type="text"
                    dir="ltr"
                    value={project.serviceReport.newCameraComment}
                    onChange={(e) => setServiceField('newCameraComment', e.target.value)}
                    placeholder="4x QCAM 4MP DOME CAMERA"
                    className={inputCls}
                  />
                </td>
              </tr>

              <tr>
                <td className="py-2 px-3 font-semibold text-slate-800">REPLACEMENT IN CAMERAS</td>
                <td className="py-2 px-3">
                  <input
                    type="text"
                    dir="ltr"
                    value={project.serviceReport.replacementCameraCount}
                    onChange={(e) => setServiceField('replacementCameraCount', e.target.value)}
                    className={`${inputCls} text-center font-mono`}
                  />
                </td>
                <td className="py-2 px-3">
                  <input
                    type="text"
                    dir="ltr"
                    value={project.serviceReport.replacementCameraComment}
                    onChange={(e) => setServiceField('replacementCameraComment', e.target.value)}
                    className={inputCls}
                  />
                </td>
              </tr>

              <tr>
                <td className="py-2 px-3 font-semibold text-slate-800">REPLACEMENT IN CABLING</td>
                <td className="py-2 px-3">
                  <input
                    type="text"
                    dir="ltr"
                    value={project.serviceReport.replacementCablingCount}
                    onChange={(e) => setServiceField('replacementCablingCount', e.target.value)}
                    className={`${inputCls} text-center font-mono`}
                  />
                </td>
                <td className="py-2 px-3">
                  <input
                    type="text"
                    dir="ltr"
                    value={project.serviceReport.replacementCablingComment}
                    onChange={(e) => setServiceField('replacementCablingComment', e.target.value)}
                    className={inputCls}
                  />
                </td>
              </tr>

              <tr>
                <td className="py-2 px-3 font-semibold text-slate-800">HDD NEW</td>
                <td className="py-2 px-3">
                  <input
                    type="text"
                    dir="ltr"
                    value={project.serviceReport.hddNewCount}
                    onChange={(e) => setServiceField('hddNewCount', e.target.value)}
                    className={`${inputCls} text-center font-mono`}
                  />
                </td>
                <td className="py-2 px-3">
                  <input
                    type="text"
                    dir="ltr"
                    value={project.serviceReport.hddNewComment}
                    onChange={(e) => setServiceField('hddNewComment', e.target.value)}
                    className={inputCls}
                  />
                </td>
              </tr>

              <tr>
                <td className="py-2 px-3 font-semibold text-slate-800">HDD REPLACEMENT</td>
                <td className="py-2 px-3">
                  <input
                    type="text"
                    dir="ltr"
                    value={project.serviceReport.hddReplacementCount}
                    onChange={(e) => setServiceField('hddReplacementCount', e.target.value)}
                    className={`${inputCls} text-center font-mono`}
                  />
                </td>
                <td className="py-2 px-3">
                  <input
                    type="text"
                    dir="ltr"
                    value={project.serviceReport.hddReplacementComment}
                    onChange={(e) => setServiceField('hddReplacementComment', e.target.value)}
                    placeholder="1x 10TB"
                    className={inputCls}
                  />
                </td>
              </tr>

              <tr>
                <td className="py-2 px-3 font-semibold text-slate-800">
                  <div className="flex items-center gap-4">
                    <span>NEW RECORDER</span>
                    <label className="inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={project.serviceReport.newRecorderDvr}
                        onChange={(e) => setServiceField('newRecorderDvr', e.target.checked)}
                      />
                      DVR
                    </label>
                    <label className="inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer">
                      <input
                        type="checkbox"
                        checked={project.serviceReport.newRecorderNvr}
                        onChange={(e) => setServiceField('newRecorderNvr', e.target.checked)}
                      />
                      NVR
                    </label>
                  </div>
                </td>
                <td className="py-2 px-3">
                  <input
                    type="text"
                    dir="ltr"
                    value={project.serviceReport.newRecorderCount}
                    onChange={(e) => setServiceField('newRecorderCount', e.target.value)}
                    className={`${inputCls} text-center font-mono`}
                  />
                </td>
                <td className="py-2 px-3">
                  <input
                    type="text"
                    dir="ltr"
                    value={project.serviceReport.newRecorderComment}
                    onChange={(e) => setServiceField('newRecorderComment', e.target.value)}
                    className={inputCls}
                  />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
