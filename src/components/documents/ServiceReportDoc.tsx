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
  const stats = computeCameraStats(project.cameras || []);
  const sr = project.serviceReport || {
    noOfCameraComment: '-', newCameraCount: '-', newCameraComment: '-',
    replacementCameraCount: '-', replacementCameraComment: '-', replacementCablingCount: '-', replacementCablingComment: '-',
    hddNewCount: '-', hddNewComment: '-', hddReplacementCount: '-', hddReplacementComment: '-',
    newRecorderDvr: false, newRecorderNvr: false, newRecorderCount: '-', newRecorderComment: '-'
  };

  return (
    <div
      ref={sheetRef}
      dir="ltr"
      className="a4-portrait-sheet mx-auto bg-white shadow-md select-text relative flex flex-col"
      style={{ padding: '40px 40px', color: '#0f172a', fontFamily: 'Calibri, Arial, sans-serif' }}
    >
      <div className="relative w-full">
        <table className="w-full border-collapse" style={{ border: '2.2px solid #000000', tableLayout: 'fixed', fontSize: '12px', boxSizing: 'border-box' }}>
          <colgroup>
            <col style={{ width: '55%' }} />
            <col style={{ width: '8%' }} />
            <col style={{ width: '37%' }} />
          </colgroup>
          <tbody>
            <tr>
              <td colSpan={3} className="py-4 text-center font-bold tracking-wide" style={{ border: '1.2px solid #000000', fontSize: '15px' }}>SERVICE REPORT</td>
            </tr>
            <tr>
              <td colSpan={2} className="py-2.5 px-2 font-bold uppercase leading-snug break-words" style={{ border: '1.2px solid #000000', fontSize: '12px' }}>
                INTEGRATOR NAME : {company.integratorFullEnglishName || 'INTERNATIONAL FIRE PROTECTION SYSTEM LLC'}
              </td>
              <td className="py-2.5 px-2 font-bold tabular-nums break-words" style={{ border: '1.2px solid #000000', fontSize: '12px' }}>
                DATE :{project.reportDate || '--/--/----'}
              </td>
            </tr>
            <tr>
              <td colSpan={2} className="py-2.5 px-2 font-bold uppercase break-words" style={{ border: '1.2px solid #000000', fontSize: '12px' }}>
                PROJECT NAME : {project.facilityName || '-'}
              </td>
              <td className="py-2.5 px-2 font-bold uppercase break-words" style={{ border: '1.2px solid #000000', fontSize: '12px' }}>
                LOCATION: {project.area || '-'}
              </td>
            </tr>
            <tr>
              <td colSpan={2} className="py-2 text-center font-bold" style={{ border: '1.2px solid #000000', fontSize: '13px' }}>CHECKLIST:</td>
              <td className="py-2 text-center font-bold" style={{ border: '1.2px solid #000000', fontSize: '13px' }}>COMMENTS:</td>
            </tr>
            <tr style={{ height: '46px' }}>
              <td className="px-2 font-bold break-words" style={{ border: '1.2px solid #000000' }}>NO. OF CAMERA</td>
              <td className="text-center font-bold tabular-nums" style={{ border: '1.2px solid #000000' }}>{stats.total}</td>
              <td className="px-3 text-center font-medium break-words" style={{ border: '1.2px solid #000000', fontSize: '13px' }}>{sr.noOfCameraComment}</td>
            </tr>
            <tr style={{ height: '48px' }}>
              <td className="px-2 font-bold break-words" style={{ border: '1.2px solid #000000' }}>NEW CAMERA INSTALLATION</td>
              <td className="text-center font-semibold tabular-nums" style={{ border: '1.2px solid #000000' }}>{sr.newCameraCount || '-'}</td>
              <td className="px-3 text-center font-medium break-words" style={{ border: '1.2px solid #000000', fontSize: '13px' }}>{sr.newCameraComment}</td>
            </tr>
            <tr style={{ height: '62px' }}>
              <td className="px-2 font-bold break-words" style={{ border: '1.2px solid #000000' }}>REPLACEMENT IN CAMERAS</td>
              <td className="text-center font-semibold tabular-nums" style={{ border: '1.2px solid #000000' }}>{sr.replacementCameraCount || '-'}</td>
              <td className="px-3 text-center font-medium break-words" style={{ border: '1.2px solid #000000', fontSize: '13px' }}>{sr.replacementCameraComment}</td>
            </tr>
            <tr style={{ height: '56px' }}>
              <td className="px-2 font-bold break-words" style={{ border: '1.2px solid #000000' }}>REPLACEMENT IN CABLING</td>
              <td className="text-center font-semibold tabular-nums" style={{ border: '1.2px solid #000000' }}>{sr.replacementCablingCount || '-'}</td>
              <td className="px-3 text-center font-medium break-words" style={{ border: '1.2px solid #000000', fontSize: '13px' }}>{sr.replacementCablingComment}</td>
            </tr>
            <tr style={{ height: '46px' }}>
              <td className="px-2 font-bold break-words" style={{ border: '1.2px solid #000000' }}>HDD NEW</td>
              <td className="text-center font-semibold tabular-nums" style={{ border: '1.2px solid #000000' }}>{sr.hddNewCount || '-'}</td>
              <td className="px-3 text-center font-medium break-words" style={{ border: '1.2px solid #000000', fontSize: '13px' }}>{sr.hddNewComment}</td>
            </tr>
            <tr style={{ height: '54px' }}>
              <td className="px-2 font-bold break-words" style={{ border: '1.2px solid #000000' }}>HDD REPLACEMENT</td>
              <td className="text-center font-semibold tabular-nums" style={{ border: '1.2px solid #000000' }}>{sr.hddReplacementCount || '-'}</td>
              <td className="px-3 text-center font-medium break-words" style={{ border: '1.2px solid #000000', fontSize: '13px' }}>{sr.hddReplacementComment}</td>
            </tr>
            <tr style={{ height: '54px' }}>
              <td className="px-2 font-bold" style={{ border: '1.2px solid #000000' }}>
                <div className="flex items-center gap-3">
                  <span>NEW</span>
                  <span className="inline-flex items-center gap-1.5 ml-2">
                    <span>DVR</span>
                    <span className="inline-flex items-center justify-center w-8 h-5 border-2 border-slate-700 text-xs font-bold bg-slate-100">
                      {sr.newRecorderDvr ? '✓' : ''}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span>NVR</span>
                    <span className="inline-flex items-center justify-center w-8 h-5 border-2 border-slate-700 text-xs font-bold bg-slate-100">
                      {sr.newRecorderNvr ? '✓' : ''}
                    </span>
                  </span>
                </div>
              </td>
              <td className="text-center font-semibold tabular-nums" style={{ border: '1.2px solid #000000' }}>{sr.newRecorderCount || '-'}</td>
              <td className="px-3 text-center font-medium break-words" style={{ border: '1.2px solid #000000', fontSize: '13px' }}>{sr.newRecorderComment}</td>
            </tr>
            <tr style={{ height: '64px' }}>
              <td colSpan={3} className="relative px-4" style={{ border: '1.2px solid #000000' }}>
                {company.showSignature && <div className="absolute right-6 bottom-5"><SignatureSvg company={company} width={115} /></div>}
              </td>
            </tr>
          </tbody>
        </table>
        {company.showStamp && (
          <div className="absolute right-[24px] -bottom-[68px]"><CompanyStampSvg company={company} size={136} /></div>
        )}
      </div>
    </div>
  );
};