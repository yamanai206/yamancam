import React from 'react';
import { CameraFormType, CompanySettings, FloorPlanSheet, ProjectData } from '../../types/project';
import { LEGEND_DEFINITIONS } from '../../data/defaultProject';
import { CameraLegendSymbolSvg, CompanyLogoSvg, CompanyStampSvg, ICamLogoSvg } from './DocumentAssets';
import { FloorPlanCanvasSvg } from './FloorPlanCanvasSvg';

interface Props {
  project: ProjectData;
  company: CompanySettings;
  sheets?: FloorPlanSheet[];
  registerPageRef?: (index: number, el: HTMLDivElement | null) => void;
}

export function getFloorLegendCounts(sheet: FloorPlanSheet): Record<CameraFormType, number> {
  const counts: Record<CameraFormType, number> = {
    WDR_DOME_4MP: 0,
    WDR_DOME_4MP_VF: 0,
    DOME_2MP: 0,
    WDR_BULLET_4MP: 0,
    WDR_BULLET_4MP_VF: 0,
    BULLET_2MP: 0,
    BULLET_4MP: 0,
    BULLET_COLORVU_4MP: 0,
    DOME_4MP: 0,
  };

  for (const cam of sheet.cameras) {
    if (cam.type !== 'SYSTEM' && cam.type in counts) {
      counts[cam.type as CameraFormType] += 1;
    }
  }

  if (sheet.manualLegendOverrides) {
    for (const [k, v] of Object.entries(sheet.manualLegendOverrides)) {
      if (typeof v === 'number' && !isNaN(v)) {
        counts[k as CameraFormType] = v;
      }
    }
  }

  return counts;
}

