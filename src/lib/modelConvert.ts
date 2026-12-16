import * as THREE from "three";

export const SUPPORTED_MODEL_EXTENSIONS = [".stl", ".obj", ".3mf"] as const;

export const isSupportedModel = (name: string) =>
  SUPPORTED_MODEL_EXTENSIONS.some((ext) => name.toLowerCase().endsWith(ext));

/** Escribe triángulos (coordenadas en mm, mundo) como STL binario */
function trianglesToBinarySTL(positions: number[]): ArrayBuffer {
  const triCount = positions.length / 9;
  const buf = new ArrayBuffer(84 + triCount * 50);
  const dv = new DataView(buf);
  dv.setUint32(80, triCount, true);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), e = new THREE.Vector3();
  let o = 84;
  for (let i = 0; i < positions.length; i += 9) {
    a.fromArray(positions, i); b.fromArray(positions, i + 3); c.fromArray(positions, i + 6);
    n.subVectors(c, b).cross(e.subVectors(a, b)).normalize();
    for (const v of [n, a, b, c]) { dv.setFloat32(o, v.x, true); dv.setFloat32(o + 4, v.y, true); dv.setFloat32(o + 8, v.z, true); o += 12; }
    o += 2;
  }
  return buf;
}

function collectTriangles(root: THREE.Object3D): number[] {
  root.updateMatrixWorld(true);
  const out: number[] = [];
  const v = new THREE.Vector3();
  root.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.isMesh || !mesh.geometry) return;
    const g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry;
    const pos = g.getAttribute("position");
    if (!pos) return;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
      out.push(v.x, v.y, v.z);
    }
  });
  return out;
}

/**
 * Convierte OBJ o 3MF a STL binario en el navegador, para que la calculadora
 * (que trabaja con STL) los acepte. Los STL se devuelven sin cambios.
 * Unidades: se asumen milímetros (lo estándar en impresión 3D).
 */
export async function toSTLFile(file: File): Promise<File> {
  const name = file.name.toLowerCase();
  if (name.endsWith(".stl")) return file;

  let root: THREE.Object3D;
  if (name.endsWith(".obj")) {
    const { OBJLoader } = await import("three/examples/jsm/loaders/OBJLoader.js");
    root = new OBJLoader().parse(await file.text());
  } else if (name.endsWith(".3mf")) {
    const { ThreeMFLoader } = await import("three/examples/jsm/loaders/3MFLoader.js");
    root = new ThreeMFLoader().parse(await file.arrayBuffer()) as unknown as THREE.Object3D;
  } else {
    throw new Error("Formato no compatible. Usa STL, OBJ o 3MF.");
  }

  const tris = collectTriangles(root);
  if (tris.length < 9) throw new Error("El archivo no contiene ninguna malla 3D.");
  const stl = trianglesToBinarySTL(tris);
  return new File([stl], file.name.replace(/\.(obj|3mf)$/i, ".stl"), { type: "model/stl" });
}
