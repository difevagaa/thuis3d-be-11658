import type { MaskKind, ShapeDefinition } from './types';

/** Catálogo de formas disponibles en el estudio */
export const SHAPES: ShapeDefinition[] = [
  // Planas
  { id: 'flat_rectangle', nameEs: 'Rectangular plana', nameEn: 'Flat rectangle', layout: 'flat', mask: 'rect', defaultWidth: 150, defaultHeight: 100, supportsBase: true, category: 'plana' },
  { id: 'flat_square', nameEs: 'Cuadrada plana', nameEn: 'Flat square', layout: 'flat', mask: 'rect', defaultWidth: 100, defaultHeight: 100, supportsBase: true, category: 'plana' },
  { id: 'portrait', nameEs: 'Retrato', nameEn: 'Portrait', layout: 'flat', mask: 'rect', defaultWidth: 100, defaultHeight: 150, supportsBase: true, category: 'plana' },
  { id: 'panoramic', nameEs: 'Panorámica', nameEn: 'Panoramic', layout: 'flat', mask: 'rect', defaultWidth: 200, defaultHeight: 80, supportsBase: true, category: 'plana' },
  { id: 'rounded', nameEs: 'Esquinas redondeadas', nameEn: 'Rounded corners', layout: 'flat', mask: 'rounded', defaultWidth: 120, defaultHeight: 100, supportsBase: true, category: 'plana' },
  { id: 'framed_square', nameEs: 'Con marco', nameEn: 'Framed', layout: 'flat', mask: 'rect', defaultFrame: true, defaultWidth: 120, defaultHeight: 120, supportsBase: true, category: 'plana' },
  // Decorativas (máscara)
  { id: 'circular', nameEs: 'Circular', nameEn: 'Circle', layout: 'flat', mask: 'circle', squareOnly: true, defaultWidth: 110, defaultHeight: 110, supportsBase: true, category: 'decorativa' },
  { id: 'flat_oval', nameEs: 'Ovalada', nameEn: 'Oval', layout: 'flat', mask: 'oval', defaultWidth: 100, defaultHeight: 130, supportsBase: true, category: 'decorativa' },
  { id: 'heart', nameEs: 'Corazón', nameEn: 'Heart', layout: 'flat', mask: 'heart', squareOnly: true, defaultWidth: 120, defaultHeight: 120, supportsBase: true, category: 'decorativa' },
  { id: 'star', nameEs: 'Estrella', nameEn: 'Star', layout: 'flat', mask: 'star', squareOnly: true, defaultWidth: 130, defaultHeight: 130, supportsBase: true, category: 'decorativa' },
  { id: 'hexagon_flat', nameEs: 'Hexágono', nameEn: 'Hexagon', layout: 'flat', mask: 'hexagon', squareOnly: true, defaultWidth: 120, defaultHeight: 120, supportsBase: true, category: 'decorativa' },
  { id: 'diamond', nameEs: 'Diamante', nameEn: 'Diamond', layout: 'flat', mask: 'diamond', defaultWidth: 110, defaultHeight: 140, supportsBase: true, category: 'decorativa' },
  { id: 'cloud', nameEs: 'Nube', nameEn: 'Cloud', layout: 'flat', mask: 'cloud', defaultWidth: 150, defaultHeight: 100, supportsBase: true, category: 'decorativa' },
  { id: 'arch', nameEs: 'Arco', nameEn: 'Arch', layout: 'flat', mask: 'arch', defaultWidth: 100, defaultHeight: 140, supportsBase: true, category: 'decorativa' },
  { id: 'gothic', nameEs: 'Ventana gótica', nameEn: 'Gothic window', layout: 'flat', mask: 'gothic', defaultWidth: 100, defaultHeight: 150, supportsBase: true, category: 'decorativa' },
  { id: 'crescent', nameEs: 'Media luna', nameEn: 'Crescent', layout: 'flat', mask: 'moon', squareOnly: true, defaultWidth: 120, defaultHeight: 120, supportsBase: true, category: 'decorativa' },
  // Curvas
  { id: 'curved_soft', nameEs: 'Curva suave (60°)', nameEn: 'Soft curve (60°)', layout: 'arc', mask: 'rect', arcDegrees: 60, defaultWidth: 150, defaultHeight: 100, supportsBase: true, category: 'curva' },
  { id: 'curved_deep', nameEs: 'Curva pronunciada (120°)', nameEn: 'Deep curve (120°)', layout: 'arc', mask: 'rect', arcDegrees: 120, defaultWidth: 160, defaultHeight: 100, supportsBase: false, category: 'curva' },
  { id: 'half_cylinder', nameEs: 'Semicilindro (180°)', nameEn: 'Half cylinder (180°)', layout: 'arc', mask: 'rect', arcDegrees: 180, defaultWidth: 180, defaultHeight: 110, supportsBase: false, category: 'curva' },
  { id: 'wave', nameEs: 'Ondulada', nameEn: 'Wave', layout: 'wave', mask: 'rect', defaultWidth: 160, defaultHeight: 100, supportsBase: false, category: 'curva' },
  // Lámparas cerradas
  { id: 'cylinder', nameEs: 'Lámpara cilíndrica', nameEn: 'Cylinder lamp', layout: 'cylinder', mask: 'rect', defaultWidth: 250, defaultHeight: 120, supportsBase: true, category: 'lampara' },
  { id: 'hexagonal', nameEs: 'Lámpara hexagonal', nameEn: 'Hexagonal lamp', layout: 'polygon', mask: 'rect', sides: 6, defaultWidth: 240, defaultHeight: 120, supportsBase: true, category: 'lampara' },
  { id: 'octagonal', nameEs: 'Lámpara octogonal', nameEn: 'Octagonal lamp', layout: 'polygon', mask: 'rect', sides: 8, defaultWidth: 240, defaultHeight: 120, supportsBase: true, category: 'lampara' },
  { id: 'square_box', nameEs: 'Lámpara cubo (4 caras)', nameEn: 'Box lamp (4 sides)', layout: 'polygon', mask: 'rect', sides: 4, defaultWidth: 320, defaultHeight: 100, supportsBase: true, category: 'lampara' },
  { id: 'moon', nameEs: 'Esfera / lámpara luna', nameEn: 'Sphere / moon lamp', layout: 'sphere', mask: 'rect', defaultWidth: 300, defaultHeight: 120, supportsBase: true, category: 'lampara' },
];

