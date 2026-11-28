import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';

export type PageOrientation = 'portrait' | 'landscape';

/**
 * Captures one or more A4 DOM elements and compiles them into a crisp PDF file.
 * Uses html-to-image (SVG foreignObject) so Arabic RTL ligatures, borders, and inline SVGs render faithfully.
 */
export async function exportElementsToPdf(
  elements: HTMLElement[],
  filename: string,
  orientation: PageOrientation = 'portrait'
): Promise<void> {
  if (!elements || elements.length === 0) {
    throw new Error('لا توجد صفحات لتصديرها.');
  }

  // Wait for web fonts to settle before rendering
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const pdf = new jsPDF({
    orientation,
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = orientation === 'portrait' ? 210 : 297;
  const pageHeight = orientation === 'portrait' ? 297 : 210;

  for (let i = 0; i < elements.length; i++) {
    const el = elements[i];
    const dataUrl = await toPng(el, {
      quality: 1.0,
      pixelRatio: 2.2,
      cacheBust: true,
      backgroundColor: '#ffffff',
    });

    if (i > 0) {
      pdf.addPage('a4', orientation);
    }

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

    // Brief stagger so browsers do not drop sequential file downloads
    if (i < items.length - 1) {
      await new Promise((resolve) => setTimeout(resolve, 220));
    }
  }
}

