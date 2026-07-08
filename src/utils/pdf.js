import { PDFDocument } from 'pdf-lib';

/**
 * PDF helpers. Placement coordinates are stored normalized (0–1 fractions
 * of the page width/height, origin at the top-left corner) so they are
 * independent of the on-screen render scale. pdf-lib uses a bottom-left
 * origin, hence the Y-axis flip on export.
 */

export function isPdfFile(file) {
  if (!file) return false;
  return file.type === 'application/pdf' || /\.pdf$/i.test(file.name || '');
}

/**
 * Embed every placed signature into a copy of the original PDF.
 * The original pages are left untouched; only PNG images are added on top.
 *
 * @param {File} file the original PDF file
 * @param {Array<{ image: string, page: number, x: number, y: number, w: number, h: number }>} placements
 * @returns {Promise<Uint8Array>} the signed PDF bytes
 */
export async function exportSignedPdf(file, placements) {
  const bytes = await file.arrayBuffer();
  const pdfDoc = await PDFDocument.load(bytes, { ignoreEncryption: true });
  const pages = pdfDoc.getPages();

  // Embed each distinct PNG only once, even if placed multiple times.
  const embeddedImages = new Map();

  for (const placement of placements) {
    const page = pages[placement.page - 1];
    if (!page) continue;

    let image = embeddedImages.get(placement.image);
    if (!image) {
      image = await pdfDoc.embedPng(placement.image);
      embeddedImages.set(placement.image, image);
    }

    const { width, height } = page.getSize();
    page.drawImage(image, {
      x: placement.x * width,
      y: height - (placement.y + placement.h) * height,
      width: placement.w * width,
      height: placement.h * height,
    });
  }

  return pdfDoc.save();
}

/** Trigger a browser download for the given PDF bytes. */
export function downloadPdf(data, filename) {
  const blob = new Blob([data], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
