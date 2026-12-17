export const LOGO_ASSET_PATH = '/assets/aistudio/image_cb35a63d.png';

export interface IsotipoAssets {
  canvas: HTMLCanvasElement;
  dataUrl: string;
}

let maskPromise: Promise<HTMLCanvasElement> | null = null;
const tintedCache = new Map<string, Promise<IsotipoAssets>>();

/**
 * Extracts the circular isotipo (top emblem, excluding any logo text) from
 * `/assets/aistudio/image_cb35a63d.png` and converts its white background,
 * drop shadow, and internal leaf/letter negative space into clean alpha.
 */
function loadIsotipoMask(): Promise<HTMLCanvasElement> {
  if (maskPromise) return maskPromise;

  maskPromise = new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      // Exact measured crop around the circular leaf + JL emblem (1408x768 source)
      const sx = 566;
      const sy = 149;
      const sw = 276;
      const sh = 276;

      const canvas = document.createElement('canvas');
      canvas.width = sw;
      canvas.height = sh;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(canvas);
        return;
      }

      ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
      const imageData = ctx.getImageData(0, 0, sw, sh);
      const data = imageData.data;

      for (let y = 0; y < sh; y++) {
        const origY = sy + y;
        for (let x = 0; x < sw; x++) {
          const idx = (y * sw + x) * 4;
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];

          const maxC = Math.max(r, g, b);
          const minC = Math.min(r, g, b);
          const sat = maxC - minC;
          const lum = (r + g + b) / 3;

          const isDropShadow = origY > 406 && sat < 22 && lum > 175;
          if (isDropShadow) {
            data[idx + 3] = 0;
            continue;
          }

          // Smoothly remove white paper, negative spaces, and bright veins while preserving solid strokes
          let alpha = 255;
          if (lum > 212 && sat < 34) {
            alpha = Math.round(Math.max(0, Math.min(1, (242 - lum) / 30)) * 255);
          }
          data[idx + 3] = alpha;
        }
      }

      ctx.putImageData(imageData, 0, 0);
      resolve(canvas);
    };
    img.onerror = (err) => reject(err);
    img.src = LOGO_ASSET_PATH;
  });

  return maskPromise;
}

/**
 * Returns a crisp monochrome canvas + data URL tinted to `hexColor`
 * (e.g. `#252B34` dark gray for header/footer or `#FFFFFF` white for dark wristbands).
 */
export function loadMonochromeIsotipo(hexColor: string): Promise<IsotipoAssets> {
  const existing = tintedCache.get(hexColor);
  if (existing) return existing;

  const promise = loadIsotipoMask().then((maskCanvas) => {
    const out = document.createElement('canvas');
    out.width = maskCanvas.width;
    out.height = maskCanvas.height;
    const ctx = out.getContext('2d');
    if (ctx) {
      ctx.drawImage(maskCanvas, 0, 0);
      ctx.globalCompositeOperation = 'source-in';
      ctx.fillStyle = hexColor;
      ctx.fillRect(0, 0, out.width, out.height);
      ctx.globalCompositeOperation = 'source-over';
    }
    return {
      canvas: out,
      dataUrl: out.toDataURL('image/png'),
    };
  });

  tintedCache.set(hexColor, promise);
  return promise;
}
