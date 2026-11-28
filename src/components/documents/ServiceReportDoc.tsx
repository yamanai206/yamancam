import React from 'react';
import { CompanySettings, ProjectData } from '../../types/project';
import { computeCameraStats } from '../../utils/calculations';
import { CompanyStampSvg, SignatureSvg } from './DocumentAssets';

interface Props {
  project: ProjectData;
  company: CompanySettings;
  sheetRef?: React.Ref<HTMLDivElement>;
}

export const ServiceReportDoc: React.FC<Props> = ({ project, company, sheetRef }) => {
  const stats = computeCameraStats(project.cameras);
  const sr = project.serviceReport;

  return (
    <div
      ref={sheetRef}
      dir="ltr"
      className="a4-portrait-sheet mx-auto bg-white shadow-md select-text relative flex flex-col justify-center"
      style={{
        padding: '72px 62px',
        color: '#0f172a',
        fontFamily: 'Calibri, Arial, sans-serif',
      }}
    >
      <div className="relative w-full">
        <table
          className="w-full border-collapse"
          style={{
            border: '2.2px solid #000000',
            tableLayout: 'fixed',
            fontSize: '13px',
          }}
        >
          <colgroup>
            <col style={{ width: '51%' }} />
            <col style={{ width: '7%' }} />
            <col style={{ width: '42%' }} />
          </colgroup>
          <tbody>
            {/* Title Row */}
            <tr>
              <td
                colSpan={3}
                className="py-5 text-center font-bold tracking-wide"
                style={{ border: '1.2px solid #000000', fontSize: '14.5px' }}
              >
                SERVICE REPORT
              </td>
            </tr>

            {/* Integrator Name & Date */}
            <tr>
              <td
                colSpan={2}
                className="py-2.5 px-2 font-bold uppercase leading-snug"
                style={{ border: '1.2px solid #000000', fontSize: '12.5px' }}
              >
                INTEGRATOR NAME : {company.integratorFullEnglishName || 'INTERNATIONAL FIRE PROTECTION SYSTEM LLC'}
              </td>
              <td
                className="py-2.5 px-2 font-bold tabular-nums"
                style={{ border: '1.2px solid #000000', fontSize: '12.5px' }}
              >
                DATE :{project.reportDate || '--/--/----'}
              </td>
            </tr>

            {/* Project Name & Location */}
            <tr>
              <td
                colSpan={2}
                className="py-2.5 px-2 font-bold uppercase"
                style={{ border: '1.2px solid #000000', fontSize: '13px' }}
              >
                PROJECT NAME : {project.facilityName || '-'}
              </td>
              <td
                className="py-2.5 px-2 font-bold uppercase"
                style={{ border: '1.2px solid #000000', fontSize: '13px' }}
              >
                LOCATION: {project.area || '-'}
              </td>
            </tr>

            {/* Checklist / Comments Header */}
            <tr>
              <td
                colSpan={2}
                className="py-2.5 text-center font-bold"
                style={{ border: '1.2px solid #000000', fontSize: '13px' }}
              >
                CHECKLIST:
              </td>
              <td
                className="py-2.5 text-center font-bold"
                style={{ border: '1.2px solid #000000', fontSize: '13px' }}
              >
                COMMENTS:
              </td>
            </tr>

            {/* 1. NO. OF CAMERA */}
            <tr style={{ height: '46px' }}>
              <td className="px-2 font-bold" style={{ border: '1.2px solid #000000' }}>
                NO. OF CAMERA
              </td>
              <td className="text-center font-bold tabular-nums" style={{ border: '1.2px solid #000000' }}>
                {stats.total}
              </td>
              <td className="px-3 text-center font-medium" style={{ border: '1.2px solid #000000', fontSize: '14px' }}>
                {sr.noOfCameraComment}
              </td>
            </tr>

            {/* 2. NEW CAMERA INSTALLATION */}
            <tr style={{ height: '48px' }}>
              <td className="px-2 font-bold" style={{ border: '1.2px solid #000000' }}>
                NEW CAMERA INSTALLATION
              </td>
              <td className="text-center font-semibold tabular-nums" style={{ border: '1.2px solid #000000' }}>
                {sr.newCameraCount || '-'}
              </td>
              <td className="px-3 text-center font-medium" style={{ border: '1.2px solid #000000', fontSize: '15px' }}>
                {sr.newCameraComment}
              </td>
            </tr>

            {/* 3. REPLACEMENT IN CAMERAS */}
            <tr style={{ height: '62px' }}>
              <td className="px-2 font-bold" style={{ border: '1.2px solid #000000' }}>
                REPLACEMENT IN CAMERAS
              </td>
              <td className="text-center font-semibold tabular-nums" style={{ border: '1.2px solid #000000' }}>
                {sr.replacementCameraCount || '-'}
              </td>
              <td className="px-3 text-center font-medium" style={{ border: '1.2px solid #000000', fontSize: '14px' }}>
                {sr.replacementCameraComment}
              </td>
            </tr>

            {/* 4. REPLACEMENT IN CABLING */}
            <tr style={{ height: '56px' }}>
              <td className="px-2 font-bold" style={{ border: '1.2px solid #000000' }}>
                REPLACEMENT IN CABLING
              </td>
              <td className="text-center font-semibold tabular-nums" style={{ border: '1.2px solid #000000' }}>
                {sr.replacementCablingCount || '-'}
              </td>
              <td className="px-3 text-center font-medium" style={{ border: '1.2px solid #000000', fontSize: '14px' }}>
                {sr.replacementCablingComment}
              </td>
            </tr>

            {/* 5. HDD NEW */}
            <tr style={{ height: '46px' }}>
              <td className="px-2 font-bold" style={{ border: '1.2px solid #000000' }}>
                HDD NEW
              </td>
              <td className="text-center font-semibold tabular-nums" style={{ border: '1.2px solid #000000' }}>
                {sr.hddNewCount || '-'}
              </td>
              <td className="px-3 text-center font-medium" style={{ border: '1.2px solid #000000', fontSize: '14px' }}>
                {sr.hddNewComment}
              </td>
            </tr>

            {/* 6. HDD REPLACEMENT */}
            <tr style={{ height: '54px' }}>
              <td className="px-2 font-bold" style={{ border: '1.2px solid #000000' }}>
                HDD REPLACEMENT
              </td>
              <td className="text-center font-semibold tabular-nums" style={{ border: '1.2px solid #000000' }}>
                {sr.hddReplacementCount || '-'}
              </td>
              <td className="px-3 text-center font-medium" style={{ border: '1.2px solid #000000', fontSize: '16px' }}>
                {sr.hddReplacementComment}
              </td>
            </tr>

            {/* 7. NEW DVR / NVR */}
            <tr style={{ height: '54px' }}>
              <td className="px-2 font-bold" style={{ border: '1.2px solid #000000' }}>
                <div className="flex items-center gap-5">
                  <span>NEW</span>
                  <span className="inline-flex items-center gap-2 ml-4">
                    <span>DVR</span>
                    <span className="inline-flex items-center justify-center w-11 h-6 rounded-[4px] border border-slate-500 text-xs">
                      {sr.newRecorderDvr ? '✓' : ''}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-2">
                    <span>NVR</span>
                    <span className="inline-flex items-center justify-center w-11 h-6 rounded-[4px] border border-slate-500 text-xs">
                      {sr.newRecorderNvr ? '✓' : ''}
                    </span>
                  </span>
                </div>
              </td>
              <td className="text-center font-semibold tabular-nums" style={{ border: '1.2px solid #000000' }}>
                {sr.newRecorderCount || '-'}
              </td>
              <td className="px-3 text-center font-medium" style={{ border: '1.2px solid #000000', fontSize: '14px' }}>
                {sr.newRecorderComment}
              </td>
            </tr>

            {/* Bottom Signature Row */}
            <tr style={{ height: '64px' }}>
              <td colSpan={3} className="relative px-4" style={{ border: '1.2px solid #000000' }}>
                {company.showSignature && (
                  <div className="absolute right-6 bottom-5">
                    <SignatureSvg company={company} width={115} />
                  </div>
                )}
              </td>
            </tr>
          </tbody>
        </table>

        {/* Circular Stamp Overlapping Bottom-Right Corner exactly as in official PDF */}
        {company.showStamp && (
          <div className="absolute right-[24px] -bottom-[68px]">
            <CompanyStampSvg company={company} size={136} />
          </div>
        )}
      </div>
    </div>
  );
};