export const DrawingSheetDoc: React.FC<Props> = ({
  project,
  company,
  sheets,
  registerPageRef,
}) => {
  const activeSheets = sheets || project.floorPlans;

  return (
    <div className="flex flex-col items-center gap-6">
      {activeSheets.map((sheet, idx) => {
        const legendCounts = getFloorLegendCounts(sheet);

        return (
          <div
            key={sheet.id}
            ref={(el) => registerPageRef?.(idx, el)}
            dir="ltr"
            className="a4-landscape-sheet mx-auto bg-white shadow-md print-page-break select-none relative"
            style={{ padding: '18px 20px', color: '#0f172a' }}
          >
            {/* Outer CAD Double Border */}
            <div
              className="w-full h-full flex p-[5px]"
              style={{ border: '1.5px solid #0f172a' }}
            >
              {/* Main Left Drawing Canvas */}
              <div
                className="flex-1 h-full relative overflow-hidden mr-2"
                style={{ border: '1.2px solid #0f172a' }}
              >
                {/* Unified Vector CAD Floor Plan + Background Image + CCTV Cameras */}
                <div className="w-full h-full">
                  {sheet.imageDataUrl || (sheet.elements && sheet.elements.length > 0) || sheet.cameras.length > 0 ? (
                    <FloorPlanCanvasSvg sheet={sheet} showGrid={false} interactive={false} />
                  ) : (
                    <div
                      className="w-full h-full flex flex-col items-center justify-center"
                      style={{
                        backgroundImage:
                          'linear-gradient(to right, rgba(148,163,184,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(148,163,184,0.14) 1px, transparent 1px)',
                        backgroundSize: '28px 28px',
                      }}
                    >
                      <div className="border border-dashed border-slate-300 bg-white/85 px-6 py-3 text-center">
                        <div className="text-sm font-bold text-slate-500 uppercase tracking-wider">
                          {sheet.floorTitle} — FLOOR PLAN AREA
                        </div>
                        <div className="text-xs text-slate-400 mt-1">
                          ارسم الجدران والأبواب والدرج أو ارفع صورة المخطط من قسم «المخططات»
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Bottom-Center Floor & Project Label */}
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 text-center bg-white/90 px-4 py-1">
                  <div className="font-bold uppercase tracking-wide text-slate-950" style={{ fontSize: '17px' }}>
                    {sheet.floorTitle || 'GROUND FLOOR'}
                  </div>
                  <div className="font-bold uppercase text-slate-900" style={{ fontSize: '13.5px' }}>
                    {project.facilityName || '-'}
                  </div>
                </div>

                {/* Bottom-Left Integrator Mark + Stamp */}
                <div className="absolute bottom-3 left-5 flex items-end gap-6">
                  <div className="flex items-center gap-1.5 border-b-2 border-slate-900 pb-0.5 px-2">
                    <CompanyLogoSvg company={company} compact />
                  </div>
                </div>

                {company.showStamp && (
                  <div className="absolute bottom-1 left-[150px] pointer-events-none">
                    <CompanyStampSvg company={company} size={108} />
                  </div>
                )}
              </div>

              {/* Right-Side Official CAD Title Block (Exact Layout) */}
              <div
                className="w-[156px] shrink-0 h-full flex flex-col justify-between bg-white"
                style={{ border: '1.2px solid #0f172a' }}
              >
                {/* 1. LEGEND Section */}
                <div>
                  <div
                    className="text-center font-bold py-1 tracking-wide"
                    style={{ borderBottom: '1.2px solid #0f172a', fontSize: '15px', fontFamily: 'Times New Roman, serif' }}
                  >
                    LEGEND:
                  </div>
                  <table className="w-full border-collapse" style={{ tableLayout: 'fixed', fontSize: '7.4px' }}>
                    <colgroup>
                      <col style={{ width: '24%' }} />
                      <col style={{ width: '58%' }} />
                      <col style={{ width: '18%' }} />
                    </colgroup>
                    <tbody>
                      {LEGEND_DEFINITIONS.map((item) => {
                        const count = legendCounts[item.type];
                        return (
                          <tr key={item.type} style={{ height: '24px' }}>
                            <td
                              className="text-center align-middle p-0.5"
                              style={{ borderBottom: '1px solid #0f172a', borderRight: '1px solid #0f172a' }}
                            >
                              <div className="flex items-center justify-center">
                                <CameraLegendSymbolSvg type={item.type} size={18} />
                              </div>
                            </td>
                            <td
                              className="px-1 font-bold leading-tight text-slate-950"
                              style={{ borderBottom: '1px solid #0f172a', borderRight: '1px solid #0f172a' }}
                            >
                              {item.label}
                            </td>
                            <td
                              className="text-center font-bold tabular-nums text-slate-950"
                              style={{ borderBottom: '1px solid #0f172a', fontSize: '11px' }}
                            >
                              {count > 0 ? count : ''}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* 2. Integrator Company Box */}
                <div style={{ borderTop: '1.2px solid #0f172a' }} className="p-1.5 flex-1 flex flex-col justify-between">
                  <div className="flex items-start justify-between text-[7.2px] font-bold leading-tight">
                    <div>
                      <div>INTEGRATOR</div>
                      <div>COMPANY:</div>
                    </div>
                    <div dir="rtl" className="text-[8.5px]">
                      الشركة المنفذة:
                    </div>
                  </div>
                  <div className="my-auto py-1 flex items-center justify-center">
                    <CompanyLogoSvg company={company} />
                  </div>
                </div>

                {/* 3. Project Name Box */}
                <div
                  style={{ borderTop: '1.2px solid #0f172a', minHeight: '74px' }}
                  className="p-1.5 flex flex-col"
                >
                  <div className="flex items-center justify-between text-[7.5px] font-bold">
                    <span>PROJECT :</span>
                    <span dir="rtl" className="text-[9px]">المشروع :</span>
                  </div>
                  <div className="my-auto text-center font-extrabold uppercase leading-snug text-slate-950 px-1" style={{ fontSize: '12px' }}>
                    {project.facilityName || '-'}
                  </div>
                </div>

                {/* 4. I CAM Security & Safety Consultancy Box */}
                <div style={{ borderTop: '1.2px solid #0f172a' }} className="p-1.5">
                  <div className="text-[7.3px] font-bold leading-tight mb-1 text-slate-950">
                    {company.consultantName || 'I CAM SECURITY & SAFETY CONSULTANCY LLC :'}
                  </div>
                  <ICamLogoSvg />
                </div>

                {/* 5. Bottom CAD Signoff Grid */}
                <div style={{ borderTop: '1.2px solid #0f172a' }}>
                  <div className="grid grid-cols-3 text-[7.5px] font-bold" style={{ borderBottom: '1px solid #0f172a' }}>
                    <div className="p-1" style={{ borderRight: '1px solid #0f172a' }}>
                      <div>SCALE:</div>
                      <div className="text-[8px] font-semibold text-center mt-0.5">{sheet.scale || 'NTS'}</div>
                    </div>
                    <div className="col-span-2 p-1 flex items-center justify-center tabular-nums" style={{ fontSize: '9px' }}>
                      Date: {sheet.drawingDate || project.reportDate}
                    </div>
                  </div>
                  <div className="grid grid-cols-3 text-[6.8px] font-bold text-center">
                    <div className="py-1" style={{ borderRight: '1px solid #0f172a', borderBottom: '1px solid #0f172a' }}>DRAWING:</div>
                    <div className="py-1" style={{ borderRight: '1px solid #0f172a', borderBottom: '1px solid #0f172a' }}>CHECKED:</div>
                    <div className="py-1" style={{ borderBottom: '1px solid #0f172a' }}>REVIEWED:</div>
                    <div
                      className="h-5"
                      style={{
                        borderRight: '1px solid #0f172a',
                        backgroundImage: 'repeating-linear-gradient(-45deg, transparent, transparent 4px, #334155 4px, #334155 5px)',
                      }}
                    />
                    <div
                      className="h-5"
                      style={{
                        borderRight: '1px solid #0f172a',
                        backgroundImage: 'repeating-linear-gradient(-45deg, transparent, transparent 4px, #334155 4px, #334155 5px)',
                      }}
                    />
                    <div
                      className="h-5"
                      style={{
                        backgroundImage: 'repeating-linear-gradient(-45deg, transparent, transparent 4px, #334155 4px, #334155 5px)',
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
