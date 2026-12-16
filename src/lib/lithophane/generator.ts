import { getShape, maskContains } from './shapes';
import { applyAdjustments, cropAndResample, toGray } from './image';
import { box, bounds, buildFieldMesh, createLayout, ring, signedVolume, translate, concat } from './mesh';
import type {
  FrameSettings, GrayImage, LithophaneEstimate, LithophaneSettings, MeshPart, PrintSettings, RgbImage, TextSettings,
} from './types';

export const DEFAULT_PRINT: PrintSettings = {
  widthMm: 150, heightMm: 100, minThicknessMm: 0.8, maxThicknessMm: 3.0, resolutionMm: 0.3,
  thicknessCurve: 'log', mirror: false, colorMode: 'mono', colorLayerMaxMm: 0.6,
  includeBase: true, baseHeightMm: 10, ledHoleDiameterMm: 16, layerHeightMm: 0.12, infillPercent: 100,
};
export const DEFAULT_TEXT: TextSettings = {
  enabled: false, text: '', font: 'Georgia', sizeMm: 10, bold: true, position: 'bottom', customY: 0.85, style: 'dark', banner: false,
};
export const DEFAULT_FRAME: FrameSettings = { enabled: false, widthMm: 5, thicknessMm: 4, style: 'solid' };

/** Límite de celdas para que el navegador no se quede sin memoria (~1,6 M triángulos) */
export const MAX_CELLS = 420_000;

export function gridSize(print: PrintSettings) {
  let cell = Math.max(0.15, print.resolutionMm);
  let nx = Math.round(print.widthMm / cell), ny = Math.round(print.heightMm / cell);
  if (nx * ny > MAX_CELLS) {
    const f = Math.sqrt((nx * ny) / MAX_CELLS);
    cell *= f;
    nx = Math.round(print.widthMm / cell); ny = Math.round(print.heightMm / cell);
  }
  return { nx: Math.max(4, nx), ny: Math.max(4, ny), cell: print.widthMm / Math.max(4, nx), cellY: print.heightMm / Math.max(4, ny) };
}

/** Grosor 0..1 a partir del brillo 0..1 (1 = blanco = fino) */
export function brightnessToDepth(b: number, curve: PrintSettings['thicknessCurve']): number {
  if (curve === 'log') {
    // La luz atraviesa el plástico de forma exponencial: compensar con log
    const minB = 0.03;
    return Math.log(1 / Math.max(minB, b)) / Math.log(1 / minB);
  }
  return 1 - b;
}

/** Distancia (en celdas) al exterior de la máscara, aproximación chamfer 3-4 */
function distanceToOutside(include: Uint8Array, nx: number, ny: number, wrapX: boolean): Float32Array {
  const INF = 1e9;
  const d = new Float32Array(nx * ny);
  for (let k = 0; k < d.length; k++) d[k] = include[k] ? INF : 0;
  const get = (i: number, j: number) => {
    if (j < 0 || j >= ny) return 0;
    if (wrapX) i = ((i % nx) + nx) % nx; else if (i < 0 || i >= nx) return 0;
    return d[j * nx + i];
  };
  for (let pass = 0; pass < 2; pass++) {
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i; if (!include[k]) continue;
      d[k] = Math.min(d[k], get(i - 1, j) + 3, get(i, j - 1) + 3, get(i - 1, j - 1) + 4, get(i + 1, j - 1) + 4);
    }
    for (let j = ny - 1; j >= 0; j--) for (let i = nx - 1; i >= 0; i--) {
      const k = j * nx + i; if (!include[k]) continue;
      d[k] = Math.min(d[k], get(i + 1, j) + 3, get(i, j + 1) + 3, get(i + 1, j + 1) + 4, get(i - 1, j + 1) + 4);
    }
  }
  for (let k = 0; k < d.length; k++) d[k] = d[k] / 3;
  return d;
}

export interface PreparedLithophane {
  nx: number;
  ny: number;
  cell: number;
  include: Uint8Array;
  /** grosor final de la litofanía blanca (mm) */
  thickness: Float32Array;
  /** brillo procesado (para el gráfico y la vista "encendida") */
  gray: GrayImage;
  /** color recortado (modo CMYK) */
  rgb: RgbImage;
}

/**
 * Prepara el mapa de grosores (sin construir la malla).
 * textMask: valores por celda (fila 0 arriba): 0 nada, 1 letra, 2 banda de fondo.
 */
