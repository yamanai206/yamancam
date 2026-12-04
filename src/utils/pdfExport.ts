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
    
    const widthPx = orientation === 'portrait' ? 794 : 1123;
    const heightPx = orientation === 'portrait' ? 1123 : 794;
    const pdfWidth = orientation === 'portrait' ? 210 : 297;
    const pdfHeight = orientation === 'portrait' ? 297 : 210;

    const tempDiv = document.createElement('div');
    tempDiv.style.width = `${widthPx}px`;
    tempDiv.style.height = `${heightPx}px`;
    tempDiv.style.position = 'fixed';
    tempDiv.style.top = '0';
    tempDiv.style.left = '0';
    tempDiv.style.zIndex = '-9999';
    tempDiv.style.overflow = 'hidden';
    tempDiv.style.backgroundColor = '#ffffff';
    tempDiv.style.display = 'flex';
    tempDiv.style.justifyContent = 'center';

    const clone = element.cloneNode(true) as HTMLElement;
    clone.style.margin = '0';
    clone.style.transform = 'none';
    clone.style.width = `${widthPx}px`;
    clone.style.height = `${heightPx}px`;
    clone.style.boxSizing = 'border-box';

    tempDiv.appendChild(clone);
    document.body.appendChild(tempDiv);

    try {
      // 🔥 skipFonts: true يحل مشكلة الـ CORS مع Google Fonts
      const dataUrl = await toPng(tempDiv, {
        quality: 1.0,
        pixelRatio: 2,
        cacheBust: true,
        backgroundColor: '#ffffff',
        skipFonts: true, 
      });

      if (i > 0) pdf.addPage('a4', orientation);
      pdf.addImage(dataUrl, 'PNG', 0, 0, pdfWidth, pdfHeight, undefined, 'FAST');
    } catch (err) {
      console.error("Failed to export page", i, err);
    } finally {
      document.body.removeChild(tempDiv);
    }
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
      skipFonts: true,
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