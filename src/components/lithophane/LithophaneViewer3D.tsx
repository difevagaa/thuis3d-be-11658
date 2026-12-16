import { useEffect, useRef } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type { MeshPart } from "@/lib/lithophane/types";

interface Props {
  parts: MeshPart[];
  lit: boolean;
  lightColor: string;
  className?: string;
}

/** Visor 3D de las piezas generadas (girar con el ratón / dedo, zoom con la rueda) */
export function LithophaneViewer3D({ parts, lit, lightColor, className }: Props) {
  const mountRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<{
    renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera;
    controls: OrbitControls; group: THREE.Group; light: THREE.PointLight; frame: number;
  } | null>(null);

  // Inicializar escena una vez
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      mount.innerHTML = '<p style="padding:1rem;font-size:14px">Tu navegador no permite WebGL. Usa la vista iluminada.</p>';
      return;
    }
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio));
    mount.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 1, 1, 5000);
    camera.up.set(0, 0, 1);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    scene.add(new THREE.HemisphereLight(0xffffff, 0x444444, 1.1));
    const dir = new THREE.DirectionalLight(0xffffff, 1.2);
    dir.position.set(-200, -300, 400);
    scene.add(dir);
    const light = new THREE.PointLight(0xffd9a0, 0, 0, 0);
    scene.add(light);
    const group = new THREE.Group();
    scene.add(group);

    const resize = () => {
      const w = mount.clientWidth || 300, h = mount.clientHeight || 300;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(mount);
    const loop = () => {
      controls.update();
      renderer.render(scene, camera);
      if (stateRef.current) stateRef.current.frame = requestAnimationFrame(loop);
    };
    stateRef.current = { renderer, scene, camera, controls, group, light, frame: 0 };
    stateRef.current.frame = requestAnimationFrame(loop);

    return () => {
      ro.disconnect();
      if (stateRef.current) cancelAnimationFrame(stateRef.current.frame);
      group.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose();
        (m.material as THREE.Material | undefined)?.dispose?.();
      });
      controls.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      stateRef.current = null;
    };
  }, []);

  // Actualizar geometría
  useEffect(() => {
    const st = stateRef.current;
    if (!st) return;
    st.group.children.forEach((c) => {
      const m = c as THREE.Mesh;
      m.geometry.dispose();
      (m.material as THREE.Material).dispose();
    });
    st.group.clear();
    for (const p of parts) {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(p.triangles, 3));
      geo.computeVertexNormals();
      const isLitho = p.name.startsWith("litofania");
      const mat = new THREE.MeshStandardMaterial({
        color: p.color,
        roughness: 0.8,
        metalness: 0,
        transparent: !isLitho || p.name.startsWith("capa_"),
        opacity: p.name.startsWith("capa_") ? 0.75 : 1,
        side: THREE.DoubleSide,
      });
      st.group.add(new THREE.Mesh(geo, mat));
    }
    const box = new THREE.Box3().setFromObject(st.group);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const dist = Math.max(size.x, size.y, size.z) * 1.9 + 20;
    st.controls.target.copy(center);
    st.camera.position.set(center.x + dist * 0.35, center.y - dist, center.z + dist * 0.35);
    st.camera.far = dist * 10;
    st.camera.updateProjectionMatrix();
    st.light.position.set(center.x, center.y + size.y * 0.1 + 5, center.z);
  }, [parts]);

  // Luz interior
  useEffect(() => {
    const st = stateRef.current;
    if (!st) return;
    st.light.color.set(lightColor);
    st.light.intensity = lit ? 3 : 0;
  }, [lit, lightColor]);

  return <div ref={mountRef} className={className ?? "w-full h-[360px] rounded-lg bg-gradient-to-b from-slate-800 to-slate-950 touch-none"} />;
}

export default LithophaneViewer3D;