export function prepareLithophane(source: RgbImage, settings: LithophaneSettings, textMask?: Uint8Array): PreparedLithophane {
  const shape = getShape(settings.shapeId);
  const print = settings.print;
  const { nx, ny, cell } = gridSize(print);
  const rgb = cropAndResample(source, nx, ny, settings.crop);
  const gray = applyAdjustments(toGray(rgb, settings.adjustments.grayscaleMode), settings.adjustments);
  const wrapX = shape.layout === 'cylinder' || shape.layout === 'polygon' || shape.layout === 'sphere';

  const include = new Uint8Array(nx * ny);
  const aspect = print.widthMm / print.heightMm;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const u = (i + 0.5) / nx, v = 1 - (j + 0.5) / ny;
    include[j * nx + i] = maskContains(shape.mask, u, v, aspect) ? 1 : 0;
  }

  const tMin = Math.max(0.4, print.minThicknessMm);
  const tMax = Math.max(tMin + 0.2, print.maxThicknessMm);
  const thickness = new Float32Array(nx * ny);
  for (let k = 0; k < thickness.length; k++) {
    thickness[k] = tMin + (tMax - tMin) * brightnessToDepth(gray.data[k], print.thicknessCurve);
  }

  // Texto
  if (settings.text.enabled && textMask) {
    for (let k = 0; k < thickness.length; k++) {
      if (!include[k]) continue;
      if (textMask[k] === 2) thickness[k] = settings.text.style === 'dark' ? tMin : tMax;
      if (textMask[k] === 1) thickness[k] = settings.text.style === 'dark' ? tMax : tMin;
    }
  }

  // Marco
  const frame = settings.frame;
  if (frame.enabled && frame.widthMm > 0) {
    const dist = distanceToOutside(include, nx, ny, wrapX);
    const w = frame.widthMm / cell;
    const ft = Math.max(tMin, frame.thicknessMm);
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i;
      if (!include[k]) continue;
      // en lámparas cerradas el marco solo va arriba y abajo
      const dd = wrapX ? Math.min(j + 0.5, ny - j - 0.5) : dist[k];
      if (dd > w) continue;
      switch (frame.style) {
        case 'double': {
          const inBand = dd <= w * 0.4 || (dd >= w * 0.65 && dd <= w);
          if (inBand) thickness[k] = ft;
          break;
        }
        case 'dotted': {
          const pitch = Math.max(2, Math.round(w * 1.2));
          const edge = dd <= w * 0.35;
          const dot = ((i % pitch) - pitch / 2) ** 2 + ((j % pitch) - pitch / 2) ** 2 <= (w * 0.35) ** 2;
          if (edge || dot) thickness[k] = ft;
          break;
        }
        case 'rounded': {
          const x = dd / w; // 0 borde .. 1 interior
          thickness[k] = Math.max(thickness[k], tMin + (ft - tMin) * Math.sqrt(Math.max(0, 1 - x * x)));
          break;
        }
        default:
          thickness[k] = ft;
      }
    }
  }
  return { nx, ny, cell, include, thickness, gray, rgb };
}

/** Construye las piezas (litofanía, capas de color y base) listas para STL */
export function buildLithophaneParts(prep: PreparedLithophane, settings: LithophaneSettings): MeshPart[] {
  const shape = getShape(settings.shapeId);
  const print = settings.print;
  const { nx, ny, cell, include, thickness } = prep;
  const width = nx * cell;
  const height = print.heightMm;
  const layout = createLayout(shape, width, height, print.mirror);
  const parts: MeshPart[] = [];

  const zeros = new Float32Array(nx * ny);
  parts.push({
    name: print.colorMode === 'cmyk' ? 'litofania_blanca' : 'litofania',
    triangles: buildFieldMesh({ nx, ny, include, bottom: zeros, top: thickness }, cell, height, layout.map, layout.wrapX),
    color: '#f5f5f0',
  });

  if (print.colorMode === 'cmyk') {
    // Capas de color detrás de la cara plana: cian, magenta, amarillo (solo la parte cromática;
    // la luminancia la aporta la litofanía blanca)
    const maxC = Math.max(0.2, print.colorLayerMaxMm);
    const minLayer = 0.08;
    const c = new Float32Array(nx * ny), m = new Float32Array(nx * ny), y = new Float32Array(nx * ny);
    for (let k = 0; k < nx * ny; k++) {
      const C = 1 - prep.rgb.data[k * 3], M = 1 - prep.rgb.data[k * 3 + 1], Y = 1 - prep.rgb.data[k * 3 + 2];
      const K = Math.min(C, M, Y);
      c[k] = (C - K) * maxC; m[k] = (M - K) * maxC; y[k] = (Y - K) * maxC;
    }
    const layers: [string, Float32Array, string][] = [['cian', c, '#00a3e0'], ['magenta', m, '#d6007e'], ['amarillo', y, '#ffd400']];
    let acc = new Float32Array(nx * ny);
    for (const [name, arr, color] of layers) {
      const inc = new Uint8Array(nx * ny);
      const bottom = new Float32Array(nx * ny), top = new Float32Array(nx * ny);
      let any = false;
      for (let k = 0; k < nx * ny; k++) {
        if (!include[k] || arr[k] < minLayer) continue;
        inc[k] = 1; any = true;
        top[k] = -acc[k]; bottom[k] = -(acc[k] + arr[k]);
      }
      const next = new Float32Array(acc);
      for (let k = 0; k < nx * ny; k++) if (inc[k]) next[k] += arr[k];
      acc = next;
      if (any) parts.push({ name: `capa_${name}`, triangles: buildFieldMesh({ nx, ny, include: inc, bottom, top }, cell, height, layout.map, layout.wrapX), color });
    }
  }

  // Litofanía a color plana: se imprime tumbada (capas de color abajo, relieve arriba)
  if (print.colorMode === 'cmyk' && shape.layout === 'flat') {
    for (const p of parts) {
      const t = p.triangles;
      for (let k = 0; k < t.length; k += 3) { const y = t[k + 1]; t[k + 1] = t[k + 2]; t[k + 2] = -y; }
    }
  }

  // Colocar sobre la cama: z mínimo = 0 y centrado en XY
  const all = bounds(concat(parts.map((p) => p.triangles)));
  const cx = (all.min[0] + all.max[0]) / 2, cy = (all.min[1] + all.max[1]) / 2;
  for (const p of parts) translate(p.triangles, -cx, -cy, -all.min[2]);

  if (print.includeBase && shape.supportsBase && !(print.colorMode === 'cmyk' && shape.layout === 'flat')) {
    const b = buildBase(parts, shape.layout, print, layout.innerRadius);
    if (b) parts.push(b);
  }
  return parts;
}

