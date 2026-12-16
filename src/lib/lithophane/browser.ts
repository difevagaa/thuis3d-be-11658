// Utilidades que necesitan el navegador (canvas)
import { rgbaToRgb } from './image';
import type { PreparedLithophane } from './generator';
import type { RgbImage, TextSettings } from './types';

const MAX_SOURCE_PX = 2000;

/** Carga una imagen (dataURL o URL) como RgbImage, reduciéndola si es enorme */
export async function loadRgbImage(src: string): Promise<RgbImage> {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.decoding = 'async';
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('No se pudo leer la imagen'));
    img.src = src;
  });
  const scale = Math.min(1, MAX_SOURCE_PX / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.max(1, Math.round(img.naturalWidth * scale));
  const h = Math.max(1, Math.round(img.naturalHeight * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w; canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;
  return rgbaToRgb(w, h, data);
}

/**
 * Dibuja el texto en una máscara del tamaño de la rejilla.
 * 0 = nada, 1 = letra, 2 = banda de fondo.
 */
export function renderTextMask(nx: number, ny: number, widthMm: number, heightMm: number, text: TextSettings): Uint8Array | undefined {
  if (!text.enabled || !text.text.trim()) return undefined;
  const canvas = document.createElement('canvas');
  canvas.width = nx; canvas.height = ny;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  const pxPerMm = nx / widthMm;
  const fontPx = Math.max(6, text.sizeMm * pxPerMm);
  ctx.font = `${text.bold ? 'bold ' : ''}${fontPx}px ${text.font}, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lines = text.text.split('\n').slice(0, 3);
  const lineH = fontPx * 1.15;
  const blockH = lineH * lines.length;
  const marginPx = Math.max(fontPx * 0.6, 4 * pxPerMm);
  let cy: number;
  switch (text.position) {
    case 'top': cy = marginPx + blockH / 2; break;
    case 'center': cy = ny / 2; break;
    case 'custom': cy = text.customY * ny; break;
    default: cy = ny - marginPx - blockH / 2;
  }
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, nx, ny);
  if (text.banner) {
    const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
    const pad = fontPx * 0.4;
    ctx.fillStyle = 'rgb(0,0,255)';
    ctx.fillRect(nx / 2 - widest / 2 - pad, cy - blockH / 2 - pad, widest + pad * 2, blockH + pad * 2);
  }
  ctx.fillStyle = 'rgb(255,0,0)';
  lines.forEach((line, i) => ctx.fillText(line, nx / 2, cy - blockH / 2 + lineH * (i + 0.5)));
  const d = ctx.getImageData(0, 0, nx, ny).data;
  const mask = new Uint8Array(nx * ny);
  for (let k = 0; k < nx * ny; k++) {
    if (d[k * 4] > 110) mask[k] = 1; else if (d[k * 4 + 2] > 110) mask[k] = 2;
  }
  return mask;
}

/**
 * Simula la litofanía iluminada por detrás (transmisión exponencial de la luz en PLA blanco)
 * y la dibuja en el canvas. En modo color multiplica por el color de las capas CMY.
 */
export function drawLitPreview(canvas: HTMLCanvasElement, prep: PreparedLithophane, opts: { lit: boolean; color: boolean; lightColor: string; tMin: number; tMax: number }) {
  const { nx, ny, include, thickness, rgb } = prep;
  canvas.width = nx; canvas.height = ny;
  const ctx = canvas.getContext('2d')!;
  const out = ctx.createImageData(nx, ny);
  const lc = hexToRgb(opts.lightColor);
  // coeficiente de atenuación: tMin deja pasar ~85 %, tMax ~6 %
  const k = Math.log(0.85 / 0.06) / Math.max(0.2, opts.tMax - opts.tMin);
  for (let i = 0; i < nx * ny; i++) {
    const o = i * 4;
    if (!include[i]) { out.data[o + 3] = 0; continue; }
    const t = thickness[i];
    let r: number, g: number, b: number;
    if (opts.lit) {
      const T = 0.85 * Math.exp(-k * (t - opts.tMin));
      r = lc[0] * T; g = lc[1] * T; b = lc[2] * T;
      if (opts.color) { r *= rgb.data[i * 3] * 0.8 + 0.2; g *= rgb.data[i * 3 + 1] * 0.8 + 0.2; b *= rgb.data[i * 3 + 2] * 0.8 + 0.2; }
    } else {
      // apagada: blanco mate con sombreado leve por relieve
      const s = 235 - (t - opts.tMin) * 8;
      r = g = b = s / 255;
    }
    out.data[o] = Math.min(255, r * 255);
    out.data[o + 1] = Math.min(255, g * 255);
    out.data[o + 2] = Math.min(255, b * 255);
    out.data[o + 3] = 255;
  }
  ctx.putImageData(out, 0, 0);
}

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = fileName;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function dataUrlToBlob(dataUrl: string): Blob {
  const [meta, b64] = dataUrl.split(',');
  const mime = /data:([^;]+)/.exec(meta)?.[1] || 'image/png';
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: mime });
}
