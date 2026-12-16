import type { ShapeDefinition } from './types';

/**
 * Generación de mallas cerradas (watertight) a partir de un mapa de alturas por celdas.
 *
 * Espacio de parámetros: u (mm a lo largo del ancho), v (mm de abajo a arriba),
 * d (mm de grosor, 0 = cara plana, positivo = relieve).
 * Cada celda incluida es una columna entre d=bottom y d=top. Los vértices de las
 * esquinas se comparten (media de las celdas vecinas), así la superficie es suave y
 * las paredes solo se crean en el contorno de la máscara → malla cerrada.
 */

export type MapFn = (u: number, v: number, d: number, out: number[]) => void;

export interface CellField {
  nx: number;
  ny: number;
  /** fila 0 = parte superior de la imagen */
  include: Uint8Array;
  bottom: Float32Array;
  top: Float32Array;
}

export function buildFieldMesh(field: CellField, cell: number, height: number, map: MapFn, wrapX: boolean): Float32Array {
  const { nx, ny, include, bottom, top } = field;
  const vnx = wrapX ? nx : nx + 1; // columnas de vértices
  const vny = ny + 1;
  const vTop = new Float32Array(vnx * vny);
  const vBot = new Float32Array(vnx * vny);
  const vCnt = new Uint8Array(vnx * vny);

  const vid = (i: number, j: number) => (wrapX ? ((i % nx) + nx) % nx : i) + j * vnx;

  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      const c = j * nx + i;
      if (!include[c]) continue;
      const t = top[c], b = bottom[c];
      for (const [di, dj] of [[0, 0], [1, 0], [0, 1], [1, 1]]) {
        const k = vid(i + di, j + dj);
        vTop[k] += t; vBot[k] += b; vCnt[k]++;
      }
    }
  }
  for (let k = 0; k < vTop.length; k++) if (vCnt[k]) { vTop[k] /= vCnt[k]; vBot[k] /= vCnt[k]; }

  // posiciones 3D (calculadas una vez por vértice)
  const posTop = new Float32Array(vnx * vny * 3);
  const posBot = new Float32Array(vnx * vny * 3);
  const tmp = [0, 0, 0];
  for (let j = 0; j < vny; j++) {
    const v = height * (1 - j / ny);
    for (let i = 0; i < vnx; i++) {
      const k = i + j * vnx;
      if (!vCnt[k]) continue;
      const u = i * cell;
      map(u, v, vTop[k], tmp); posTop[k * 3] = tmp[0]; posTop[k * 3 + 1] = tmp[1]; posTop[k * 3 + 2] = tmp[2];
      map(u, v, vBot[k], tmp); posBot[k * 3] = tmp[0]; posBot[k * 3 + 1] = tmp[1]; posBot[k * 3 + 2] = tmp[2];
    }
  }

  // contar triángulos para reservar memoria exacta
  const isIn = (i: number, j: number) => {
    if (j < 0 || j >= ny) return false;
    if (wrapX) i = ((i % nx) + nx) % nx; else if (i < 0 || i >= nx) return false;
    return include[j * nx + i] === 1;
  };
  let triCount = 0;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    if (!include[j * nx + i]) continue;
    triCount += 4;
    if (!isIn(i - 1, j)) triCount += 2;
    if (!isIn(i + 1, j)) triCount += 2;
    if (!isIn(i, j - 1)) triCount += 2;
    if (!isIn(i, j + 1)) triCount += 2;
  }
  const out = new Float32Array(triCount * 9);
  let o = 0;
  const put = (arr: Float32Array, k: number) => { out[o++] = arr[k * 3]; out[o++] = arr[k * 3 + 1]; out[o++] = arr[k * 3 + 2]; };

  // En el espacio de parámetros (u derecha, v arriba, d hacia fuera):
  // a=(i,j+1) abajo-izq, b=(i+1,j+1) abajo-der, c=(i+1,j) arriba-der, e=(i,j) arriba-izq
  for (let j = 0; j < ny; j++) {
    for (let i = 0; i < nx; i++) {
      if (!include[j * nx + i]) continue;
      const a = vid(i, j + 1), b = vid(i + 1, j + 1), c = vid(i + 1, j), e = vid(i, j);
      // cara superior (normal +d): a,b,c / a,c,e (antihorario visto desde +d)
      put(posTop, a); put(posTop, b); put(posTop, c);
      put(posTop, a); put(posTop, c); put(posTop, e);
      // cara inferior (normal -d)
      put(posBot, a); put(posBot, c); put(posBot, b);
      put(posBot, a); put(posBot, e); put(posBot, c);
      // paredes del contorno
      if (!isIn(i - 1, j)) { // izquierda (normal -u): arista e→a
        put(posTop, e); put(posBot, a); put(posTop, a);
        put(posTop, e); put(posBot, e); put(posBot, a);
      }
      if (!isIn(i + 1, j)) { // derecha (normal +u): arista b→c
        put(posTop, b); put(posBot, c); put(posTop, c);
        put(posTop, b); put(posBot, b); put(posBot, c);
      }
      if (!isIn(i, j + 1)) { // abajo (normal -v): arista a→b
        put(posTop, a); put(posBot, b); put(posTop, b);
        put(posTop, a); put(posBot, a); put(posBot, b);
      }
      if (!isIn(i, j - 1)) { // arriba (normal +v): arista c→e
        put(posTop, c); put(posBot, e); put(posTop, e);
        put(posTop, c); put(posBot, c); put(posBot, e);
      }
    }
  }
  return orientOutward(out);
}

