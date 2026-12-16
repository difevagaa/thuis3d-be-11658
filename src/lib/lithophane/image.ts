import type { CropSettings, GrayImage, ImageAdjustments, RgbImage } from './types';

export const DEFAULT_ADJUSTMENTS: ImageAdjustments = {
  brightness: 0, contrast: 10, gamma: 1, exposure: 0, shadows: 0, highlights: 0,
  sharpen: 25, blur: 0, denoise: 0, blackPoint: 0, whitePoint: 100,
  autoLevels: true, equalize: 0, invert: false, vignette: 0, grayscaleMode: 'luminance',
};

export const DEFAULT_CROP: CropSettings = { zoom: 1, offsetX: 0, offsetY: 0, rotation: 0, flipH: false, flipV: false };

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/** Convierte RGBA (Uint8ClampedArray de un canvas) a RGB 0..1 */
export function rgbaToRgb(width: number, height: number, rgba: ArrayLike<number>): RgbImage {
  const data = new Float32Array(width * height * 3);
  for (let i = 0, j = 0; i < width * height; i++, j += 4) {
    const a = rgba[j + 3] / 255;
    // fondo blanco para PNG transparentes
    data[i * 3] = (rgba[j] / 255) * a + (1 - a);
    data[i * 3 + 1] = (rgba[j + 1] / 255) * a + (1 - a);
    data[i * 3 + 2] = (rgba[j + 2] / 255) * a + (1 - a);
  }
  return { width, height, data };
}

function sampleBilinear(img: RgbImage, x: number, y: number, out: number[]) {
  const { width: w, height: h, data } = img;
  x = Math.min(w - 1, Math.max(0, x));
  y = Math.min(h - 1, Math.max(0, y));
  const x0 = Math.floor(x), y0 = Math.floor(y);
  const x1 = Math.min(w - 1, x0 + 1), y1 = Math.min(h - 1, y0 + 1);
  const fx = x - x0, fy = y - y0;
  for (let c = 0; c < 3; c++) {
    const a = data[(y0 * w + x0) * 3 + c], b = data[(y0 * w + x1) * 3 + c];
    const d = data[(y1 * w + x0) * 3 + c], e = data[(y1 * w + x1) * 3 + c];
    out[c] = (a * (1 - fx) + b * fx) * (1 - fy) + (d * (1 - fx) + e * fx) * fy;
  }
}

/**
 * Recorta (zoom/desplazamiento), rota, voltea y re-muestrea la imagen a nx × ny
 * manteniendo la relación de aspecto de la pieza (relleno tipo "cover").
 * La fila 0 del resultado es la parte SUPERIOR de la imagen.
 */
export function cropAndResample(src: RgbImage, nx: number, ny: number, crop: CropSettings): RgbImage {
  const rotated = crop.rotation === 90 || crop.rotation === 270;
  const sw = rotated ? src.height : src.width;
  const sh = rotated ? src.width : src.height;
  const targetAspect = nx / ny;
  // Ventana visible en coordenadas de la imagen rotada
  let vw = sw, vh = sw / targetAspect;
  if (vh > sh) { vh = sh; vw = sh * targetAspect; }
  vw /= Math.max(1, crop.zoom);
  vh /= Math.max(1, crop.zoom);
  const cx = sw / 2 + crop.offsetX * (sw - vw) / 2;
  const cy = sh / 2 + crop.offsetY * (sh - vh) / 2;

  const out = new Float32Array(nx * ny * 3);
  const px = [0, 0, 0];
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      let u = (i + 0.5) / nx, v = (j + 0.5) / ny;
      if (crop.flipH) u = 1 - u;
      if (crop.flipV) v = 1 - v;
      // punto en imagen rotada
      const rx = cx - vw / 2 + u * vw;
      const ry = cy - vh / 2 + v * vh;
      // deshacer rotación → coordenadas en la imagen original
      let x = rx, y = ry;
      switch (crop.rotation) {
        case 90: x = ry; y = src.height - rx; break;
        case 180: x = src.width - rx; y = src.height - ry; break;
        case 270: x = src.width - ry; y = rx; break;
      }
      sampleBilinear(src, x - 0.5, y - 0.5, px);
      const k = (j * nx + i) * 3;
      out[k] = px[0]; out[k + 1] = px[1]; out[k + 2] = px[2];
    }
  }
  return { width: nx, height: ny, data: out };
}

export function toGray(img: RgbImage, mode: ImageAdjustments['grayscaleMode']): GrayImage {
  const n = img.width * img.height;
  const data = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const r = img.data[i * 3], g = img.data[i * 3 + 1], b = img.data[i * 3 + 2];
    switch (mode) {
      case 'average': data[i] = (r + g + b) / 3; break;
      case 'red': data[i] = r; break;
      case 'green': data[i] = g; break;
      case 'blue': data[i] = b; break;
      default: data[i] = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }
  }
  return { width: img.width, height: img.height, data };
}

