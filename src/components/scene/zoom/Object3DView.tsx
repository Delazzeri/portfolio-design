"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type * as Three from "three";
import { dominantColor } from "@/lib/dominant-color";

/**
 * Os objetos 3D são desenhados em resolução cheia: com o pixel grande da cena,
 * logos e textos finos dos designs somem. O canvas tem o dobro do tamanho
 * mostrado e o navegador reduz, o que suaviza as bordas.
 */
const RENDER_SCALE = 2;
/** Distância inicial da câmera por objeto (para caber inteiro, com a alça da caneca). */
const DISTANCE: Record<Object3DKind, number> = { pen: 4.9, mug: 8, agenda: 7.5 };

export type Object3DKind = "pen" | "mug" | "agenda";

type Object3DViewProps = {
  kind: Object3DKind;
  /** Nome mostrado embaixo (ex.: "Caneca · estilo 2"). */
  title: string;
  /** Design aplicado no objeto (arte da caneta, estampa da caneca, capa da agenda). */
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
      camera.position.set(0, kind === "pen" ? 0.5 : 1.2, DISTANCE[kind]);

      scene.add(new THREE.HemisphereLight(0xfff4e0, 0x2a2f3a, 1.7));
      const key = new THREE.DirectionalLight(0xffffff, 2.2);
      key.position.set(3, 4, 5);
      scene.add(key);

      const holder = new THREE.Group();
      scene.add(holder);
      const loader = new THREE.TextureLoader();

      {
        const { group, print, back, accent } = kind === "pen" ? buildPen(THREE) : kind === "mug" ? buildMug(THREE) : buildAgenda(THREE);
        // A caneta fica um pouco inclinada, como se estivesse na mão.
        if (kind === "pen") holder.rotation.z = 0.34;
        holder.add(group);
        const blank = back?.color.getHex();
        /** Troca a textura de um material; `flip` gira 180° (a face de baixo da caixa vem invertida). */
        const loadInto = (material: Three.MeshStandardMaterial, src: string, flip = false) =>
          loader.load(src, (tex) => {
            if (disposed) return;
            tex.colorSpace = THREE.SRGBColorSpace;
            tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
            if (flip) {
              tex.repeat.set(-1, -1);
              tex.offset.set(1, 1);
            }
            material.map?.dispose();
            material.map = tex;
            material.color.set(0xffffff);
            material.needsUpdate = true;
            // Peças lisas (alça da caneca) ficam na cor principal do design.
            if (accent && material === print && tex.image instanceof HTMLImageElement) accent.color.set(dominantColor(tex.image));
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
      // Roda do mouse/pinça aproximam, para ver o design de perto.
      controls.enableZoom = true;
      controls.minDistance = DISTANCE[kind] * 0.33;
      controls.maxDistance = DISTANCE[kind] * 1.25;
      controls.enablePan = false;
      controls.enableDamping = true;
      controls.autoRotate = !reduceMotion;
      // Gira devagar, para dar tempo de ver o design.
      controls.autoRotateSpeed = 1.2;

      const resize = () => {
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        if (w === 0 || h === 0) return;
        renderer.setSize(Math.max(1, Math.round(w * RENDER_SCALE)), Math.max(1, Math.round(h * RENDER_SCALE)), false);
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
        className="min-h-0 w-full flex-1 cursor-grab touch-none active:cursor-grabbing"
      />
      <p className="font-pixel mt-2 text-center text-[clamp(13px,1.5vw,20px)] leading-none text-white drop-shadow-[2px_2px_0_rgba(0,0,0,0.85)]">
        {status === "error" ? "Não foi possível mostrar o objeto em 3D" : `${title} · arraste para girar, role para aproximar`}
      </p>
    </div>
  );
}

type ThreeModule = typeof import("three");

const mat = (THREE: ThreeModule, color: number, metal = 0.1, rough = 0.5) =>
  new THREE.MeshStandardMaterial({ color, metalness: metal, roughness: rough });

/**
 * Caneta: a arte envolve o corpo como um adesivo (como a estampa da caneca).
 * Corpo de 2,2 × 0,24 (comprimento ≈ 3 × a volta): arte de 3 : 1, com o
 * comprimento na horizontal (ponta à esquerda, topo à direita) e a volta na
 * vertical; o meio da altura da arte fica de frente (+z) e as bordas de cima e
 * de baixo se encontram atrás, embaixo do clipe. Ponta, anel e clipe metálicos.
 */
function buildPen(THREE: ThreeModule) {
  const group = new THREE.Group();
  const R = 0.12;
  const L = 2.2;
  const print = new THREE.MeshStandardMaterial({ color: 0x2b3a67, roughness: 0.4, metalness: 0.05 });
  // thetaStart = π: u = 0 atrás (−z), u = 0,5 na frente (+z).
  // Corpo aberto (as pontas ficam cobertas pelos anéis metálicos).
  const geometry = new THREE.CylinderGeometry(R, R, L, 48, 1, true, Math.PI);
  // Gira a textura: x da arte = comprimento (uv.y do cilindro, 0 na ponta), y da
  // arte = volta (1 − u, para a arte não sair espelhada).
  const uv = geometry.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i), 1 - uv.getX(i));
  uv.needsUpdate = true;
  const metal = mat(THREE, 0xc9c9c9, 0.9, 0.25);
  group.add(new THREE.Mesh(geometry, print));
  // Ponta de escrever (cone metálico com a esfera da ponta).
  const cone = new THREE.Mesh(new THREE.ConeGeometry(R * 0.95, 0.36, 32), metal);
  cone.position.y = -L / 2 - 0.18;
  cone.rotation.x = Math.PI;
  group.add(cone);
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.04, R * 1.04, 0.05, 32), metal);
  ring.position.y = -L / 2 + 0.02;
  group.add(ring);
  // Topo: anel e botão metálicos, clipe atrás (sobre a emenda da arte).
  const topRing = new THREE.Mesh(new THREE.CylinderGeometry(R * 1.04, R * 1.04, 0.06, 32), metal);
  topRing.position.y = L / 2 - 0.02;
  group.add(topRing);
  const button = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.7, R * 0.8, 0.14, 32), metal);
  button.position.y = L / 2 + 0.07;
  group.add(button);
  const clip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.8, 0.04), metal);
  clip.position.set(0, L / 2 - 0.42, -R - 0.03);
  group.add(clip);
  return { group, print, back: undefined as Three.MeshStandardMaterial | undefined, accent: undefined as Three.MeshStandardMaterial | undefined };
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
  // Alça (à esquerda, em −x, sobre a emenda da estampa), na cor principal da
  // estampa escolhida (como numa caneca colorida); por dentro, cerâmica branca.
  const accent = mat(THREE, 0xf1eee6, 0, 0.4);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.11, 16, 32, Math.PI), accent);
  handle.rotation.z = Math.PI / 2;
  handle.position.x = -R;
  group.add(handle);
  group.rotation.y = 0.35; // arte 1 de frente, alça à esquerda, visível
  return { group, print, back: null, accent };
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
  return { group, print, back, accent: undefined };
}
