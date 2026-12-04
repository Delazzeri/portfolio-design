"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type * as Three from "three";
import { pen } from "@/data/pen";

/** Cada pixel do render = 3 px de tela (combina com a pixel art). */
const PIXEL = 3;

export type Object3DKind = "pen" | "mug" | "agenda";

type Object3DViewProps = {
  kind: Object3DKind;
  /** Nome mostrado embaixo (ex.: "Caneca · estilo 2"). */
  title: string;
  /** Design aplicado no objeto (estampa da caneca, capa da agenda). */
  textureSrc?: string;
  /** Só agenda: contracapa (sem ela, a contracapa fica lisa). */
  backTextureSrc?: string;
};

/**
 * Objeto 3D no centro da tela ao dar zoom (three.js, carregado só aqui):
 * caneta, caneca ou agenda. Arraste gira; sem reduced-motion, gira sozinho.
 * Trocar `textureSrc` só troca a textura (sem recriar a cena).
 */
export function Object3DView({ kind, title, textureSrc, backTextureSrc }: Object3DViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduceMotion = useReducedMotion();
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  /** Material que recebe o design e o carregador de texturas (preenchidos ao montar). */
  const printRef = useRef<{ load: (src: string) => void; loadBack: (src: string | undefined) => void } | null>(null);
  const textureRef = useRef(textureSrc);
  const backTextureRef = useRef(backTextureSrc);

  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const THREE = await import("three");
      const { OrbitControls } = await import("three/examples/jsm/controls/OrbitControls.js");
      const canvas = canvasRef.current;
      if (disposed || !canvas) return;

      let renderer: Three.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true });
      } catch {
        setStatus("error");
        return;
      }
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
      // Distância por objeto, para caber inteiro (com a alça, no caso da caneca).
      camera.position.set(0, 1.2, { pen: 6, mug: 8, agenda: 7.5 }[kind]);

      scene.add(new THREE.HemisphereLight(0xfff4e0, 0x2a2f3a, 1.7));
      const key = new THREE.DirectionalLight(0xffffff, 2.2);
      key.position.set(3, 4, 5);
      scene.add(key);

      const holder = new THREE.Group();
      scene.add(holder);
      const loader = new THREE.TextureLoader();

      if (kind === "pen") {
        if (pen.modelUrl) {
          const { GLTFLoader } = await import("three/examples/jsm/loaders/GLTFLoader.js");
          try {
            const gltf = await new GLTFLoader().loadAsync(pen.modelUrl);
            if (disposed) return;
            fitInto(THREE, holder, gltf.scene, 3);
          } catch {
            setStatus("error");
          }
        } else {
          holder.add(buildPen(THREE));
        }
        holder.rotation.z = 0.45;
      } else {
        const { group, print, back } = kind === "mug" ? buildMug(THREE) : buildAgenda(THREE);
        holder.add(group);
        const blank = back?.color.getHex();
        /** Troca a textura de um material; `flip` gira 180° (a face de baixo da caixa vem invertida). */
        const loadInto = (material: Three.MeshStandardMaterial, src: string, flip = false) =>
          loader.load(src, (tex) => {
            if (disposed) return;
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.anisotropy = 4;
            if (flip) {
              tex.repeat.set(-1, -1);
              tex.offset.set(1, 1);
            }
            material.map?.dispose();
            material.map = tex;
            material.color.set(0xffffff);
            material.needsUpdate = true;
          });
        printRef.current = {
          load: (src) => loadInto(print, src),
          loadBack: (src) => {
            if (!back) return;
            if (src) return loadInto(back, src, true);
            back.map?.dispose();
            back.map = null;
            if (blank !== undefined) back.color.setHex(blank);
            back.needsUpdate = true;
          },
        };
        if (textureRef.current) printRef.current.load(textureRef.current);
        printRef.current.loadBack(backTextureRef.current);
      }

      const controls = new OrbitControls(camera, canvas);
      controls.enableZoom = false;
      controls.enablePan = false;
      controls.enableDamping = true;
      controls.autoRotate = !reduceMotion;
      controls.autoRotateSpeed = 2.4;

      const resize = () => {
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        if (w === 0 || h === 0) return;
        renderer.setSize(Math.max(1, Math.round(w / PIXEL)), Math.max(1, Math.round(h / PIXEL)), false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      const ro = new ResizeObserver(resize);
      ro.observe(canvas);
      resize();

      let raf = 0;
      const frame = () => {
        controls.update();
        renderer.render(scene, camera);
        raf = requestAnimationFrame(frame);
      };
      frame();
      setStatus((s) => (s === "error" ? s : "ready"));

      cleanup = () => {
        cancelAnimationFrame(raf);
        ro.disconnect();
        controls.dispose();
        scene.traverse((obj) => {
          const mesh = obj as Three.Mesh;
          if (!mesh.isMesh) return;
          mesh.geometry.dispose();
          const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          materials.forEach((m) => {
            (m as Three.MeshStandardMaterial).map?.dispose();
            m.dispose();
          });
        });
        renderer.dispose();
        printRef.current = null;
      };
    })();

    return () => {
      disposed = true;
      cleanup();
    };
  }, [kind, reduceMotion]);

  // Troca de design: só a textura (antes da cena pronta, fica guardado para a montagem).
  useEffect(() => {
    textureRef.current = textureSrc;
    if (textureSrc) printRef.current?.load(textureSrc);
  }, [textureSrc]);
  useEffect(() => {
    backTextureRef.current = backTextureSrc;
    printRef.current?.loadBack(backTextureSrc);
  }, [backTextureSrc]);

  return (
    <div className="object-3d absolute top-[6%] bottom-[14%] left-1/2 z-30 flex w-[min(48%,640px)] -translate-x-1/2 flex-col bg-[radial-gradient(closest-side,rgba(10,10,12,0.55),rgba(10,10,12,0))]">
      <canvas
        ref={canvasRef}
        aria-label={`${title} em 3D. Arraste para girar.`}
        role="img"
        className="pixelated min-h-0 w-full flex-1 cursor-grab touch-none active:cursor-grabbing"
      />
      <p className="font-pixel mt-2 text-center text-[clamp(13px,1.5vw,20px)] leading-none text-white drop-shadow-[2px_2px_0_rgba(0,0,0,0.85)]">
        {status === "error" ? "Não foi possível mostrar o objeto em 3D" : `${title} · arraste para girar`}
      </p>
    </div>
  );
}

