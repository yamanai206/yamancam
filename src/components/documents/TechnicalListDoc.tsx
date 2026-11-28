import React from 'react';
import { CameraItem, CompanySettings, ProjectData } from '../../types/project';
import { computeCameraStats } from '../../utils/calculations';
import { CompanyStampSvg } from './DocumentAssets';

interface Props {
  project: ProjectData;
  company: CompanySettings;
  registerPageRef?: (index: number, el: HTMLDivElement | null) => void;
}

const CAMERAS_PER_PAGE = 48;

export const TechnicalListDoc: React.FC<Props> = ({ project, company, registerPageRef }) => {
  const stats = computeCameraStats(project.cameras);

  // Split cameras into pages of 48 so huge buildings paginate cleanly without clipping
  const cameraChunks: Array<{ startIndex: number; items: CameraItem[] }> = [];
  if (project.cameras.length === 0) {
    cameraChunks.push({ startIndex: 0, items: [] });
  } else {
    for (let i = 0; i < project.cameras.length; i += CAMERAS_PER_PAGE) {
      cameraChunks.push({
        startIndex: i,
        items: project.cameras.slice(i, i + CAMERAS_PER_PAGE),
      });
    }
  }

  const hasDvr = project.recorders.some((r) => r.type === 'DVR');
  const hasNvr = project.recorders.some((r) => r.type === 'NVR');
  const hasVms = project.recorders.some((r) => r.type === 'VMS');

  const isAnalog = project.cameraTechType === 'Analog';
  const isAhd = project.cameraTechType === 'AHD/SDI/CVI/TVL';

  return (
    <div className="flex flex-col items-center gap-6">
      {/* Camera List Pages */}
      {cameraChunks.map((chunk, pageIdx) => {
        const isLastCamPage = pageIdx === cameraChunks.length - 1;
        const rowFontSize = chunk.items.length > 40 ? '10.2px' : '11.2px';
        const rowLineHeight = chunk.items.length > 40 ? '15.2px' : '17px';

        return (
          <div
            key={`tech-cam-${pageIdx}`}
            ref={(el) => registerPageRef?.(pageIdx, el)}
            dir="ltr"
            className="a4-portrait-sheet mx-auto bg-white shadow-md print-page-break select-text"
            style={{
              padding: '38px 46px 36px 46px',
              color: '#0f172a',
              fontFamily: 'Calibri, Arial, sans-serif',
            }}
          >
            {/* Title */}
            <div className="text-center font-bold tracking-wide mb-7" style={{ fontSize: '20px' }}>
              TECHNICAL DETAILS
            </div>

            {/* Facility Info Header */}
            <div className="flex items-center justify-between px-4 mb-3.5" style={{ fontSize: '15.5px' }}>
              <div className="font-bold">
                Facility Name: <span className="uppercase">{project.facilityName || '-'}</span>
              </div>
              <div className="font-bold tabular-nums">
                DATE: {project.reportDate || '--/--/----'}
              </div>
            </div>

            {/* Facility Tier Checkboxes */}
            <div className="flex items-center gap-16 px-4 mb-4" style={{ fontSize: '15px' }}>
              <div className="font-bold">Facility Type:</div>
              <div className="flex items-center gap-2 font-semibold">
                <span className="inline-flex items-center justify-center w-4 h-4 border-[1.5px] border-black text-xs font-bold leading-none">
                  {project.facilityTier === 'Basic' ? '✕' : ''}
                </span>
                <span>Basic</span>
              </div>
              <div className="flex items-center gap-2 font-semibold">
                <span className="inline-flex items-center justify-center w-4 h-4 border-[1.5px] border-black text-xs font-bold leading-none">
                  {project.facilityTier === 'Advance' ? '✕' : ''}
                </span>
                <span>Advance</span>
              </div>
            </div>

            {/* Camera Bullet */}
            <div className="px-8 mb-3 font-semibold" style={{ fontSize: '15px' }}>
              • &nbsp;<span className="underline">Camera:</span>
              {cameraChunks.length > 1 && (
                <span className="text-xs text-slate-500 font-normal ml-2">
                  (Page {pageIdx + 1} of {cameraChunks.length})
                </span>
              )}
            </div>

            {/* Double-Bordered Camera Table */}
            <div className="p-[2px]" style={{ border: '2.5px solid #000000' }}>
              <table className="w-full border-collapse" style={{ border: '1.2px solid #000000', tableLayout: 'fixed' }}>
                <colgroup>
                  <col style={{ width: '17.5%' }} />
                  <col style={{ width: '14%' }} />
                  <col style={{ width: '17.5%' }} />
                  <col style={{ width: '51%' }} />
                </colgroup>
                <thead>
                  <tr className="text-center font-bold" style={{ fontSize: '16px' }}>
                    <th className="py-1.5" style={{ border: '1.2px solid #000000' }}>Camera Type</th>
                    <th className="py-1.5" style={{ border: '1.2px solid #000000' }}>No. Indoor</th>
                    <th className="py-1.5" style={{ border: '1.2px solid #000000' }}>No. Outdoor</th>
                    <th className="py-1.5" style={{ border: '1.2px solid #000000' }}>Specifications</th>
                  </tr>
                </thead>
                <tbody>
                  {/* Row 1: Analog / AHD */}
                  <tr>
                    <td className="px-1.5 py-1 font-bold leading-tight" style={{ border: '1.2px solid #000000', fontSize: '13px' }}>
                      <div className="flex items-center gap-1">
                        <span className="inline-flex items-center justify-center w-3.5 h-3.5 border border-black text-[10px]">
                          {isAnalog ? '✕' : ''}
                        </span>
                        <span>Analog</span>
                      </div>
                      <div className="flex items-center gap-1 mt-0.5 text-[11.5px]">
                        <span className="inline-flex items-center justify-center w-3.5 h-3.5 border border-black text-[10px]">
                          {isAhd ? '✕' : ''}
                        </span>
                        <span>AHD/SDI/CVI/TVL</span>
                      </div>
                    </td>
                    <td className="text-center font-semibold" style={{ border: '1.2px solid #000000' }} />
                    <td className="text-center font-semibold" style={{ border: '1.2px solid #000000' }} />
                    <td className="px-2 py-1" style={{ border: '1.2px solid #000000' }} />
                  </tr>

                  {/* Row 2: IP + Full Camera Specifications List */}
                  <tr style={{ height: '745px' }}>
                    <td
                      className="text-center align-middle font-semibold"
                      style={{ border: '1.2px solid #000000', fontSize: '14px' }}
                    >
                      {project.cameraTechType || 'IP'}
                    </td>
                    <td
                      className="text-center align-middle font-semibold tabular-nums"
                      style={{ border: '1.2px solid #000000', fontSize: '14px' }}
                    >
                      {stats.indoor}
                    </td>
                    <td
                      className="text-center align-middle font-semibold tabular-nums"
                      style={{ border: '1.2px solid #000000', fontSize: '14px' }}
                    >
                      {stats.outdoor}
                    </td>
                    <td
                      className="align-top px-2.5 py-1.5"
                      style={{ border: '1.2px solid #000000' }}
                    >
                      {chunk.items.length === 0 ? (
                        <div className="text-xs text-slate-400 text-center pt-10">
                          No cameras added yet
                        </div>
                      ) : (
                        <div className="w-full">
                          {chunk.items.map((cam, idx) => (
                            <div
                              key={cam.id}
                              className="grid items-baseline tabular-nums"
                              style={{
                                gridTemplateColumns: '26px 1fr 122px',
                                fontSize: rowFontSize,
                                lineHeight: rowLineHeight,
                              }}
                            >
                              <span className="font-bold text-black text-right pr-2">
                                {chunk.startIndex + idx + 1}
                              </span>
                              <span
                                className="font-semibold text-center truncate px-1"
                                style={{ color: '#2f5597' }}
                              >
                                {cam.model || '-'}
                              </span>
                              <span
                                className="font-semibold text-left font-mono tracking-tight"
                                style={{ color: '#2f5597', fontSize: chunk.items.length > 40 ? '9.6px' : '10.4px' }}
                              >
                                {cam.serialNumber || '-'}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>

                  {/* Footer TOTAL Row */}
                  <tr className="text-center font-bold" style={{ fontSize: '14px' }}>
                    <td className="py-1" style={{ border: '1.2px solid #000000' }}>TOTAL</td>
                    <td className="py-1 tabular-nums" style={{ border: '1.2px solid #000000' }}>
                      {isLastCamPage ? stats.indoor : ''}
                    </td>
                    <td className="py-1 tabular-nums" style={{ border: '1.2px solid #000000' }}>
                      {isLastCamPage ? stats.outdoor : ''}
                    </td>
                    <td className="py-1 tabular-nums" style={{ border: '1.2px solid #000000' }}>
                      {isLastCamPage ? stats.total : ''}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        );
      })}

      {/* Final Summary Page: Recorders, HDD, UPS, Credentials, Stamp */}
      <div
        ref={(el) => registerPageRef?.(cameraChunks.length, el)}
        dir="ltr"
        className="a4-portrait-sheet mx-auto bg-white shadow-md print-page-break select-text relative"
        style={{
          padding: '68px 54px 48px 54px',
          color: '#0f172a',
          fontFamily: 'Calibri, Arial, sans-serif',
        }}
      >
        {/* Camera Resolution Summary Bullet */}
        <div className="px-6 mb-7 font-semibold" style={{ fontSize: '15px' }}>
          • &nbsp;<span className="underline">CAMERAS</span> : ( {stats.resolutionBreakdownLine} )
        </div>

        {/* Recorder Bullet */}
        <div className="px-6 mb-3 font-semibold" style={{ fontSize: '15px' }}>
          • &nbsp;<span className="underline">Recorder:</span>
        </div>

        {/* Double-Bordered Recorder Table */}
        <div className="p-[2px] mb-7" style={{ border: '2.5px solid #000000' }}>
          <table className="w-full border-collapse" style={{ border: '1.2px solid #000000', tableLayout: 'fixed' }}>
            <colgroup>
              <col style={{ width: '28%' }} />
              <col style={{ width: '23%' }} />
              <col style={{ width: '49%' }} />
            </colgroup>
            <thead>
              <tr className="text-center font-bold" style={{ fontSize: '16px' }}>
                <th className="py-2" style={{ border: '1.2px solid #000000' }}>Type</th>
                <th className="py-2" style={{ border: '1.2px solid #000000' }}>Quantity</th>
                <th className="py-2" style={{ border: '1.2px solid #000000' }}>Serial Number</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="py-3 px-6 align-middle" style={{ border: '1.2px solid #000000', fontSize: '14.5px' }}>
                  <div className="flex items-center gap-6 mb-1.5">
                    <span className="inline-flex items-center justify-center w-4 h-4 border-[1.5px] border-black text-xs font-bold">
                      {hasDvr ? '✕' : ''}
                    </span>
                    <span>DVR</span>
                  </div>
                  <div className="flex items-center gap-6 mb-1.5">
                    <span className="inline-flex items-center justify-center w-4 h-4 border-[1.5px] border-black text-xs font-bold">
                      {hasNvr ? '✕' : ''}
                    </span>
                    <span>NVR</span>
                  </div>
                  <div className="flex items-center gap-6">
                    <span className="inline-flex items-center justify-center w-4 h-4 border-[1.5px] border-black text-xs font-bold">
                      {hasVms ? '✕' : ''}
                    </span>
                    <span>VMS</span>
                  </div>
                </td>
                <td
                  className="text-center align-middle font-semibold tabular-nums"
                  style={{ border: '1.2px solid #000000', fontSize: '15px' }}
                >
                  {project.recorders.length}
                </td>
                <td
                  className="py-2 px-3 align-middle leading-snug"
                  style={{ border: '1.2px solid #000000', fontSize: '13px' }}
                >
                  {project.recorders.length === 0 ? (
                    <div className="text-slate-400">-</div>
                  ) : (
                    project.recorders.map((rec) => (
                      <div key={rec.id} className="mb-1.5 last:mb-0">
                        <div className="font-semibold">
                          MODEL NO.: {rec.type} {rec.channels}: {rec.model || '-'}
                        </div>
                        <div className="font-mono text-[12.5px]">
                          SN.NO.: {rec.serialNumber || '-'}
                        </div>
                      </div>
                    ))
                  )}
                </td>
              </tr>
              <tr className="text-center font-semibold" style={{ fontSize: '14px' }}>
                <td className="py-1" style={{ border: '1.2px solid #000000' }}>TOTAL</td>
                <td className="py-1 tabular-nums" style={{ border: '1.2px solid #000000' }}>
                  {project.recorders.length}
                </td>
                <td className="py-1" style={{ border: '1.2px solid #000000' }} />
              </tr>
            </tbody>
          </table>
        </div>

        {/* Recorder Resolution */}
        <div className="px-6 mb-7 font-medium" style={{ fontSize: '15px' }}>
          • &nbsp;Recorder Resolution: <span className="tabular-nums font-semibold">{project.recorderResolution || '1080'}</span>
        </div>

        {/* HDD and Capacity */}
        <div className="px-6 mb-8" style={{ fontSize: '15px' }}>
          <div className="mb-3 font-medium">• &nbsp;HDD and Capacity:</div>
          <div className="pl-2 space-y-2.5">
            {project.hdds.map((hdd, idx) => (
              <div key={hdd.id} className="flex items-center gap-3 tabular-nums">
                <span className="w-14 font-medium">{idx === 0 ? 'NO.' : ''}</span>
                <span className="inline-flex items-center justify-center w-16 h-6 border border-black font-semibold">
                  {hdd.quantity}
                </span>
                <span>- Capacity</span>
                <span className="inline-flex items-center justify-center w-14 h-6 border border-black font-semibold">
                  {hdd.capacityTb} TB
                </span>
                <span className="font-semibold">= {hdd.quantity * hdd.capacityTb} TB</span>
              </div>
            ))}
          </div>
        </div>

        {/* UPS Section */}
        <div className="px-8 mb-10" style={{ fontSize: '15px' }}>
          <div className="mb-3 font-medium">UPS:</div>
          <div className="flex items-center gap-3 mb-5 tabular-nums">
            <span>NO.</span>
            <span className="inline-flex items-center justify-center w-14 h-6 border border-black font-semibold">
              {project.ups.quantity || 0}
            </span>
          </div>
          <div className="pl-8 space-y-1.5" style={{ fontSize: '16px' }}>
            <div>MODEL : <span className="font-semibold">{project.ups.model || '-'}</span></div>
            <div className="font-mono text-[15px]">S/N : <span className="font-semibold">{project.ups.serialNumber || '-'}</span></div>
          </div>
        </div>

        {/* System User and Password */}
        <div className="px-6" style={{ fontSize: '15px' }}>
          <div className="font-medium">• &nbsp;SYSTEM USER AND PASSWORD:</div>
          <div className="pl-6 mt-1 font-medium">
            USER: <span className="font-semibold">{project.loginId || 'admin'}</span> &amp; PASSWORD:{' '}
            <span className="font-semibold">{project.loginPass || '-'}</span>
          </div>
        </div>

        {/* Bottom-Right Company Stamp */}
        {company.showStamp && (
          <div className="absolute right-[72px] bottom-[260px]">
            <CompanyStampSvg company={company} size={172} />
          </div>
        )}
      </div>
    </div>
  );
};
