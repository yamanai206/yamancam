import React, { useRef, useState } from 'react';
import {
  Download,
  FileCheck2,
  FileSpreadsheet,
  FolderDown,
  ImageDown,
  Loader2,
  Map,
  Printer,
  Wrench,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { CompanySettings, ProjectData } from '../../types/project';
import { InspectionReportDoc } from '../documents/InspectionReportDoc';
import { TechnicalListDoc } from '../documents/TechnicalListDoc';
import { ServiceReportDoc } from '../documents/ServiceReportDoc';
import { DrawingSheetDoc } from '../documents/DrawingSheetDoc';
import { exportElementsToPdf, exportElementsToPngs } from '../../utils/pdfExport';
import { sanitizeFilename } from '../../utils/calculations';
import { PreviewAnalyticsStrip } from './PreviewAnalyticsStrip';
import { useLanguage } from '../../i18n/LanguageContext';

export type DocTab = 'inspection' | 'technical' | 'service' | 'drawing';

interface Props {
  project: ProjectData;
  company: CompanySettings;
  initialDoc?: DocTab;
}

export const DocumentPreviewHub: React.FC<Props> = ({
  project,
  company,
  initialDoc = 'inspection',
}) => {
  const { tr } = useLanguage();
  const [activeDoc, setActiveDoc] = useState<DocTab>(initialDoc);
  const [zoom, setZoom] = useState<number>(0.85);
  const [exporting, setExporting] = useState<string | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  // Hidden off-screen export staging refs so "Export All 4 PDFs" & "Export Drawings PNG" work cleanly in one click
  const inspectionRef = useRef<HTMLDivElement>(null);
  const serviceRef = useRef<HTMLDivElement>(null);
  const techRefs = useRef<Array<HTMLDivElement | null>>([]);
  const drawingRefs = useRef<Array<HTMLDivElement | null>>([]);

  const year = new Date().getFullYear();
  const baseName = sanitizeFilename(project.facilityName);

  const exportSingleDoc = async (docType: DocTab) => {
    setExporting(docType);
    setExportError(null);
    try {
      if (docType === 'inspection' && inspectionRef.current) {
        await exportElementsToPdf(
          [inspectionRef.current],
          `${baseName}_INSPECTION_REPORT_${year}.pdf`,
          'portrait'
        );
      } else if (docType === 'technical') {
        const pages = techRefs.current.filter((el): el is HTMLDivElement => Boolean(el));
        await exportElementsToPdf(
          pages,
          `${baseName}_TECHNICAL_LIST_${year}.pdf`,
          'portrait'
        );
      } else if (docType === 'service' && serviceRef.current) {
        await exportElementsToPdf(
          [serviceRef.current],
          `${baseName}_SERVICE_REPORT_${year}.pdf`,
          'portrait'
        );
      } else if (docType === 'drawing') {
        const pages = drawingRefs.current.filter((el): el is HTMLDivElement => Boolean(el));
        await exportElementsToPdf(
          pages,
          `${baseName}_DRAWING_${year}_FINAL.pdf`,
          'landscape'
        );
      }
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : tr('تعذر تصدير ملف PDF.', 'Failed to export PDF file.')
      );
    } finally {
      setExporting(null);
    }
  };

  const exportDrawingsAsPng = async (singleFloorIndex?: number) => {
    const key =
      singleFloorIndex !== undefined ? `png-${singleFloorIndex}` : 'png-all';
    setExporting(key);
    setExportError(null);
    try {
      const items: Array<{ element: HTMLElement; filename: string }> = [];

      if (singleFloorIndex !== undefined) {
        const el = drawingRefs.current[singleFloorIndex];
        const sheet = project.floorPlans[singleFloorIndex];
        if (el && sheet) {
          const floorSlug = sanitizeFilename(sheet.floorTitle || `FLOOR_${singleFloorIndex + 1}`);
          items.push({
            element: el,
            filename: `${baseName}_${floorSlug}_${year}.png`,
          });
        }
      } else {
        project.floorPlans.forEach((sheet, idx) => {
          const el = drawingRefs.current[idx];
          if (el) {
            const floorSlug = sanitizeFilename(sheet.floorTitle || `FLOOR_${idx + 1}`);
            items.push({
              element: el,
              filename: `${baseName}_${floorSlug}_${year}.png`,
            });
          }
        });
      }

      if (items.length === 0) {
        throw new Error(tr('لا توجد مخططات لتصديرها كصور PNG.', 'No floor plan drawings available to export as PNG.'));
      }

      await exportElementsToPngs(items, 3);
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : tr('تعذر تصدير صور المخططات بصيغة PNG.', 'Failed to export floor plan PNG images.')
      );
    } finally {
      setExporting(null);
    }
  };

  const exportAllFour = async () => {
    setExporting('all');
    setExportError(null);
    try {
      if (inspectionRef.current) {
        await exportElementsToPdf(
          [inspectionRef.current],
          `${baseName}_INSPECTION_REPORT_${year}.pdf`,
          'portrait'
        );
      }
      const techPages = techRefs.current.filter((el): el is HTMLDivElement => Boolean(el));
      if (techPages.length > 0) {
        await exportElementsToPdf(
          techPages,
          `${baseName}_TECHNICAL_LIST_${year}.pdf`,
          'portrait'
        );
      }
      if (serviceRef.current) {
        await exportElementsToPdf(
          [serviceRef.current],
          `${baseName}_SERVICE_REPORT_${year}.pdf`,
          'portrait'
        );
      }
      const drawPages = drawingRefs.current.filter((el): el is HTMLDivElement => Boolean(el));
      if (drawPages.length > 0) {
        await exportElementsToPdf(
          drawPages,
          `${baseName}_DRAWING_${year}_FINAL.pdf`,
          'landscape'
        );
      }
    } catch (err) {
      setExportError(
        err instanceof Error
          ? err.message
          : tr('تعذر تصدير الحزمة الكاملة.', 'Failed to export full document package.')
      );
    } finally {
      setExporting(null);
    }
  };

  const docTabs: Array<{ id: DocTab; label: string; icon: React.ReactNode }> = [
    {
      id: 'inspection',
      label: tr('1. تقرير التفتيش', '1. Inspection Report'),
      icon: <FileCheck2 className="w-4 h-4" />,
    },
    {
      id: 'technical',
      label: tr('2. القائمة التقنية', '2. Technical List'),
      icon: <FileSpreadsheet className="w-4 h-4" />,
    },
    {
      id: 'service',
      label: tr('3. تقرير الخدمة', '3. Service Report'),
      icon: <Wrench className="w-4 h-4" />,
    },
    {
      id: 'drawing',
      label: tr(
        `4. المخططات (${project.floorPlans.length})`,
        `4. Floor Plans (${project.floorPlans.length})`
      ),
      icon: <Map className="w-4 h-4" />,
    },
  ];

  // Reset array refs to match current page counts
  const techPageCount = Math.max(1, Math.ceil(project.cameras.length / 48)) + 1;
  techRefs.current = techRefs.current.slice(0, techPageCount);
  drawingRefs.current = drawingRefs.current.slice(0, project.floorPlans.length);

  return (
    <div className="space-y-4">
      {/* Compact Recharts Analytics Dashboard */}
      <PreviewAnalyticsStrip project={project} />

      {/* Toolbar */}
      <div className="no-print bg-white border border-slate-200 rounded-lg p-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Document Switcher */}
          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-md">
            {docTabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveDoc(tab.id);
                  setZoom(tab.id === 'drawing' ? 0.72 : 0.85);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded transition-colors cursor-pointer whitespace-nowrap ${
                  activeDoc === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          {/* Zoom + Export Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center border border-slate-200 rounded-md overflow-hidden bg-slate-50">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.45, Number((z - 0.1).toFixed(2))))}
                className="p-1.5 text-slate-600 hover:bg-slate-200 cursor-pointer"
                title={tr('تصغير', 'Zoom out')}
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <span className="px-2 text-xs font-mono font-semibold text-slate-700 tabular-nums">
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(1.2, Number((z + 0.1).toFixed(2))))}
                className="p-1.5 text-slate-600 hover:bg-slate-200 cursor-pointer"
                title={tr('تكبير', 'Zoom in')}
              >
                <ZoomIn className="w-4 h-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 cursor-pointer whitespace-nowrap"
            >
              <Printer className="w-4 h-4" />
              {tr('طباعة', 'Print')}
            </button>

            <button
              type="button"
              disabled={exporting !== null || project.floorPlans.length === 0}
              onClick={() => exportDrawingsAsPng()}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-md hover:bg-emerald-100 disabled:opacity-60 cursor-pointer whitespace-nowrap"
              title={tr('تصدير جميع المخططات كصور PNG عالية الدقة (3x)', 'Export all floor plans as high-DPI PNG images (3x)')}
            >
              {exporting === 'png-all' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <ImageDown className="w-4 h-4" />
              )}
              {tr('تصدير المخططات PNG', 'Export Drawings PNG')}
            </button>

            <button
              type="button"
              disabled={exporting !== null}
              onClick={() => exportSingleDoc(activeDoc)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              {exporting === activeDoc ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Download className="w-4 h-4" />
              )}
              {tr('تحميل هذا الملف PDF', 'Download PDF')}
            </button>

            <button
              type="button"
              disabled={exporting !== null}
              onClick={exportAllFour}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-blue-700 rounded-md hover:bg-blue-800 disabled:opacity-60 cursor-pointer whitespace-nowrap"
            >
              {exporting === 'all' ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <FolderDown className="w-4 h-4" />
              )}
              {tr('تحميل الـ 4 ملفات PDF', 'Download All 4 PDFs')}
            </button>
          </div>
        </div>

        {/* Individual Floor Plan High-DPI PNG Download Bar when viewing Drawings */}
        {activeDoc === 'drawing' && project.floorPlans.length > 0 && (
          <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-bold text-slate-700">
                {tr('تحميل مخطط منفرد بدقة عالية (PNG 3x):', 'Download individual sheet (High-DPI PNG 3x):')}
              </span>
              {project.floorPlans.map((sheet, idx) => {
                const isBusy = exporting === `png-${idx}`;
                return (
                  <button
                    key={sheet.id}
                    type="button"
                    disabled={exporting !== null}
                    onClick={() => exportDrawingsAsPng(idx)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-300 hover:text-emerald-900 font-semibold text-slate-700 disabled:opacity-50 cursor-pointer transition-colors"
                  >
                    {isBusy ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <ImageDown className="w-3.5 h-3.5 text-emerald-700" />
                    )}
                    <span dir="ltr" className="font-mono text-[11px]">
                      {sheet.floorTitle || `FLOOR ${idx + 1}`}.png
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {exportError && (
        <div className="no-print p-3 rounded-md border border-red-200 bg-red-50 text-red-800 text-xs font-semibold">
          {exportError}
        </div>
      )}

      {/* Interactive Scaled Preview Viewport */}
      <div className="bg-slate-200/75 border border-slate-300 rounded-lg p-6 overflow-auto min-h-[720px] flex justify-center print-only-container">
        <div
          style={{
            transform: `scale(${zoom})`,
            transformOrigin: 'top center',
          }}
        >
          {activeDoc === 'inspection' && (
            <InspectionReportDoc project={project} company={company} />
          )}
          {activeDoc === 'technical' && (
            <TechnicalListDoc project={project} company={company} />
          )}
          {activeDoc === 'service' && (
            <ServiceReportDoc project={project} company={company} />
          )}
          {activeDoc === 'drawing' && (
            <DrawingSheetDoc project={project} company={company} />
          )}
        </div>
      </div>

      {/* Off-screen unscaled 1:1 exact A4 render stage for pixel-perfect PDF & PNG export of all 4 files */}
      <div
        aria-hidden="true"
        className="no-print fixed top-0 pointer-events-none"
        style={{ left: '-12000px', opacity: 1 }}
      >
        <InspectionReportDoc
          project={project}
          company={company}
          sheetRef={inspectionRef}
        />
        <TechnicalListDoc
          project={project}
          company={company}
          registerPageRef={(i, el) => {
            techRefs.current[i] = el;
          }}
        />
        <ServiceReportDoc
          project={project}
          company={company}
          sheetRef={serviceRef}
        />
        <DrawingSheetDoc
          project={project}
          company={company}
          registerPageRef={(i, el) => {
            drawingRefs.current[i] = el;
          }}
        />
      </div>
    </div>
  );
};
