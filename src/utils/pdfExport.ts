import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';

export type PageOrientation = 'portrait' | 'landscape';

export type PdfPageItem =
  | HTMLElement
  | { element: HTMLElement; orientation?: PageOrientation };

export async function exportElementsToPdf(
  items: PdfPageItem[],
  filename: string,
  defaultOrientation: PageOrientation = 'portrait'
): Promise<void> {
  if (!items || items.length === 0) throw new Error('لا توجد صفحات لتصديرها.');

  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const normalized = items.map((it) =>
    it instanceof HTMLElement
      ? { element: it, orientation: defaultOrientation }
      : { element: it.element, orientation: it.orientation || defaultOrientation }
  );

  const pdf = new jsPDF({
    orientation: normalized[0].orientation,
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  for (let i = 0; i < normalized.length; i++) {
    const { element, orientation } = normalized[i];
    
    // أبعاد A4 بالملليمتر
    const pdfWidth = orientation === 'portrait' ? 210 : 297;
    const pdfHeight = orientation === 'portrait' ? 297 : 210;

    if (i > 0) pdf.addPage('a4', orientation);

    // التقاط الصورة بأبعادها الدقيقة جداً لمنع أي قص
    const dataUrl = await toPng(element, {
      quality: 1.0,
      pixelRatio: 2, // دقة عالية للطباعة
      cacheBust: true,
      backgroundColor: '#ffffff',
      width: orientation === 'portrait' ? 794 : 1123,
      height: orientation === 'portrait' ? 1123 : 794,
    });

    // وضع الصورة في منتصف الصفحة تماماً وبأبعاد A4 كاملة
    pdf.addImage(dataUrl, 'PNG', 0, 0, pdfWidth, pdfHeight, undefined, 'FAST');
  }

  const safeName = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
  pdf.save(safeName);
}

export async function exportElementsToPngs(
  items: Array<{ element: HTMLElement; filename: string }>,
  pixelRatio = 2
): Promise<void> {
  if (!items || items.length === 0) throw new Error('No pages available to export.');
  if (document.fonts && document.fonts.ready) await document.fonts.ready;

  for (let i = 0; i < items.length; i++) {
    const { element, filename } = items[i];
    const dataUrl = await toPng(element, {
      quality: 1.0,
      pixelRatio,
      cacheBust: true,
      backgroundColor: '#ffffff',
    });
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = filename.endsWith('.png') ? filename : `${filename}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    if (i < items.length - 1) await new Promise((resolve) => setTimeout(resolve, 300));
  }
}