/** Volumen con signo (mm³) */
export function signedVolume(tris: Float32Array): number {
  let v = 0;
  for (let k = 0; k < tris.length; k += 9) {
    const ax = tris[k], ay = tris[k + 1], az = tris[k + 2];
    const bx = tris[k + 3], by = tris[k + 4], bz = tris[k + 5];
    const cx = tris[k + 6], cy = tris[k + 7], cz = tris[k + 8];
    v += ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx);
  }
  return v / 6;
}

/** Si la transformación invirtió la orientación, gira todos los triángulos */
export function orientOutward(tris: Float32Array): Float32Array {
  if (signedVolume(tris) < 0) {
    for (let k = 0; k < tris.length; k += 9) {
      for (let c = 0; c < 3; c++) { const t = tris[k + 3 + c]; tris[k + 3 + c] = tris[k + 6 + c]; tris[k + 6 + c] = t; }
    }
  }
  return tris;
}

export interface LayoutInfo {
  map: MapFn;
  wrapX: boolean;
  /** radio interior (lámparas cerradas) para la base */
  innerRadius?: number;
}

/**
 * Transformación del espacio (u,v,d) a XYZ en mm (Z arriba) según la forma.
 * El relieve queda por fuera, y la imagen se lee correctamente desde fuera.
 */
export function createLayout(shape: ShapeDefinition, width: number, height: number, inward: boolean): LayoutInfo {
  const s = inward ? -1 : 1;
  switch (shape.layout) {
    case 'arc': {
      const theta = ((shape.arcDegrees || 90) * Math.PI) / 180;
      const R = width / theta;
      return {
        wrapX: false,
        map: (u, v, d, o) => {
          const a = theta / 2 - u / R;
          const r = R + s * d;
          o[0] = r * Math.sin(a); o[1] = r * Math.cos(a) - R; o[2] = v;
        },
      };
    }
    case 'cylinder': {
      const R = width / (2 * Math.PI);
      return {
        wrapX: true, innerRadius: R,
        map: (u, v, d, o) => {
          const a = -u / R;
          const r = R + s * d;
          o[0] = r * Math.cos(a); o[1] = r * Math.sin(a); o[2] = v;
        },
      };
    }
    case 'polygon': {
      const n = Math.max(3, shape.sides || 6);
      const side = width / n;
      const Rc = side / (2 * Math.sin(Math.PI / n));
      const apothem = side / (2 * Math.tan(Math.PI / n));
      const vert = (k: number) => { const a = -k * (2 * Math.PI) / n + Math.PI / n; return [Rc * Math.cos(a), Rc * Math.sin(a)]; };
      return {
        wrapX: true, innerRadius: apothem,
        map: (u, v, d, o) => {
          const pos = ((u % width) + width) % width;
          let k = Math.floor(pos / side + 1e-6);
          let t = pos - k * side;
          if (k >= n) { k = n - 1; t = side; }
          const [x0, y0] = vert(k);
          const [x1, y1] = vert(k + 1);
          const f = t / side;
          const px = x0 + (x1 - x0) * f, py = y0 + (y1 - y0) * f;
          // normal exterior del lado; en las esquinas se usa la bisectriz (inglete)
          const mid = -(k + 0.5) * (2 * Math.PI) / n + Math.PI / n;
          let nx = Math.cos(mid), ny = Math.sin(mid);
          const eps = side * 1e-4;
          if (t < eps || t > side - eps) {
            const corner = t < eps ? k : k + 1;
            const ca = -corner * (2 * Math.PI) / n + Math.PI / n;
            const scale = 1 / Math.cos(Math.PI / n);
            nx = Math.cos(ca) * scale; ny = Math.sin(ca) * scale;
          }
          o[0] = px + nx * s * d; o[1] = py + ny * s * d; o[2] = v;
        },
      };
    }
    case 'wave': {
      const amp = Math.min(12, width * 0.06);
      const waves = 2;
      const k = (2 * Math.PI * waves) / width;
      return {
        wrapX: false,
        map: (u, v, d, o) => {
          const y = amp * Math.sin(k * u);
          const dy = amp * k * Math.cos(k * u);
          const len = Math.hypot(1, dy);
          // normal (−dy, 1)/len hacia el exterior (−Y como las planas)
          const nx = dy / len, ny = -1 / len;
          o[0] = u + nx * s * d; o[1] = y + ny * s * d; o[2] = v;
        },
      };
    }
    case 'sphere': {
      const R = width / (2 * Math.PI);
      const span = Math.min(height / R, (150 * Math.PI) / 180);
      const latMin = -span * 0.45;
      const zOffset = -R * Math.sin(latMin);
      return {
        wrapX: true, innerRadius: R * Math.cos(latMin),
        map: (u, v, d, o) => {
          const lon = -u / R;
          const lat = latMin + (v / height) * span;
          const r = R + s * d;
          o[0] = r * Math.cos(lat) * Math.cos(lon);
          o[1] = r * Math.cos(lat) * Math.sin(lon);
          o[2] = r * Math.sin(lat) + zOffset;
        },
      };
    }
    default:
      return {
        wrapX: false,
        map: (u, v, d, o) => { o[0] = u; o[1] = -s * d; o[2] = v; },
      };
  }
}

