// Tipos del motor de litofanías (sin dependencias: se puede probar en Node)

export type LayoutKind = 'flat' | 'arc' | 'cylinder' | 'polygon' | 'wave' | 'sphere';

export type MaskKind =
  | 'rect' | 'rounded' | 'circle' | 'oval' | 'heart' | 'star' | 'hexagon'
  | 'octagon' | 'diamond' | 'cloud' | 'arch' | 'gothic' | 'moon';

export interface ShapeDefinition {
  id: string;
  nameEs: string;
  nameEn: string;
  layout: LayoutKind;
  mask: MaskKind;
  /** Ángulo de curvatura en grados (arc) */
  arcDegrees?: number;
  /** Lados (polygon) */
  sides?: number;
  /** Marco incluido por defecto */
  defaultFrame?: boolean;
  defaultWidth: number;
  defaultHeight: number;
  /** Relación de aspecto fija (circle, heart…) => alto = ancho */
  squareOnly?: boolean;
  /** Admite base con hueco para luz LED */
  supportsBase: boolean;
  category: 'plana' | 'curva' | 'lampara' | 'decorativa';
}

export interface ImageAdjustments {
  brightness: number;   // -100..100
  contrast: number;     // -100..100
  gamma: number;        // 0.3..3
  exposure: number;     // -2..2 (pasos)
  shadows: number;      // -100..100
  highlights: number;   // -100..100
  sharpen: number;      // 0..100
  blur: number;         // 0..10 px
  denoise: number;      // 0..100
  blackPoint: number;   // 0..100
  whitePoint: number;   // 0..100
  autoLevels: boolean;
  equalize: number;     // 0..100 (ecualización de histograma)
  invert: boolean;
  vignette: number;     // 0..100
  grayscaleMode: 'luminance' | 'average' | 'red' | 'green' | 'blue';
}

export interface CropSettings {
  zoom: number;      // 1..4
  offsetX: number;   // -1..1
  offsetY: number;   // -1..1
  rotation: 0 | 90 | 180 | 270;
  flipH: boolean;
  flipV: boolean;
}

export interface TextSettings {
  enabled: boolean;
  text: string;
  font: string;
  sizeMm: number;
  bold: boolean;
  position: 'top' | 'bottom' | 'center' | 'custom';
  customY: number;   // 0..1
  /** relieve: el texto sale oscuro (grueso) o claro (fino) al iluminar */
  style: 'dark' | 'light';
  /** banda sólida detrás del texto */
  banner: boolean;
}

export interface FrameSettings {
  enabled: boolean;
  widthMm: number;
  /** grosor del marco (mm). Si es mayor que el máximo de la litofanía, sobresale */
  thicknessMm: number;
  style: 'solid' | 'double' | 'dotted' | 'rounded';
}

export interface PrintSettings {
  widthMm: number;
  heightMm: number;
  minThicknessMm: number;   // zonas claras
  maxThicknessMm: number;   // zonas oscuras
  resolutionMm: number;     // tamaño de celda (calidad)
  /** Curva de luz: lineal o logarítmica (más natural con luz LED) */
  thicknessCurve: 'linear' | 'log';
  mirror: boolean;          // relieve hacia dentro (luz por delante)
  colorMode: 'mono' | 'cmyk';
  colorLayerMaxMm: number;  // grosor máximo de cada capa de color
  includeBase: boolean;
  baseHeightMm: number;
  ledHoleDiameterMm: number;
  layerHeightMm: number;
  infillPercent: number;
}

export interface LithophaneSettings {
  shapeId: string;
  adjustments: ImageAdjustments;
  crop: CropSettings;
  text: TextSettings;
  frame: FrameSettings;
  print: PrintSettings;
}

/** Imagen en escala de grises 0 (negro) .. 1 (blanco) */
export interface GrayImage {
  width: number;
  height: number;
  data: Float32Array;
}

/** Imagen RGB 0..1 */
export interface RgbImage {
  width: number;
  height: number;
  data: Float32Array; // r,g,b intercalados
}

export interface MeshPart {
  name: string;
  /** Triángulos sin indexar: 9 floats por triángulo (mm) */
  triangles: Float32Array;
  /** Color sugerido del filamento */
  color: string;
}

export interface LithophaneEstimate {
  volumeCm3: number;
  weightG: number;
  filamentM: number;
  printHours: number;
  energyKwh: number;
  layers: number;
  triangles: number;
  bbox: { x: number; y: number; z: number };
  perPart: { name: string; volumeCm3: number; weightG: number }[];
}