/** Equivalencias con los tipos guardados en la tabla lithophany_lamp_templates */
const DB_ALIASES: Record<string, string> = {
  flat_square: 'flat_square', flat_rectangle: 'flat_rectangle', minimalist: 'flat_rectangle',
  panoramic: 'panoramic', portrait: 'portrait', framed_square: 'framed_square', ornamental: 'framed_square',
  flat_oval: 'flat_oval', oval: 'flat_oval', heart: 'heart', star: 'star', diamond: 'diamond', cloud: 'cloud',
  circular: 'circular', circle: 'circular', arch: 'arch', gothic: 'gothic',
  curved: 'curved_soft', curved_soft: 'curved_soft', curved_deep: 'curved_deep', arc: 'curved_soft',
  wave: 'wave', half_cylinder: 'half_cylinder',
  cylinder: 'cylinder', cylindrical: 'cylinder', cylinder_small: 'cylinder', cylinder_medium: 'cylinder', cylinder_large: 'cylinder',
  hexagonal: 'hexagonal', hexagon: 'hexagonal', octagonal: 'octagonal', octagon: 'octagonal',
  moon: 'moon', sphere: 'moon', square_flat: 'flat_square', rounded: 'rounded', crescent: 'crescent',
  square_box: 'square_box', box: 'square_box', hexagon_flat: 'hexagon_flat',
};

