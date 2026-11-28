import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';

export type PageOrientation = 'portrait' | 'landscape';

/**
 * A PDF page item — either a plain HTMLElement (falls back to default orientation)
 * or an object with an explicit orientation per page.
 */
export type PdfPageItem =
  | HTMLElement
  | { element: HTMLElement; orientation?: PageOrientation };

/**
 * Captures one or more A4 DOM elements and compiles them into a single PDF file.
 * Each page may have its own orientation, essential for mixing DrawingSheetDoc
 * (landscape) with the portrait inspection / service / technical reports.
 */
export async function exportElementsToPdf(
  items: PdfPageItem[],
  filename: string,
  defaultOrientation: PageOrientation = 'portrait'
): Promise<void> {
  if (!items || items.length === 0) {
    throw new Error('لا توجد صفحات لتصديرها.');
  }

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
    const pageWidth = orientation === 'portrait' ? 210 : 297;
    const pageHeight = orientation === 'portrait' ? 297 : 210;

    if (i > 0) {
      pdf.addPage('a4', orientation);
    }

    const dataUrl = await toPng(element, {
      quality: 1.0,
      pixelRatio: 2.2,
      cacheBust: true,
      backgroundColor: '#ffffff',
    });

    pdf.addImage(dataUrl, 'PNG', 0, 0, pageWidth, pageHeight, undefined, 'FAST');
  }

  const safeName = filename.endsWith('.pdf') ? filename : `${filename}.pdf`;
  pdf.save(safeName);
}

/**
 * Captures one or more A4 DOM elements as high-DPI PNG images and downloads them independently.
 */
export async function exportElementsToPngs(
  items: Array<{ element: HTMLElement; filename: string }>,
  pixelRatio = 3
): Promise<void> {
  if (!items || items.length === 0) {
    throw new Error('No pages available to export.');
  }

  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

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

    if (i < items.length - 1) {
      await new Promise((resolve) => setTimeout(resolve, 220));
    }
  }
}