// ---------- piezas sencillas para bases ----------

function pushQuad(arr: number[], a: number[], b: number[], c: number[], d: number[]) {
  arr.push(...a, ...b, ...c, ...a, ...c, ...d);
}

/** Caja cerrada entre dos esquinas */
export function box(x0: number, y0: number, z0: number, x1: number, y1: number, z1: number): Float32Array {
  const p = (x: number, y: number, z: number) => [x, y, z];
  const A = p(x0, y0, z0), B = p(x1, y0, z0), C = p(x1, y1, z0), D = p(x0, y1, z0);
  const E = p(x0, y0, z1), F = p(x1, y0, z1), G = p(x1, y1, z1), H = p(x0, y1, z1);
  const t: number[] = [];
  pushQuad(t, A, D, C, B); // abajo
  pushQuad(t, E, F, G, H); // arriba
  pushQuad(t, A, B, F, E); // frente
  pushQuad(t, B, C, G, F);
  pushQuad(t, C, D, H, G);
  pushQuad(t, D, A, E, H);
  return orientOutward(new Float32Array(t));
}

/** Anillo cerrado (tubo) entre radios rIn y rOut, de z0 a z1 */
export function ring(rIn: number, rOut: number, z0: number, z1: number, segments = 96): Float32Array {
  const t: number[] = [];
  for (let k = 0; k < segments; k++) {
    const a0 = (k / segments) * Math.PI * 2, a1 = ((k + 1) / segments) * Math.PI * 2;
    const P = (r: number, a: number, z: number) => [r * Math.cos(a), r * Math.sin(a), z];
    // exterior
    pushQuad(t, P(rOut, a0, z0), P(rOut, a1, z0), P(rOut, a1, z1), P(rOut, a0, z1));
    // interior
    pushQuad(t, P(rIn, a1, z0), P(rIn, a0, z0), P(rIn, a0, z1), P(rIn, a1, z1));
    // tapa superior
    pushQuad(t, P(rIn, a0, z1), P(rOut, a0, z1), P(rOut, a1, z1), P(rIn, a1, z1));
    // tapa inferior
    pushQuad(t, P(rIn, a1, z0), P(rOut, a1, z0), P(rOut, a0, z0), P(rIn, a0, z0));
  }
  return orientOutward(new Float32Array(t));
}

export function concat(parts: Float32Array[]): Float32Array {
  const len = parts.reduce((s, p) => s + p.length, 0);
  const out = new Float32Array(len);
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
}

export function translate(tris: Float32Array, dx: number, dy: number, dz: number): Float32Array {
  for (let k = 0; k < tris.length; k += 3) { tris[k] += dx; tris[k + 1] += dy; tris[k + 2] += dz; }
  return tris;
}

export function bounds(tris: Float32Array) {
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let k = 0; k < tris.length; k += 3) {
    for (let c = 0; c < 3; c++) { const v = tris[k + c]; if (v < min[c]) min[c] = v; if (v > max[c]) max[c] = v; }
  }
  return { min, max };
}
