export interface ScaledDimensions {
  width: number;
  height: number;
}

/**
 * Computes proportional dimensions constrained to `maxSide` on the longest edge.
 */
export function computeScaledDimensions(
  width: number,
  height: number,
  maxSide = 1600,
): ScaledDimensions {
  if (width <= 0 || height <= 0) {
    throw new Error('Image dimensions must be positive');
  }
  const longest = Math.max(width, height);
  if (longest <= maxSide) {
    return { width: Math.round(width), height: Math.round(height) };
  }
  const scale = maxSide / longest;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

export interface CompressedPhoto {
  blob: Blob;
  width: number;
  height: number;
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not decode image'));
    };
    img.src = url;
  });
}

/**
 * Compresses an image File on-device to JPEG (~0.7 quality) with max 1600px side.
 */
export async function compressBillPhoto(file: File): Promise<CompressedPhoto> {
  const img = await loadImageElement(file);
  const { width, height } = computeScaledDimensions(img.naturalWidth, img.naturalHeight, 1600);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }
  ctx.drawImage(img, 0, 0, width, height);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (result) => {
        if (result) resolve(result);
        else reject(new Error('Failed to encode compressed JPEG'));
      },
      'image/jpeg',
      0.7,
    );
  });

  return { blob, width, height };
}