type ThreeModule = typeof import("three");

/** Centraliza um modelo e ajusta para caber em `size`. */
function fitInto(THREE: ThreeModule, holder: Three.Group, model: Three.Object3D, size: number) {
  const box = new THREE.Box3().setFromObject(model);
  const dims = box.getSize(new THREE.Vector3());
  model.position.sub(box.getCenter(new THREE.Vector3()));
  holder.scale.setScalar(size / Math.max(dims.x, dims.y, dims.z));
  holder.add(model);
}

const mat = (THREE: ThreeModule, color: number, metal = 0.1, rough = 0.5) =>
  new THREE.MeshStandardMaterial({ color, metalness: metal, roughness: rough });

/** Caneta genérica de exemplo (até o modelo real do Eduardo chegar). */
function buildPen(THREE: ThreeModule) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 2.2, 24), mat(THREE, 0x2b3a67));
  group.add(body);
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.12, 0.6, 24), mat(THREE, 0x1c1f26, 0, 0.9));
  grip.position.y = -1.15;
  group.add(grip);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.38, 24), mat(THREE, 0xc9c9c9, 0.9, 0.25));
  cone.position.y = -1.64;
  cone.rotation.x = Math.PI;
  group.add(cone);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.5, 24), mat(THREE, 0xe8b54a, 0.6, 0.35));
  cap.position.y = 1.35;
  group.add(cap);
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.75, 0.06), mat(THREE, 0xc9c9c9, 0.9, 0.25));
  clip.position.set(0, 1.1, 0.15);
  group.add(clip);
  return group;
}

