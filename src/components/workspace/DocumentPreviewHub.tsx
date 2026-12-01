import React, { useRef, useState } from 'react';
import { ProjectData, CompanySettings } from '../../types/project';
import { InspectionReportDoc } from '../documents/InspectionReportDoc';
import { ServiceReportDoc } from '../documents/ServiceReportDoc';
import { TechnicalListDoc } from '../documents/TechnicalListDoc';
import { DrawingSheetDoc } from '../documents/DrawingSheetDoc';
import { exportElementsToPdf, exportElementsToPngs, PdfPageItem } from '../../utils/pdfExport';
import { Download, FileImage, Loader2, FileDown } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

interface Props {
  project: ProjectData;
  company: CompanySettings;
}

export const DocumentPreviewHub: React.FC<Props> = ({ project, company }) => {
  const { tr } = useLanguage();
  const [activeTab, setActiveTab] = useState<'inspection' | 'service' | 'technical' | 'drawing'>('inspection');
  const [isExporting, setIsExporting] = useState(false);

  // Refs لكل تقرير
  const inspectionRef = useRef<HTMLDivElement>(null);
  const serviceRef = useRef<HTMLDivElement>(null);
  const technicalPagesRef = useRef<(HTMLDivElement | null)[]>([]);
  const drawingPagesRef = useRef<(HTMLDivElement | null)[]>([]);

  const handleExportPDF = async () => {
    setIsExporting(true);
    try {
      const pages: PdfPageItem[] = [];

      // 1. Inspection (Portrait)
      if (inspectionRef.current) {
        pages.push({ element: inspectionRef.current, orientation: 'portrait' });
      }

      // 2. Service (Portrait)
      if (serviceRef.current) {
        pages.push({ element: serviceRef.current, orientation: 'portrait' });
      }

      // 3. Technical List (Portrait)
      technicalPagesRef.current.forEach((el) => {
        if (el) pages.push({ element: el, orientation: 'portrait' });
      });

      // 4. Drawings (Landscape)
      drawingPagesRef.current.forEach((el) => {
        if (el) pages.push({ element: el, orientation: 'landscape' });
      });

      const safeFacilityName = project.facilityName.replace(/\s+/g, '_') || 'PROJECT';
      await exportElementsToPdf(pages, `${safeFacilityName}_Full_Report.pdf`);
    } catch (error) {
      console.error('Export failed:', error);
      alert(tr('فشل تصدير ملف PDF. يرجى المحاولة مرة أخرى.', 'Failed to export PDF.'));
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportPNGs = async () => {
    setIsExporting(true);
    try {
      const items: Array<{ element: HTMLElement; filename: string }> = [];
      const base = project.facilityName.replace(/\s+/g, '_') || 'PROJECT';

      if (inspectionRef.current) items.push({ element: inspectionRef.current, filename: `${base}_Inspection.png` });
      if (serviceRef.current) items.push({ element: serviceRef.current, filename: `${base}_Service.png` });
      
      technicalPagesRef.current.forEach((el, i) => {
        if (el) items.push({ element: el, filename: `${base}_Technical_${i + 1}.png` });
      });
      
      drawingPagesRef.current.forEach((el, i) => {
        if (el) items.push({ element: el, filename: `${base}_Drawing_${i + 1}.png` });
      });

      await exportElementsToPngs(items);
    } catch (error) {
      console.error('PNG export failed:', error);
      alert(tr('فشل تصدير الصور.', 'Failed to export images.'));
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Action Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4 shadow-sm sticky top-0 z-20">
        <div className="flex items-center gap-2 overflow-x-auto">
          <button onClick={() => setActiveTab('inspection')} className={`px-4 py-2 text-sm font-bold rounded-md whitespace-nowrap transition-colors ${activeTab === 'inspection' ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>{tr('تقرير التفتيش', 'Inspection')}</button>
          <button onClick={() => setActiveTab('service')} className={`px-4 py-2 text-sm font-bold rounded-md whitespace-nowrap transition-colors ${activeTab === 'service' ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>{tr('تقرير الصيانة', 'Service')}</button>
          <button onClick={() => setActiveTab('technical')} className={`px-4 py-2 text-sm font-bold rounded-md whitespace-nowrap transition-colors ${activeTab === 'technical' ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>{tr('القائمة الفنية', 'Technical')}</button>
          <button onClick={() => setActiveTab('drawing')} className={`px-4 py-2 text-sm font-bold rounded-md whitespace-nowrap transition-colors ${activeTab === 'drawing' ? 'bg-blue-700 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'}`}>{tr('المخططات', 'Drawings')}</button>
        </div>

        <div className="flex items-center gap-2">
          <button onClick={handleExportPNGs} disabled={isExporting} className="inline-flex items-center gap-2 px-4 py-2 text-sm font-bold text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-50">
            {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileImage className="w-4 h-4" />} PNG
          </button>
          <button onClick={handleExportPDF} disabled={isExporting} className="inline-flex items-center gap-2 px-6 py-2 text-sm font-bold text-white bg-blue-700 hover:bg-blue-800 rounded-md shadow-sm disabled:opacity-50">
            {isExporting ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileDown className="w-4 h-4" />} {tr('تصدير الكل PDF', 'Export All PDF')}
          </button>
        </div>
      </div>

      {/* Content Preview Area */}
      <div className="bg-slate-200 p-4 lg:p-8 rounded-xl overflow-x-auto min-h-screen">
        <div className="flex flex-col items-center gap-8">
          
          {/* Inspection (Hidden if not active, but rendered for PDF) */}
          <div className={activeTab === 'inspection' ? 'block' : 'hidden'}>
            <InspectionReportDoc project={project} company={company} sheetRef={inspectionRef} />
          </div>

          {/* Service (Hidden if not active, but rendered for PDF) */}
          <div className={activeTab === 'service' ? 'block' : 'hidden'}>
            <ServiceReportDoc project={project} company={company} sheetRef={serviceRef} />
          </div>

          {/* Technical (Hidden if not active, but rendered for PDF) */}
          <div className={activeTab === 'technical' ? 'block' : 'hidden'}>
            <TechnicalListDoc project={project} company={company} registerPageRef={(idx, el) => { technicalPagesRef.current[idx] = el; }} />
          </div>

          {/* Drawings (Hidden if not active, but rendered for PDF) */}
          <div className={activeTab === 'drawing' ? 'block' : 'hidden'}>
            <DrawingSheetDoc project={project} company={company} registerPageRef={(idx, el) => { drawingPagesRef.current[idx] = el; }} />
          </div>

        </div>
      </div>
    </div>
  );
};