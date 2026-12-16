import type { MeshPart } from './types';

/** STL binario (80 bytes cabecera + 50 bytes por triángulo) */
export function toBinarySTL(tris: Float32Array, header = 'Thuis3D lithophane'): ArrayBuffer {
  const n = tris.length / 9;
  const buf = new ArrayBuffer(84 + n * 50);
  const view = new DataView(buf);
  for (let i = 0; i < Math.min(80, header.length); i++) view.setUint8(i, header.charCodeAt(i) & 0x7f);
  view.setUint32(80, n, true);
  let o = 84;
  for (let t = 0; t < n; t++) {
    const k = t * 9;
    const ux = tris[k + 3] - tris[k], uy = tris[k + 4] - tris[k + 1], uz = tris[k + 5] - tris[k + 2];
    const vx = tris[k + 6] - tris[k], vy = tris[k + 7] - tris[k + 1], vz = tris[k + 8] - tris[k + 2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len; ny /= len; nz /= len;
    view.setFloat32(o, nx, true); view.setFloat32(o + 4, ny, true); view.setFloat32(o + 8, nz, true);
    o += 12;
    for (let c = 0; c < 9; c++) { view.setFloat32(o, tris[k + c], true); o += 4; }
    view.setUint16(o, 0, true); o += 2;
  }
  return buf;
}

// ---- ZIP sin compresión (para entregar varias piezas a la vez) ----
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = CRC_TABLE[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export function createZip(files: { name: string; data: ArrayBuffer | Uint8Array }[]): Uint8Array {
  const enc = new TextEncoder();
  const chunks: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const f of files) {
    const name = enc.encode(f.name);
    const data = f.data instanceof Uint8Array ? f.data : new Uint8Array(f.data);
    const crc = crc32(data);
    const local = new Uint8Array(30 + name.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true); lv.setUint16(4, 20, true); lv.setUint16(6, 0, true); lv.setUint16(8, 0, true);
    lv.setUint16(10, 0, true); lv.setUint16(12, 0x21, true);
    lv.setUint32(14, crc, true); lv.setUint32(18, data.length, true); lv.setUint32(22, data.length, true);
    lv.setUint16(26, name.length, true); lv.setUint16(28, 0, true);
    local.set(name, 30);
    chunks.push(local, data);
    const cen = new Uint8Array(46 + name.length);
    const cv = new DataView(cen.buffer);
    cv.setUint32(0, 0x02014b50, true); cv.setUint16(4, 20, true); cv.setUint16(6, 20, true);
    cv.setUint16(8, 0, true); cv.setUint16(10, 0, true); cv.setUint16(12, 0, true); cv.setUint16(14, 0x21, true);
    cv.setUint32(16, crc, true); cv.setUint32(20, data.length, true); cv.setUint32(24, data.length, true);
    cv.setUint16(28, name.length, true); cv.setUint32(42, offset, true);
    cen.set(name, 46);
    central.push(cen);
    offset += local.length + data.length;
  }
  const cenSize = central.reduce((s, c) => s + c.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true); ev.setUint16(8, files.length, true); ev.setUint16(10, files.length, true);
  ev.setUint32(12, cenSize, true); ev.setUint32(16, offset, true);
  const total = offset + cenSize + 22;
  const out = new Uint8Array(total);
  let o = 0;
  for (const c of [...chunks, ...central, end]) { out.set(c, o); o += c.length; }
  return out;
}

/** Un único STL si hay una pieza; ZIP con todas las piezas alineadas si hay varias */
export function exportParts(parts: MeshPart[], baseName: string): { blob: Blob; fileName: string } {
  const safe = baseName.replace(/[^a-z0-9_-]+/gi, '_').toLowerCase() || 'litofania';
  if (parts.length === 1) {
    return { blob: new Blob([toBinarySTL(parts[0].triangles)], { type: 'model/stl' }), fileName: `${safe}.stl` };
  }
  const files: { name: string; data: ArrayBuffer | Uint8Array }[] = parts.map((p) => ({ name: `${safe}_${p.name}.stl`, data: toBinarySTL(p.triangles, `Thuis3D ${p.name}`) }));
  files.push({
    name: 'LEEME.txt',
    data: new TextEncoder().encode(
      'Piezas de la litofania Thuis3D\r\n\r\n' +
      'Importa todos los STL a la vez y acepta "cargar como un solo objeto con varias piezas"\r\n' +
      '(Bambu Studio / PrusaSlicer / OrcaSlicer). Todas comparten el mismo origen.\r\n' +
      'Asigna a cada capa su filamento: blanco, cian, magenta y amarillo.\r\n' +
      'Las piezas ya vienen orientadas. Recomendado: altura de capa 0.12 mm, relleno 100 %, sin soportes.\r\n',
    ),
  });
  const zip = createZip(files);
  return { blob: new Blob([zip.buffer as ArrayBuffer], { type: 'application/zip' }), fileName: `${safe}.zip` };
}