/**
 * Caneca: a estampa envolve o corpo (a volta inteira da textura = circunferência).
 * Proporção de caneca padrão: circunferência/altura ≈ 2,4 (molde de sublimação).
 * Como numa caneca personalizada, a emenda da estampa (bordas esquerda/direita
 * da imagem) fica embaixo da alça: a arte 1 (metade esquerda da estampa) e a
 * arte 2 (metade direita) ficam uma de cada lado. Visto de cima: alça a oeste,
 * uma arte ao sul (de frente para a câmera) e a outra ao norte.
 */
function buildMug(THREE: ThreeModule) {
  const group = new THREE.Group();
  const R = 0.85;
  const H = (2 * Math.PI * R) / 2.4;
  const print = new THREE.MeshStandardMaterial({ color: 0xdedbd2, roughness: 0.45, metalness: 0 });
  const ceramic = mat(THREE, 0xf1eee6, 0, 0.4);
  // Corpo externo (estampado), aberto em cima e embaixo.
  // thetaStart = −π/2: a emenda (u = 0) fica em −x, onde está a alça; a arte 1
  // (u = 0,25) fica em +z, de frente; a arte 2 (u = 0,75), atrás.
  const body = new THREE.Mesh(new THREE.CylinderGeometry(R, R, H, 64, 1, true, -Math.PI / 2), print);
  group.add(body);
  // Parede interna, fundo e café.
  const inner = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.92, R * 0.92, H, 48, 1, true), ceramic);
  inner.material.side = THREE.BackSide;
  group.add(inner);
  const rim = new THREE.Mesh(new THREE.RingGeometry(R * 0.92, R, 64), ceramic);
  rim.rotation.x = -Math.PI / 2;
  rim.position.y = H / 2;
  group.add(rim);
  const bottom = new THREE.Mesh(new THREE.CircleGeometry(R, 64), ceramic);
  bottom.rotation.x = Math.PI / 2;
  bottom.position.y = -H / 2;
  group.add(bottom);
  const coffee = new THREE.Mesh(new THREE.CircleGeometry(R * 0.92, 48), mat(THREE, 0x3b2418, 0, 0.3));
  coffee.rotation.x = -Math.PI / 2;
  coffee.position.y = H / 2 - 0.18;
  group.add(coffee);
  // Alça (à esquerda, em −x, sobre a emenda da estampa).
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.11, 16, 32, Math.PI), ceramic);
  handle.rotation.z = Math.PI / 2;
  handle.position.x = -R;
  group.add(handle);
  group.rotation.y = 0.35; // arte 1 de frente, alça à esquerda, visível
  return { group, print, back: null };
}

/** Agenda: capa em cima, páginas nas bordas e espiral do lado esquerdo. */
function buildAgenda(THREE: ThreeModule) {
  const group = new THREE.Group();
  const W = 2.1;
  const T = 0.28;
  const D = 2.9;
  const print = new THREE.MeshStandardMaterial({ color: 0x2b2f38, roughness: 0.6, metalness: 0 });
  const pages = mat(THREE, 0xf1eee6, 0, 0.8);
  const spine = mat(THREE, 0x22252c, 0, 0.7);
  // Contracapa: textura própria (girada 180° ao carregar, por ser a face de baixo da caixa).
  const back = new THREE.MeshStandardMaterial({ color: 0x2b2f38, roughness: 0.6, metalness: 0 });
  // Ordem das faces do BoxGeometry: +x, −x (lombada), +y (capa), −y (contracapa), +z, −z.
  const book = new THREE.Mesh(new THREE.BoxGeometry(W, T, D), [pages, spine, print, back, pages, pages]);
  group.add(book);
  // Espiral: anéis ao longo da borda esquerda.
  const ringMat = mat(THREE, 0xb9bec8, 0.9, 0.3);
  const rings = 11;
  for (let i = 0; i < rings; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.028, 8, 20), ringMat);
    ring.rotation.x = Math.PI / 2;
    ring.rotation.z = Math.PI / 2;
    ring.position.set(-W / 2, 0, -D / 2 + 0.18 + (i * (D - 0.36)) / (rings - 1));
    group.add(ring);
  }
  // Inclinada para a capa ficar de frente para a câmera.
  group.rotation.x = 1.0;
  return { group, print, back };
}
