import React from 'react';
import { CompanySettings, ProjectData } from '../../types/project';
import {
  computeCameraStats,
  formatHddSummaryLines,
  formatRecorderSummaryLines,
  getDisplayResolution,
} from '../../utils/calculations';
import { CompanyStampSvg, SignatureSvg } from './DocumentAssets';

interface Props {
  project: ProjectData;
  company: CompanySettings;
  sheetRef?: React.Ref<HTMLDivElement>;
}

export const InspectionReportDoc: React.FC<Props> = ({ project, company, sheetRef }) => {
  const stats = computeCameraStats(project.cameras);
  const recorderLines = formatRecorderSummaryLines(project.recorders);
  const { lines: hddLines } = formatHddSummaryLines(project.hdds);
  const displayResolution = getDisplayResolution(project, stats);

  return (
    <div
      ref={sheetRef}
      dir="ltr"
      className="a4-portrait-sheet mx-auto shadow-md select-text"
      style={{
        background: 'linear-gradient(180deg, #cfdcf0 0%, #c6d6ec 55%, #d2def2 100%)',
        padding: '20px 26px 18px 26px',
        color: '#0f172a',
      }}
    >
      {/* Top Dark Navy Banner */}
      <div
        className="w-full text-center text-white flex flex-col items-center justify-center py-2.5 px-4 mb-1.5"
        style={{ backgroundColor: '#234473' }}
      >
        <div
          dir="rtl"
          className="font-bold tracking-normal leading-snug"
          style={{ fontSize: '18px', fontFamily: 'Cairo, Arial, sans-serif' }}
        >
          تقرير التفتيش علي كاميرات الانظمة الامنية
        </div>
        <div
          className="font-bold tracking-wide leading-tight mt-0.5"
          style={{ fontSize: '15.5px', fontFamily: 'Times New Roman, Georgia, serif' }}
        >
          Inspection report on Security System Cameras
        </div>
      </div>

      {/* Reference & Integrator Line */}
      <div className="flex items-end justify-between px-4 mb-1.5" style={{ fontSize: '13.5px' }}>
        <div className="leading-tight font-bold text-[#0f172a]" style={{ fontFamily: 'Times New Roman, serif' }}>
          <div className="tabular-nums">
            {project.referenceNo || 'IFPS-00000000'} / DATE : {project.reportDate || '--/--/----'}
          </div>
          <div style={{ fontSize: '16px' }}>
            Integrator Company: {company.integratorShortName || 'IFPS'}
          </div>
        </div>
        <div
          dir="rtl"
          className="font-bold text-[#0f172a] leading-tight pb-0.5"
          style={{ fontSize: '15.5px', fontFamily: 'Cairo, Arial, sans-serif' }}
        >
          الشركة المنفذة : {company.integratorArabicName}
        </div>
      </div>

      {/* Main Facility Information Table */}
      <table
        className="w-full border-collapse text-center"
        style={{
          border: '1.2px solid #0f172a',
          fontSize: '12px',
          tableLayout: 'fixed',
        }}
      >
        <colgroup>
          <col style={{ width: '16.5%' }} />
          <col style={{ width: '17%' }} />
          <col style={{ width: '16.5%' }} />
          <col style={{ width: '16.5%' }} />
          <col style={{ width: '17.5%' }} />
          <col style={{ width: '16%' }} />
        </colgroup>
        <tbody>
          {/* Section Title Row */}
          <tr style={{ backgroundColor: '#9fb8dc' }}>
            <td
              colSpan={3}
              className="py-1 font-bold tracking-wide"
              style={{ border: '1px solid #0f172a', fontSize: '13px', fontFamily: 'Times New Roman, serif' }}
            >
              FACILITY INFORMATION
            </td>
            <td
              colSpan={3}
              dir="rtl"
              className="py-1 font-bold"
              style={{ border: '1px solid #0f172a', fontSize: '13px' }}
            >
              بيانات المنشأة
            </td>
          </tr>

          {/* Inspection Type */}
          <tr style={{ backgroundColor: '#cfdcf0' }}>
            <td className="py-1 font-bold" style={{ border: '1px solid #0f172a', fontSize: '12.5px' }}>
              Inspection Type:
            </td>
            <td
              colSpan={4}
              className="py-1 font-bold uppercase tracking-wide"
              style={{ border: '1px solid #0f172a', fontSize: '13.5px', fontFamily: 'Times New Roman, serif' }}
            >
              {project.inspectionType || 'RENEW'}
            </td>
            <td dir="rtl" className="py-1 font-bold" style={{ border: '1px solid #0f172a', fontSize: '12.5px' }}>
              نوع التقرير :
            </td>
          </tr>

          {/* Facility Name */}
          <tr style={{ backgroundColor: '#cfdcf0' }}>
            <td className="py-1 font-bold" style={{ border: '1px solid #0f172a', fontSize: '12.5px' }}>
              Facility Name
            </td>
            <td
              colSpan={4}
              className="py-1 font-bold uppercase"
              style={{ border: '1px solid #0f172a', fontSize: '14px', fontFamily: 'Times New Roman, serif' }}
            >
              {project.facilityName || '-'}
            </td>
            <td dir="rtl" className="py-1 font-bold" style={{ border: '1px solid #0f172a', fontSize: '12.5px' }}>
              اسم المنشأة :
            </td>
          </tr>

          {/* License/Plot No & Area */}
          <tr style={{ backgroundColor: '#cfdcf0' }}>
            <td dir="rtl" className="py-1 font-bold" style={{ border: '1px solid #0f172a', fontSize: '11.5px' }}>
              رقم الرخصة / مخطط الارض
            </td>
            <td
              colSpan={2}
              className="py-1 font-bold tabular-nums"
              style={{ border: '1px solid #0f172a', fontSize: '13.5px', fontFamily: 'Times New Roman, serif' }}
            >
              {project.licenseOrPlotNo || '-'}
            </td>
            <td
              colSpan={2}
              className="py-1 font-bold uppercase"
              style={{ border: '1px solid #0f172a', fontSize: '13.5px', fontFamily: 'Times New Roman, serif' }}
            >
              {project.area || '-'}
            </td>
            <td className="py-1 font-bold" style={{ border: '1px solid #0f172a', fontSize: '11.5px' }}>
              <span dir="rtl">المنطقة</span> / AREA
            </td>
          </tr>

          {/* Group 1 Headers */}
          <tr style={{ backgroundColor: '#a6bee0', fontSize: '11px' }} className="font-bold leading-tight">
            <td className="py-1.5 px-1" style={{ border: '1px solid #0f172a' }}>
              <div dir="rtl">نوع المنشأة</div>
              <div>FACILITY TYPE</div>
            </td>
            <td className="py-1.5 px-1" style={{ border: '1px solid #0f172a' }}>
              <div dir="rtl">عدد الادوار</div>
              <div>NO.OF FLOORS</div>
            </td>
            <td className="py-1.5 px-1" style={{ border: '1px solid #0f172a' }}>
              <div dir="rtl">عدد المداخل / الابواب</div>
              <div>NO.OF ENTRANCE</div>
            </td>
            <td className="py-1.5 px-1" style={{ border: '1px solid #0f172a' }}>
              <div dir="rtl">عدد مخارج الطوارئ</div>
              <div>NO.OF EM . EXIT</div>
            </td>
            <td className="py-1.5 px-1" style={{ border: '1px solid #0f172a' }}>
              <div dir="rtl">عدد المصاعد</div>
              <div>NO.OF LIFTS</div>
            </td>
            <td className="py-1.5 px-1" style={{ border: '1px solid #0f172a' }}>
              <div dir="rtl">مواقف السيارات</div>
              <div>BASEMENT.P</div>
            </td>
          </tr>
          {/* Group 1 Values */}
          <tr style={{ backgroundColor: '#cfdcf0', fontSize: '13px', fontFamily: 'Times New Roman, serif' }} className="font-bold uppercase">
            <td className="py-1.5 px-1" style={{ border: '1px solid #0f172a' }}>{project.facilityType || '-'}</td>
            <td className="py-1.5 px-1 tabular-nums" style={{ border: '1px solid #0f172a' }}>{project.noOfFloors || '-'}</td>
            <td className="py-1.5 px-1 tabular-nums" style={{ border: '1px solid #0f172a' }}>{project.noOfEntrance || '-'}</td>
            <td className="py-1.5 px-1 tabular-nums" style={{ border: '1px solid #0f172a' }}>{project.noOfEmExit || '-'}</td>
            <td className="py-1.5 px-1 tabular-nums" style={{ border: '1px solid #0f172a' }}>{project.noOfLifts || '-'}</td>
            <td className="py-1.5 px-1 tabular-nums" style={{ border: '1px solid #0f172a' }}>{project.basementParking || '-'}</td>
          </tr>

          {/* Group 2 Headers */}
          <tr style={{ backgroundColor: '#a6bee0', fontSize: '11px' }} className="font-bold leading-tight">
            <td className="py-1.5 px-1" style={{ border: '1px solid #0f172a' }}>
              <div dir="rtl">عدد الكاميرات</div>
              <div>NO. OF CAMERAS</div>
            </td>
            <td className="py-1.5 px-1" style={{ border: '1px solid #0f172a' }}>
              <div dir="rtl">شاشة العرض</div>
              <div>NO. OF DISPLAY</div>
            </td>
            <td className="py-1.5 px-1" style={{ border: '1px solid #0f172a' }}>
              <div dir="rtl">أجهزة التسجيل</div>
              <div>NO. OF RECORDER</div>
            </td>
            <td className="py-1.5 px-1" style={{ border: '1px solid #0f172a' }}>
              <div dir="rtl">نوع التمديد</div>
              <div>CABLE TYPE</div>
            </td>
            <td className="py-1.5 px-1" style={{ border: '1px solid #0f172a' }}>
              <div dir="rtl">حالة التوصيلات جيدة</div>
              <div>PROPER CABLING</div>
            </td>
            <td className="py-1.5 px-1" style={{ border: '1px solid #0f172a' }}>
              <div dir="rtl">البطارية الاحتياطية</div>
              <div>U P S</div>
            </td>
          </tr>
          {/* Group 2 Values */}
          <tr style={{ backgroundColor: '#cfdcf0', fontSize: '13px', fontFamily: 'Times New Roman, serif' }} className="font-bold uppercase">
            <td className="py-1.5 px-1 tabular-nums" style={{ border: '1px solid #0f172a' }}>{stats.total}</td>
            <td className="py-1.5 px-1" style={{ border: '1px solid #0f172a' }}>{project.noOfDisplay || '-'}</td>
            <td className="py-1 px-1 leading-tight" style={{ border: '1px solid #0f172a', fontSize: '12px' }}>
              {recorderLines.map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </td>
            <td className="py-1.5 px-1" style={{ border: '1px solid #0f172a' }}>{project.cableType || '-'}</td>
            <td className="py-1.5 px-1" style={{ border: '1px solid #0f172a' }}>{project.properCabling || 'YES'}</td>
            <td className="py-1.5 px-1 tabular-nums" style={{ border: '1px solid #0f172a' }}>{project.ups.quantity || '-'}</td>
          </tr>

          {/* Group 3 Headers */}
          <tr style={{ backgroundColor: '#a6bee0', fontSize: '11px' }} className="font-bold leading-tight">
            <td className="py-1.5 px-1" style={{ border: '1px solid #0f172a' }}>
              <div dir="rtl">معدل اللقطات / ث</div>
              <div>F P S</div>
            </td>
            <td className="py-1.5 px-1" style={{ border: '1px solid #0f172a' }}>
              <div dir="rtl">دقة الكاميرات</div>
              <div>Camera Resolution</div>
            </td>
            <td className="py-1.5 px-1" style={{ border: '1px solid #0f172a' }}>
              <div dir="rtl">تاريخ التسجيل</div>
              <div>RECORDING DATE</div>
            </td>
            <td className="py-1.5 px-1" style={{ border: '1px solid #0f172a' }}>
              <div dir="rtl">أيام التسجيل</div>
              <div>RECORDING DAYS 90</div>
            </td>
            <td className="py-1.5 px-1" style={{ border: '1px solid #0f172a' }}>
              <div dir="rtl">السعة التخزينية</div>
              <div>NO. OF HDD</div>
            </td>
            <td className="py-1.5 px-1" style={{ border: '1px solid #0f172a' }}>
              <div dir="rtl">أرتفاع الكاميرات</div>
              <div>Camera Height</div>
            </td>
          </tr>
          {/* Group 3 Values */}
          <tr style={{ backgroundColor: '#cfdcf0', fontSize: '13px', fontFamily: 'Times New Roman, serif' }} className="font-bold uppercase">
            <td className="py-1.5 px-1 tabular-nums" style={{ border: '1px solid #0f172a' }}>{project.fps || '10'}</td>
            <td className="py-1.5 px-1" style={{ border: '1px solid #0f172a' }}>{displayResolution}</td>
            <td className="py-1 px-1 leading-tight tabular-nums" style={{ border: '1px solid #0f172a', fontSize: '12px' }}>
              <div>{project.recordingDateTo || '-'}</div>
              <div>{project.recordingDateFrom || '-'}</div>
            </td>
            <td className="py-1.5 px-1" style={{ border: '1px solid #0f172a' }}>{project.recordingDays90 || 'YES'}</td>
            <td className="py-1 px-1 leading-tight tabular-nums" style={{ border: '1px solid #0f172a', fontSize: '11.5px' }}>
              {hddLines.map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </td>
            <td className="py-1.5 px-1 tabular-nums" style={{ border: '1px solid #0f172a' }}>{project.cameraHeight || '3.20'}</td>
          </tr>

          {/* Group 4 Headers */}
          <tr style={{ backgroundColor: '#a6bee0', fontSize: '11px' }} className="font-bold leading-tight">
            <td className="py-1.5 px-1" style={{ border: '1px solid #0f172a' }}>RACK</td>
            <td className="py-1.5 px-1" style={{ border: '1px solid #0f172a' }}>
              RECORDING, TYPE CONT - MOTION
            </td>
            <td className="py-1.5 px-1" style={{ border: '1px solid #0f172a' }}>
              <div dir="rtl">موديل نظام التشغيل</div>
              <div>BRAND SYSTEM</div>
            </td>
            <td className="py-1.5 px-1" style={{ border: '1px solid #0f172a' }}>
              <div dir="rtl">موديل الكاميرات</div>
              <div>BRAND CAMERA</div>
            </td>
            <td colSpan={2} className="py-1.5 px-1" style={{ border: '1px solid #0f172a' }}>
              <div dir="rtl">حالة اجهزة التسجيل</div>
              <div>RECORDER SAFE &amp; CLEAN</div>
            </td>
          </tr>
          {/* Group 4 Values */}
          <tr style={{ backgroundColor: '#cfdcf0', fontSize: '13px', fontFamily: 'Times New Roman, serif' }} className="font-bold uppercase">
            <td className="py-1.5 px-1" style={{ border: '1px solid #0f172a' }}>{project.rack || '-'}</td>
            <td className="py-1.5 px-1" style={{ border: '1px solid #0f172a' }}>{project.recordingType || 'CONT'}</td>
            <td className="py-1.5 px-1" style={{ border: '1px solid #0f172a' }}>{project.brandSystem || '-'}</td>
            <td className="py-1.5 px-1" style={{ border: '1px solid #0f172a' }}>{project.brandCamera || '-'}</td>
            <td colSpan={2} className="py-1.5 px-1" style={{ border: '1px solid #0f172a' }}>{project.recorderSafeAndClean || 'YES'}</td>
          </tr>
        </tbody>
      </table>

      {/* Maintenance Data Double-Bordered Box */}
      <div className="mt-3 p-[2px]" style={{ border: '2px solid #0f172a', backgroundColor: '#cfdcf0' }}>
        <table className="w-full border-collapse text-center" style={{ border: '1.2px solid #0f172a', tableLayout: 'fixed' }}>
          <colgroup>
            <col style={{ width: '67%' }} />
            <col style={{ width: '33%' }} />
          </colgroup>
          <tbody>
            <tr style={{ backgroundColor: '#9fb8dc' }}>
              <td colSpan={2} className="py-1 font-bold" style={{ border: '1.2px solid #0f172a', fontSize: '12.5px' }}>
                Maintenance Data / <span dir="rtl">بيانات الصيانة</span>
              </td>
            </tr>
            <tr style={{ backgroundColor: '#c3d3ec' }}>
              <td className="py-1 font-bold" style={{ border: '1.2px solid #0f172a', fontSize: '13px' }}>
                COMMENTS / <span dir="rtl">الملاحظات</span>
              </td>
              <td className="py-1 font-bold" style={{ border: '1.2px solid #0f172a', fontSize: '12.5px' }}>
                Last Maintenance / <span dir="rtl">تاريخ اخر زيارة</span>
              </td>
            </tr>
            <tr style={{ backgroundColor: '#d2def2' }}>
              <td
                className="py-1.5 px-2 font-bold uppercase"
                style={{ border: '1.2px solid #0f172a', fontSize: '12px', fontFamily: 'Times New Roman, serif' }}
              >
                {project.maintenanceComments || '-'}
              </td>
              <td
                className="py-1.5 px-2 font-bold tabular-nums"
                style={{ border: '1.2px solid #0f172a', fontSize: '12px', fontFamily: 'Times New Roman, serif' }}
              >
                {project.lastMaintenanceDate || '-'}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* 90-Day Compliance Notice */}
      <div className="mt-2 mb-1.5 px-1 leading-snug text-[#0f172a]">
        <div className="flex items-start gap-1.5" style={{ fontSize: '10.8px', fontFamily: 'Arial, sans-serif' }}>
          <span className="mt-0.5 inline-block w-2.5 h-2.5 border border-black shrink-0" />
          <span>
            The service provider is required to keep 90 days of the cameras recording, and I CAM company must be notified when there is any change.
          </span>
        </div>
        <div
          dir="rtl"
          className="flex items-center justify-between gap-2 mt-1 relative"
          style={{ fontSize: '11.5px', fontFamily: 'Cairo, Arial, sans-serif' }}
        >
          <div className="flex items-center gap-1.5">
            <span className="inline-block w-2.5 h-2.5 border border-black shrink-0" />
            <span className="font-semibold">
              يلزم مزود الخدمة بالحفاظ علي 90 يوم من تسجيل الكاميرات ويجب اخطار شركة اي كام سيكيوريتي عند وجود اي تغير ( توقيع ) : ........................
            </span>
          </div>
          {company.showSignature && (
            <div className="absolute left-6 -top-1.5">
              <SignatureSvg company={company} width={88} />
            </div>
          )}
        </div>
      </div>

      {/* Inspection & Comments Table */}
      <table
        className="w-full border-collapse text-center"
        style={{ border: '1.2px solid #0f172a', tableLayout: 'fixed', fontSize: '12px' }}
      >
        <colgroup>
          <col style={{ width: '26%' }} />
          <col style={{ width: '25%' }} />
          <col style={{ width: '49%' }} />
        </colgroup>
        <tbody>
          <tr style={{ backgroundColor: '#9fb8dc' }}>
            <td colSpan={2} className="py-1 font-bold" style={{ border: '1px solid #0f172a', fontSize: '12.5px' }}>
              INSPECTION / <span dir="rtl">التفتيش</span>
            </td>
            <td className="py-1 font-bold" style={{ border: '1px solid #0f172a', fontSize: '12.5px' }}>
              COMMENTS / <span dir="rtl">الملاحظات</span>
            </td>
          </tr>
          <tr style={{ backgroundColor: '#cfdcf0' }}>
            <td className="py-1.5 font-bold" style={{ border: '1px solid #0f172a', fontFamily: 'Times New Roman, serif' }}>
              Inspector Name:
            </td>
            <td className="py-1.5 px-2 font-semibold" style={{ border: '1px solid #0f172a' }}>
              {project.inspectorName}
            </td>
            <td
              rowSpan={4}
              className="p-2 text-left align-top text-xs"
              style={{ border: '1px solid #0f172a', backgroundColor: '#c3d3ec' }}
            >
              {project.inspectorComments}
            </td>
          </tr>
          <tr style={{ backgroundColor: '#cfdcf0' }}>
            <td className="py-1.5 font-bold" style={{ border: '1px solid #0f172a', fontFamily: 'Times New Roman, serif' }}>
              Inspector Signature:
            </td>
            <td className="py-1.5 px-2" style={{ border: '1px solid #0f172a' }} />
          </tr>
          <tr style={{ backgroundColor: '#cfdcf0' }}>
            <td className="py-1.5 font-bold" style={{ border: '1px solid #0f172a', fontFamily: 'Times New Roman, serif' }}>
              DATE / TIME:
            </td>
            <td className="py-1.5 px-2 tabular-nums" style={{ border: '1px solid #0f172a' }}>
              {project.inspectionDateTime}
            </td>
          </tr>
          <tr style={{ backgroundColor: '#cfdcf0' }}>
            <td className="py-1.5 font-bold" style={{ border: '1px solid #0f172a', fontSize: '11.5px', fontFamily: 'Times New Roman, serif' }}>
              STICKER/BOARD NUMBER:
            </td>
            <td className="py-1.5 px-2 font-bold tabular-nums" style={{ border: '1px solid #0f172a', fontFamily: 'Times New Roman, serif' }}>
              {project.stickerNumber || '-'}
            </td>
          </tr>
        </tbody>
      </table>

      {/* Login Data Box with Stamp Overlay */}
      <div className="relative mt-4">
        <div className="p-[2px]" style={{ border: '2px solid #0f172a', backgroundColor: '#cfdcf0' }}>
          <table className="w-full border-collapse text-center" style={{ border: '1.2px solid #0f172a', tableLayout: 'fixed' }}>
            <colgroup>
              <col style={{ width: '25%' }} />
              <col style={{ width: '43%' }} />
              <col style={{ width: '7%' }} />
              <col style={{ width: '25%' }} />
            </colgroup>
            <tbody>
              <tr style={{ backgroundColor: '#9fb8dc' }}>
                <td colSpan={4} className="py-1 font-bold" style={{ border: '1.2px solid #0f172a', fontSize: '12.5px' }}>
                  LOGIN DATA / <span dir="rtl">بيانات الدخول</span>
                </td>
              </tr>
              <tr style={{ backgroundColor: '#c3d3ec' }}>
                <td className="py-2 font-bold" style={{ border: '1.2px solid #0f172a', fontSize: '13.5px', fontFamily: 'Times New Roman, serif' }}>
                  ID
                </td>
                <td className="py-2 font-bold" style={{ border: '1.2px solid #0f172a', fontSize: '14px', fontFamily: 'Times New Roman, serif' }}>
                  {project.loginId || 'admin'}
                </td>
                <td className="py-1.5" style={{ border: '1.2px solid #0f172a' }}>
                  <div className="mx-auto w-6 h-6 rounded-[3px] border border-slate-700 bg-[#d8e3f4] flex items-center justify-center font-bold text-emerald-700 text-sm">
                    {project.approvalStatus === 'APPROVED' ? '✓' : ''}
                  </div>
                </td>
                <td
                  className="py-2 font-bold tracking-wide"
                  style={{ border: '1.2px solid #0f172a', color: '#2b6a44', fontSize: '13.5px', fontFamily: 'Times New Roman, serif' }}
                >
                  APPROVED
                </td>
              </tr>
              <tr style={{ backgroundColor: '#c3d3ec' }}>
                <td className="py-2 font-bold" style={{ border: '1.2px solid #0f172a', fontSize: '13.5px', fontFamily: 'Times New Roman, serif' }}>
                  PASS
                </td>
                <td className="py-2 font-bold" style={{ border: '1.2px solid #0f172a', fontSize: '14px', fontFamily: 'Times New Roman, serif' }}>
                  {project.loginPass || '-'}
                </td>
                <td className="py-1.5" style={{ border: '1.2px solid #0f172a' }}>
                  <div className="mx-auto w-6 h-6 rounded-[3px] border border-slate-700 bg-[#d8e3f4] flex items-center justify-center font-bold text-red-700 text-sm">
                    {project.approvalStatus === 'NOT_APPROVED' ? '✓' : ''}
                  </div>
                </td>
                <td
                  className="py-2 font-bold tracking-wide"
                  style={{ border: '1.2px solid #0f172a', color: '#c81e1e', fontSize: '13.5px', fontFamily: 'Times New Roman, serif' }}
                >
                  NOT APPROVED
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Blue circular company stamp positioned exactly over bottom-left of Login Data box */}
        {company.showStamp && (
          <div className="absolute left-[185px] top-[14px] pointer-events-none">
            <CompanyStampSvg company={company} size={136} />
          </div>
        )}
      </div>

      {/* Official I CAM Umm Al Quwain Footer */}
      <div
        className="mt-5 text-center leading-snug text-[#111827]"
        style={{ fontFamily: 'Times New Roman, Georgia, serif' }}
      >
        <div className="italic font-semibold" style={{ fontSize: '16px' }}>
          {company.footerLine1}
        </div>
        <div className="font-medium mt-0.5" style={{ fontSize: '13.5px' }}>
          {company.footerLine2}
        </div>
        <div className="font-medium" style={{ fontSize: '13px' }}>
          {company.footerLine3}
        </div>
      </div>
    </div>
  );
};