export function getShape(id: string | null | undefined): ShapeDefinition {
  const key = DB_ALIASES[(id || '').toLowerCase()] || id;
  return SHAPES.find((s) => s.id === key) || SHAPES[0];
}

/**
 * Devuelve true si el punto (u,v) en [0,1]² (v=0 abajo) está dentro de la máscara.
 * aspect = ancho/alto, para que círculos y estrellas no se deformen.
 */
export function maskContains(mask: MaskKind, u: number, v: number, aspect = 1, cornerRadius = 0.12): boolean {
  const x = u * 2 - 1;       // -1..1
  const y = v * 2 - 1;       // -1..1 (arriba positivo)
  switch (mask) {
    case 'rect':
      return true;
    case 'rounded': {
      const r = cornerRadius * 2;
      const ax = Math.abs(x) * aspect, ay = Math.abs(y);
      const lx = aspect - r, ly = 1 - r;
      if (ax <= lx || ay <= ly) return true;
      return (ax - lx) ** 2 + (ay - ly) ** 2 <= r * r;
    }
    case 'circle':
    case 'oval':
      return x * x + y * y <= 1;
    case 'heart': {
      // Curva implícita del corazón escalada a [-1,1]
      const hx = x * 1.25, hy = y * 1.25 + 0.25;
      const a = hx * hx + hy * hy - 1;
      return a * a * a - hx * hx * hy * hy * hy <= 0;
    }
    case 'star': {
      // estrella de 5 puntas: test punto-en-polígono con 10 vértices
      const pts: [number, number][] = [];
      for (let k = 0; k < 10; k++) {
        const a = Math.PI / 2 + (k * Math.PI) / 5;
        const r = k % 2 === 0 ? 1 : 0.42;
        pts.push([r * Math.cos(a), r * Math.sin(a) - 0.08]);
      }
      let inside = false;
      for (let a = 0, b = pts.length - 1; a < pts.length; b = a++) {
        const [xa, ya] = pts[a], [xb, yb] = pts[b];
        if ((ya > y) !== (yb > y) && x < ((xb - xa) * (y - ya)) / (yb - ya) + xa) inside = !inside;
      }
      return inside;
    }
    case 'hexagon':
    case 'octagon': {
      const n = mask === 'hexagon' ? 6 : 8;
      const ang = Math.atan2(y, x);
      const r = Math.hypot(x, y);
      const sector = (2 * Math.PI) / n;
      const a = ((ang % sector) + sector) % sector - sector / 2;
      return r * Math.cos(a) <= Math.cos(sector / 2);
    }
    case 'diamond':
      return Math.abs(x) + Math.abs(y) <= 1;
    case 'cloud': {
      const circles: [number, number, number][] = [
        [-0.55, -0.2, 0.42], [0.0, 0.15, 0.6], [0.55, -0.15, 0.45], [-0.2, -0.45, 0.45], [0.3, -0.45, 0.45],
      ];
      return circles.some(([cx, cy, cr]) => (x - cx) ** 2 + (y - cy) ** 2 <= cr * cr);
    }
    case 'arch': {
      // semicírculo superior con radio = medio ancho
      const radiusY = Math.min(1, aspect); // semicírculo con radio = medio ancho
      const top = 1 - radiusY;
      if (y <= top) return true;
      return x * x + ((y - top) / radiusY) ** 2 <= 1;
    }
    case 'gothic': {
      const radiusY = Math.min(1, aspect * 1.2);
      const top = 1 - radiusY;
      if (y <= top) return true;
      const t = (y - top) / radiusY; // 0..1
      // arco ojival: dos arcos que se cruzan en la punta
      const half = Math.sqrt(Math.max(0, 1 - t * t)) * (1 - 0.35 * t);
      return Math.abs(x) <= half;
    }
    case 'moon': {
      const outer = x * x + y * y <= 1;
      const inner = (x - 0.45) ** 2 + (y - 0.15) ** 2 <= 0.72;
      return outer && !inner;
    }
    default:
      return true;
  }
}