/** Base / soporte con hueco para la luz */
function buildBase(parts: MeshPart[], kind: string, print: PrintSettings, innerRadius?: number): MeshPart | null {
  const bb = bounds(concat(parts.map((p) => p.triangles)));
  const h = Math.max(6, print.baseHeightMm);
  const gap = 0.3; // holgura para encajar
  const wall = 3;
  let tris: Float32Array;
  const floorT = 3; // suelo fino: menos material y tiempo
  if (kind === 'cylinder' || kind === 'polygon' || kind === 'sphere') {
    // suelo con agujero para el LED + dos paredes que forman la ranura donde encaja la lámpara
    const outerR = Math.max(Math.abs(bb.min[0]), Math.abs(bb.max[0]), Math.abs(bb.min[1]), Math.abs(bb.max[1]));
    const inR = Math.max(print.ledHoleDiameterMm / 2 + 2 + wall, (innerRadius ?? outerR - print.maxThicknessMm) - gap);
    const floor = ring(print.ledHoleDiameterMm / 2, outerR + gap + wall, 0, floorT);
    const outer = ring(outerR + gap, outerR + gap + wall, floorT, h);
    const inner = ring(inR - wall, inR, floorT, h);
    tris = concat([floor, outer, inner]);
  } else {
    // peana recta con ranura del grosor de la litofanía y canal para tira LED
    const len = bb.max[0] - bb.min[0] + 10;
    const depthY = bb.max[1] - bb.min[1];
    const slot = depthY + gap * 2;
    const total = slot + wall * 2 + 8;
    const x0 = -len / 2, x1 = len / 2, y0 = -total / 2, y1 = total / 2;
    const plate = box(x0, y0, 0, x1, y1, floorT);
    const front = box(x0, y0, floorT, x1, -slot / 2, h);
    const back = box(x0, slot / 2, floorT, x1, y1, h);
    tris = concat([plate, front, back]);
  }
  // la base se coloca al lado de la litofanía en la cama de impresión
  const bBase = bounds(tris);
  translate(tris, 0, bb.max[1] - bBase.min[1] + 10, 0);
  return { name: 'base', triangles: tris, color: '#333333' };
}

/** Estimación de material, tiempo y consumo eléctrico */
export function estimate(parts: MeshPart[], print: PrintSettings, opts: { densityGcm3?: number; printerWatts?: number; flowMm3s?: number } = {}): LithophaneEstimate {
  const density = opts.densityGcm3 ?? 1.24;
  const watts = opts.printerWatts ?? 120;
  const flow = opts.flowMm3s ?? 3.5; // litofanías: velocidad baja para detalle
  const perPart = parts.map((p) => {
    const vol = Math.abs(signedVolume(p.triangles)) / 1000;
    const fill = p.name === 'base' ? Math.max(0.15, print.infillPercent / 100) * 0.6 + 0.25 : 1;
    return { name: p.name, volumeCm3: vol, weightG: vol * fill * density };
  });
  const all = concat(parts.map((p) => p.triangles));
  const bb = bounds(all);
  const volumeCm3 = perPart.reduce((s, p) => s + p.volumeCm3, 0);
  const weightG = perPart.reduce((s, p) => s + p.weightG, 0);
  const layers = Math.ceil((bb.max[2] - bb.min[2]) / Math.max(0.05, print.layerHeightMm));
  const extrudedMm3 = (weightG / density) * 1000;
  const colorChanges = print.colorMode === 'cmyk' ? layers * 0.15 * 60 : 0; // purgas aprox.
  const seconds = extrudedMm3 / flow + layers * 1.8 + 300 + colorChanges;
  const printHours = seconds / 3600;
  return {
    volumeCm3,
    weightG,
    filamentM: extrudedMm3 / (Math.PI * 0.875 * 0.875) / 1000,
    printHours,
    energyKwh: (printHours * watts) / 1000 + 0.05,
    layers,
    triangles: all.length / 9,
    bbox: { x: bb.max[0] - bb.min[0], y: bb.max[1] - bb.min[1], z: bb.max[2] - bb.min[2] },
    perPart,
  };
}
