import jsQR from 'jsqr';
import qrcode from 'qrcode-generator';

export interface QrisExtractResult {
  dataUrl: string;
  extracted: boolean;
  payload?: string;
}

/**
 * Decodes an uploaded QRIS sticker image using jsQR and reconstructs a crisp
 * 1-bit pure digital QR code (no sticker border/text) using qrcode-generator.
 */
export function extractCleanQrFromDataUrl(dataUrl: string): Promise<QrisExtractResult> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const tryDecode = (maxDim: number) => {
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        const ctx = c.getContext('2d', { willReadFrequently: true });
        if (!ctx) return null;
        ctx.drawImage(img, 0, 0, w, h);
        const imgData = ctx.getImageData(0, 0, w, h);
        return jsQR(imgData.data, w, h, { inversionAttempts: 'attemptBoth' });
      };

      const decoded = tryDecode(1200) || tryDecode(720);
      if (decoded?.data) {
        try {
          const qr = qrcode(0, 'M');
          qr.addData(decoded.data);
          qr.make();
          const n = qr.getModuleCount();
          const cell = 10;
          const pad = 4 * cell;
          const size = n * cell + pad * 2;
          const out = document.createElement('canvas');
          out.width = size;
          out.height = size;
          const octx = out.getContext('2d');
          if (octx) {
            octx.fillStyle = '#FFFFFF';
            octx.fillRect(0, 0, size, size);
            octx.fillStyle = '#000000';
            for (let r = 0; r < n; r++) {
              for (let col = 0; col < n; col++) {
                if (qr.isDark(r, col)) {
                  octx.fillRect(pad + col * cell, pad + r * cell, cell, cell);
                }
              }
            }
            resolve({ dataUrl: out.toDataURL('image/png'), extracted: true, payload: decoded.data });
            return;
          }
        } catch {
          // Fall through to returning original image
        }
      }
      resolve({ dataUrl, extracted: false });
    };
    img.onerror = () => resolve({ dataUrl, extracted: false });
    img.src = dataUrl;
  });
}
