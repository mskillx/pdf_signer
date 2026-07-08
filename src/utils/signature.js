/**
 * Utilities for turning a drawn signature canvas into a reusable
 * transparent PNG. Everything runs in-memory — nothing leaves the browser.
 */

const TRIM_PADDING = 6;

/**
 * Crop a signature canvas to its drawn content (non-transparent pixels)
 * and return it as a transparent PNG data URL.
 *
 * @param {HTMLCanvasElement} canvas
 * @returns {{ dataUrl: string, width: number, height: number } | null}
 *   null when the canvas contains no visible strokes.
 */
export function trimSignatureCanvas(canvas) {
  const ctx = canvas.getContext('2d');
  const { width, height } = canvas;
  if (!width || !height) return null;

  const { data } = ctx.getImageData(0, 0, width, height);

  let top = height;
  let left = width;
  let right = -1;
  let bottom = -1;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const alpha = data[(y * width + x) * 4 + 3];
      if (alpha > 0) {
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        if (y > bottom) bottom = y;
      }
    }
  }

  if (right === -1) return null;

  left = Math.max(0, left - TRIM_PADDING);
  top = Math.max(0, top - TRIM_PADDING);
  right = Math.min(width - 1, right + TRIM_PADDING);
  bottom = Math.min(height - 1, bottom + TRIM_PADDING);

  const cropWidth = right - left + 1;
  const cropHeight = bottom - top + 1;

  const cropped = document.createElement('canvas');
  cropped.width = cropWidth;
  cropped.height = cropHeight;
  cropped
    .getContext('2d')
    .drawImage(canvas, left, top, cropWidth, cropHeight, 0, 0, cropWidth, cropHeight);

  return {
    dataUrl: cropped.toDataURL('image/png'),
    width: cropWidth,
    height: cropHeight,
  };
}
