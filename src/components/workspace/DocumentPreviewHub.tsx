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
      alert(tr('فشل تصدير ملف PDF. يرجى المحاولة مرة أخرى.', 'Failed to export PDF. Please try again.'));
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

  // دالة مساعدة لإخفاء العناصر دون إزالتها من الـ DOM (لتعمل مع html-to-image)
  const getWrapperStyle = (tabName: string) => {
    if (activeTab === tabName) return { display: 'block', position: 'relative' as const };
    return { position: 'absolute' as const, left: '-9999px', top: 0, opacity: 1, pointerEvents: 'none' as const };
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

        <div className="flex flex-wrap items-center gap-2">
          <button onClick={handleExportPNGs} disabled={isExporting} className="inline-flex items-center gap-2 px-3 py-2 text-xs font-bold text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-50">
            {isExporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileImage className="w-3.5 h-3.5" />} صور PNG
          </button>
          <div className="w-px h-6 bg-slate-300 mx-1"></div>
          <button onClick={() => handleExportPDF('inspection')} disabled={isExporting} className="text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-2 rounded-md transition-colors">PDF التفتيش</button>
          <button onClick={() => handleExportPDF('service')} disabled={isExporting} className="text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-2 rounded-md transition-colors">PDF الصيانة</button>
          <button onClick={() => handleExportPDF('technical')} disabled={isExporting} className="text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-2 rounded-md transition-colors">PDF الفنية</button>
          <button onClick={() => handleExportPDF('drawing')} disabled={isExporting} className="text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-2 rounded-md transition-colors">PDF المخططات</button>
          <button onClick={() => handleExportPDF()} disabled={isExporting} className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 rounded-md shadow-sm disabled:opacity-50 ml-2">
            {isExporting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileDown className="w-3.5 h-3.5" />} تصدير الكل PDF
          </button>
        </div>
      </div>

      {/* Content Preview Area */}
      <div className="bg-slate-200 p-4 lg:p-8 rounded-xl overflow-hidden min-h-[800px] relative">
        <div className="flex flex-col items-center gap-8 relative w-full h-full">
          
          {/* الحيلة الذكية: استخدام left:-9999px بدلاً من display:none لكي تعمل مكتبة التصدير */}
          <div style={getWrapperStyle('inspection')} className="w-full flex justify-center">
            <InspectionReportDoc project={project} company={company} sheetRef={inspectionRef} />
          </div>
          <div style={getWrapperStyle('service')} className="w-full flex justify-center">
            <ServiceReportDoc project={project} company={company} sheetRef={serviceRef} />
          </div>
          <div style={getWrapperStyle('technical')} className="w-full flex justify-center">
            <TechnicalListDoc project={project} company={company} registerPageRef={(idx, el) => { technicalPagesRef.current[idx] = el; }} />
          </div>
          <div style={getWrapperStyle('drawing')} className="w-full flex justify-center">
            <DrawingSheetDoc project={project} company={company} registerPageRef={(idx, el) => { drawingPagesRef.current[idx] = el; }} />
          </div>

        </div>
      </div>
    </div>
  );
};