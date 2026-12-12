import React, { useRef, useState } from 'react';
import { ProjectData, CompanySettings } from '../../types/project';
import { InspectionReportDoc } from '../documents/InspectionReportDoc';
import { ServiceReportDoc } from '../documents/ServiceReportDoc';
import { TechnicalListDoc } from '../documents/TechnicalListDoc';
import { DrawingSheetDoc } from '../documents/DrawingSheetDoc';
import { exportElementsToPdf, exportElementsToPngs, PdfPageItem } from '../../utils/pdfExport';
import { FileImage, Loader2, FileDown } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

interface Props {
  project: ProjectData;
  company: CompanySettings;
}

export const DocumentPreviewHub: React.FC<Props> = ({ project, company }) => {
  const { tr } = useLanguage();
  const [activeTab, setActiveTab] = useState<'inspection' | 'service' | 'technical' | 'drawing'>('inspection');
  const [isExporting, setIsExporting] = useState(false);

  const inspectionRef = useRef<HTMLDivElement>(null);
  const serviceRef = useRef<HTMLDivElement>(null);
  const technicalPagesRef = useRef<(HTMLDivElement | null)[]>([]);
  const drawingPagesRef = useRef<(HTMLDivElement | null)[]>([]);

  const safeFacilityName = project.facilityName.replace(/\s+/g, '_') || 'PROJECT';

  const handleExportPDF = async (type?: 'inspection' | 'service' | 'technical' | 'drawing') => {
    setIsExporting(true);
    try {
      const pages: PdfPageItem[] = [];
      if (!type || type === 'inspection') { if (inspectionRef.current) pages.push({ element: inspectionRef.current, orientation: 'portrait' }); }
      if (!type || type === 'service') { if (serviceRef.current) pages.push({ element: serviceRef.current, orientation: 'portrait' }); }
      if (!type || type === 'technical') { technicalPagesRef.current.forEach((el) => { if (el) pages.push({ element: el, orientation: 'portrait' }); }); }
      if (!type || type === 'drawing') { drawingPagesRef.current.forEach((el) => { if (el) pages.push({ element: el, orientation: 'landscape' }); }); }

      if (pages.length === 0) throw new Error("No pages to export");

      const filename = type ? `${safeFacilityName}_${type}.pdf` : `${safeFacilityName}_Full_Report.pdf`;
      await exportElementsToPdf(pages, filename);
    } catch (error) {
      console.error('Export failed:', error);
      alert(tr('فشل تصدير ملف PDF.', 'Failed to export PDF.'));
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportPNGs = async () => {
    setIsExporting(true);
    try {
      const items: Array<{ element: HTMLElement; filename: string }> = [];
      if (inspectionRef.current) items.push({ element: inspectionRef.current, filename: `${safeFacilityName}_Inspection.png` });
      if (serviceRef.current) items.push({ element: serviceRef.current, filename: `${safeFacilityName}_Service.png` });
      technicalPagesRef.current.forEach((el, i) => { if (el) items.push({ element: el, filename: `${safeFacilityName}_Technical_${i + 1}.png` }); });
      drawingPagesRef.current.forEach((el, i) => { if (el) items.push({ element: el, filename: `${safeFacilityName}_Drawing_${i + 1}.png` }); });

      await exportElementsToPngs(items);
    } catch (error) {
      console.error('PNG export failed:', error);
      alert(tr('فشل تصدير الصور.', 'Failed to export images.'));
    } finally {
      setIsExporting(false);
    }
  };

  const getWrapperStyle = (tabName: string): React.CSSProperties => {
    if (activeTab === tabName) return { display: 'flex', justifyContent: 'center', position: 'relative', width: '100%' };
    return { position: 'absolute', left: '-9999px', top: 0, opacity: 1, pointerEvents: 'none', display: 'flex', justifyContent: 'center', width: '100%' };
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4 shadow-sm sticky top-0 z-20">
        <div className="flex items-center gap-2 overflow-x-auto">
          <button onClick={() => setActiveTab('inspection')} className={`px-4 py-2 text-sm font-bold rounded-md whitespace-nowrap ${activeTab === 'inspection' ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-700'}`}>{tr('تقرير التفتيش', 'Inspection')}</button>
          <button onClick={() => setActiveTab('service')} className={`px-4 py-2 text-sm font-bold rounded-md whitespace-nowrap ${activeTab === 'service' ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-700'}`}>{tr('تقرير الصيانة', 'Service')}</button>
          <button onClick={() => setActiveTab('technical')} className={`px-4 py-2 text-sm font-bold rounded-md whitespace-nowrap ${activeTab === 'technical' ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-700'}`}>{tr('القائمة الفنية', 'Technical')}</button>
          <button onClick={() => setActiveTab('drawing')} className={`px-4 py-2 text-sm font-bold rounded-md whitespace-nowrap ${activeTab === 'drawing' ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-700'}`}>{tr('المخططات', 'Drawings')}</button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button onClick={handleExportPNGs} disabled={isExporting} className="inline-flex items-center gap-2 px-3 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-200 rounded-md disabled:opacity-50"><FileImage className="w-3.5 h-3.5" /> {tr('صور PNG', 'PNG')}</button>
          <div className="w-px h-6 bg-slate-300 mx-1"></div>
          <button onClick={() => handleExportPDF('inspection')} disabled={isExporting} className="text-xs font-bold text-blue-700 bg-blue-50 px-3 py-2 rounded-md">{tr('PDF التفتيش', 'Inspection PDF')}</button>
          <button onClick={() => handleExportPDF('service')} disabled={isExporting} className="text-xs font-bold text-blue-700 bg-blue-50 px-3 py-2 rounded-md">{tr('PDF الصيانة', 'Service PDF')}</button>
          <button onClick={() => handleExportPDF('technical')} disabled={isExporting} className="text-xs font-bold text-blue-700 bg-blue-50 px-3 py-2 rounded-md">{tr('PDF الفنية', 'Technical PDF')}</button>
          <button onClick={() => handleExportPDF('drawing')} disabled={isExporting} className="text-xs font-bold text-blue-700 bg-blue-50 px-3 py-2 rounded-md">{tr('PDF المخططات', 'Drawings PDF')}</button>
          <button onClick={() => handleExportPDF()} disabled={isExporting} className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-slate-900 rounded-md ml-2">{isExporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileDown className="w-3.5 h-3.5" />} {tr('تصدير الكل', 'Export All')}</button>
        </div>
      </div>

      <div className="bg-slate-200 p-4 lg:p-8 rounded-xl overflow-hidden min-h-[800px] relative">
        <div className="flex flex-col items-center gap-8 relative w-full h-full">
          <div style={getWrapperStyle('inspection')}><InspectionReportDoc project={project} company={company} sheetRef={inspectionRef} /></div>
          <div style={getWrapperStyle('service')}><ServiceReportDoc project={project} company={company} sheetRef={serviceRef} /></div>
          <div style={getWrapperStyle('technical')}><TechnicalListDoc project={project} company={company} registerPageRef={(idx, el) => { technicalPagesRef.current[idx] = el; }} /></div>
          <div style={getWrapperStyle('drawing')}><DrawingSheetDoc project={project} company={company} registerPageRef={(idx, el) => { drawingPagesRef.current[idx] = el; }} /></div>
        </div>
      </div>
    </div>
  );
};