/** Desenfoque gaussiano separable (radio en píxeles) */
export function gaussianBlur(img: GrayImage, radius: number): GrayImage {
  if (radius <= 0.01) return img;
  const { width: w, height: h } = img;
  const sigma = Math.max(0.5, radius);
  const k = Math.ceil(sigma * 2.5);
  const kernel: number[] = [];
  let sum = 0;
  for (let i = -k; i <= k; i++) { const v = Math.exp(-(i * i) / (2 * sigma * sigma)); kernel.push(v); sum += v; }
  for (let i = 0; i < kernel.length; i++) kernel[i] /= sum;
  const tmp = new Float32Array(w * h);
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let s = 0;
    for (let i = -k; i <= k; i++) s += img.data[y * w + Math.min(w - 1, Math.max(0, x + i))] * kernel[i + k];
    tmp[y * w + x] = s;
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let s = 0;
    for (let i = -k; i <= k; i++) s += tmp[Math.min(h - 1, Math.max(0, y + i)) * w + x] * kernel[i + k];
    out[y * w + x] = s;
  }
  return { width: w, height: h, data: out };
}

/** Filtro de mediana 3×3 (reduce ruido conservando bordes) mezclado según intensidad */
function denoise(img: GrayImage, amount: number): GrayImage {
  if (amount <= 0) return img;
  const { width: w, height: h, data } = img;
  const out = new Float32Array(w * h);
  const win = new Array<number>(9);
  const mix = amount / 100;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let n = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      win[n++] = data[Math.min(h - 1, Math.max(0, y + dy)) * w + Math.min(w - 1, Math.max(0, x + dx))];
    }
    win.sort((a, b) => a - b);
    out[y * w + x] = data[y * w + x] * (1 - mix) + win[4] * mix;
  }
  return { width: w, height: h, data: out };
}

function percentile(data: Float32Array, p: number): number {
  const hist = new Uint32Array(1024);
  for (let i = 0; i < data.length; i++) hist[Math.min(1023, Math.max(0, Math.floor(data[i] * 1023)))]++;
  const target = data.length * p;
  let acc = 0;
  for (let i = 0; i < 1024; i++) { acc += hist[i]; if (acc >= target) return i / 1023; }
  return 1;
}

/** Aplica todos los ajustes de imagen. Devuelve brillo 0..1 (1 = blanco = fino) */
export function applyAdjustments(gray: GrayImage, a: ImageAdjustments): GrayImage {
  let img: GrayImage = { width: gray.width, height: gray.height, data: new Float32Array(gray.data) };
  img = denoise(img, a.denoise);
  if (a.blur > 0) img = gaussianBlur(img, a.blur);
  if (a.sharpen > 0) {
    const blurred = gaussianBlur(img, 1.2);
    const amt = (a.sharpen / 100) * 1.5;
    for (let i = 0; i < img.data.length; i++) img.data[i] = img.data[i] + (img.data[i] - blurred.data[i]) * amt;
  }
  const d = img.data;
  // niveles: punto negro/blanco manual o automático (percentiles 1% / 99%)
  let lo = a.blackPoint / 100, hi = a.whitePoint / 100;
  if (a.autoLevels) { lo = Math.max(lo, percentile(d, 0.01)); hi = Math.min(hi, percentile(d, 0.99)); }
  if (hi - lo < 0.02) { lo = 0; hi = 1; }
  const exposure = Math.pow(2, a.exposure);
  const contrast = a.contrast / 100;
  const cf = contrast >= 0 ? 1 + contrast * 2 : 1 + contrast;
  const bright = a.brightness / 200;
  const invGamma = 1 / Math.max(0.05, a.gamma);
  const sh = a.shadows / 100, hl = a.highlights / 100;
  for (let i = 0; i < d.length; i++) {
    let v = (d[i] - lo) / (hi - lo);
    v = clamp01(v) * exposure;
    v = (v - 0.5) * cf + 0.5 + bright;
    v = clamp01(v);
    // sombras / altas luces (curva suave)
    if (sh !== 0) v = clamp01(v + sh * 0.5 * (1 - v) * (1 - v) * (v < 0.5 ? 1 : (1 - v) * 2));
    if (hl !== 0) v = clamp01(v + hl * 0.5 * v * v * (v > 0.5 ? 1 : v * 2));
    v = Math.pow(v, invGamma);
    d[i] = v;
  }
  if (a.equalize > 0) {
    const hist = new Float32Array(256);
    for (let i = 0; i < d.length; i++) hist[Math.min(255, Math.floor(d[i] * 255))]++;
    const cdf = new Float32Array(256);
    let acc = 0;
    for (let i = 0; i < 256; i++) { acc += hist[i]; cdf[i] = acc / d.length; }
    const m = a.equalize / 100;
    for (let i = 0; i < d.length; i++) d[i] = d[i] * (1 - m) + cdf[Math.min(255, Math.floor(d[i] * 255))] * m;
  }
  if (a.vignette > 0) {
    const { width: w, height: h } = img;
    const s = a.vignette / 100;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = (x / (w - 1)) * 2 - 1, dy = (y / (h - 1)) * 2 - 1;
      const r = Math.min(1, Math.sqrt(dx * dx + dy * dy) / Math.SQRT2);
      d[y * w + x] = clamp01(d[y * w + x] * (1 - s * r * r));
    }
  }
  if (a.invert) for (let i = 0; i < d.length; i++) d[i] = 1 - d[i];
  for (let i = 0; i < d.length; i++) d[i] = clamp01(d[i]);
  return img;
}

/** Histograma (64 barras) para el gráfico del editor */
export function histogram(img: GrayImage, bins = 64): number[] {
  const h = new Array(bins).fill(0);
  for (let i = 0; i < img.data.length; i++) h[Math.min(bins - 1, Math.floor(img.data[i] * bins))]++;
  return h;
}
