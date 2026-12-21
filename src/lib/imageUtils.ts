/**
 * Compresses an uploaded image file directly in the browser to a lightweight WebP
 * (or JPEG fallback) data URL so previews and local demos stay fast and small.
 */
export interface CompressedImageResult {
  coverDataUrl: string;
  thumbDataUrl: string;
  originalBytes: number;
  coverBytes: number;
  thumbBytes: number;
}

function estimateDataUrlBytes(dataUrl: string): number {
  const base64 = dataUrl.split(',')[1] ?? '';
  return Math.round((base64.length * 3) / 4);
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not read image file. Please choose a PNG, JPG, or WebP file.'));
    };
    img.src = url;
  });
}

function renderResized(
  img: HTMLImageElement,
  maxWidth: number,
  quality: number
): string {
  const scale = img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
  const width = Math.max(1, Math.round(img.naturalWidth * scale));
  const height = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas compression is unavailable in this browser.');
  }
  ctx.drawImage(img, 0, 0, width, height);

  const webp = canvas.toDataURL('image/webp', quality);
  if (webp.startsWith('data:image/webp')) {
    return webp;
  }
  return canvas.toDataURL('image/jpeg', quality);
}

export async function compressCoverImage(file: File): Promise<CompressedImageResult> {
  const img = await loadImage(file);
  const coverDataUrl = renderResized(img, 720, 0.8);
  const thumbDataUrl = renderResized(img, 360, 0.74);
  return {
    coverDataUrl,
    thumbDataUrl,
    originalBytes: file.size,
    coverBytes: estimateDataUrlBytes(coverDataUrl),
    thumbBytes: estimateDataUrlBytes(thumbDataUrl),
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(kb < 10 ? 1 : 0)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}
