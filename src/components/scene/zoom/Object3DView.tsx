"use client";

import { useReducedMotion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import type * as Three from "three";
import type { OrbitControls as OrbitControlsType } from "three/examples/jsm/controls/OrbitControls.js";
import { dominantColor } from "@/lib/dominant-color";

/**
 * Os objetos 3D são desenhados em resolução cheia: com o pixel grande da cena,
 * logos e textos finos dos designs somem. O canvas tem o dobro do tamanho
 * mostrado e o navegador reduz, o que suaviza as bordas.
 */
const RENDER_SCALE = 2;
/** Distância inicial da câmera por objeto (para caber inteiro, com a alça da caneca). */
const DISTANCE: Record<Object3DKind, number> = { pen: 4.9, mug: 8, agenda: 7.5, cup: 6.2 };

export type Object3DKind = "pen" | "mug" | "agenda" | "cup";

type ThreeModule = typeof import("three");
type Built = {
  group: Three.Group;
  /** Recebe o design. */
  print: Three.MeshStandardMaterial;
  /** Só agenda: contracapa. */
  back: Three.MeshStandardMaterial | null;
  /** Peças lisas na cor principal do design (alça e fundo da caneca). */
  accent: Three.MeshStandardMaterial | undefined;
};
const BUILDERS: Record<Object3DKind, (THREE: ThreeModule) => Built> = {
  pen: (THREE) => buildPen(THREE),
  mug: (THREE) => buildMug(THREE),
  cup: (THREE) => buildCup(THREE),
  agenda: (THREE) => buildAgenda(THREE),
};

/**
 * Motor 3D compartilhado: three.js, um único renderizador (com o canvas dele) e
 * os shaders dos quatro objetos já compilados. Criado uma vez, com o navegador
 * ocioso: criar o renderizador no zoom fazia chamadas que esperam a placa de
 * vídeo, justo quando ela está redesenhando a cena no novo zoom (~0,4 s travado).
 */
type Engine = {
  THREE: ThreeModule;
  OrbitControls: typeof OrbitControlsType;
  renderer: Three.WebGLRenderer;
  /** Texturas de 1 pixel no lugar da arte até ela chegar (branca; transparente, para o copo). */
  white: Three.DataTexture;
  clear: Three.DataTexture;
  /** Objetos de aquecimento: mantêm os shaders compilados guardados no renderizador. */
  warm: Three.Scene;
};
let enginePromise: Promise<Engine | null> | null = null;

function getEngine(): Promise<Engine | null> {
  enginePromise ??= (async (): Promise<Engine | null> => {
    const [THREE, { OrbitControls }] = await Promise.all([
      import("three"),
      import("three/examples/jsm/controls/OrbitControls.js"),
    ]);
    let renderer: Three.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true });
    } catch {
      return null;
    }
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    // Conferir erros de shader espera a placa de vídeo: só em desenvolvimento.
    renderer.debug.checkShaderErrors = process.env.NODE_ENV !== "production";
    // Placa de vídeo reiniciada: na próxima vez cria tudo de novo.
    renderer.domElement.addEventListener("webglcontextlost", () => (enginePromise = null));
    const pixel = (rgba: number[]) => {
      const tex = new THREE.DataTexture(new Uint8Array(rgba), 1, 1);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.userData.placeholder = true;
      tex.needsUpdate = true;
      return tex;
    };
    const engine: Engine = {
      THREE,
      OrbitControls,
      renderer,
      white: pixel([255, 255, 255, 255]),
      clear: pixel([255, 255, 255, 0]),
      warm: new THREE.Scene(),
    };
    addLights(THREE, engine.warm);
    for (const kind of Object.keys(BUILDERS) as Object3DKind[]) {
      const built = BUILDERS[kind](THREE);
      withPlaceholders(engine, kind, built);
      engine.warm.add(built.group);
    }
    const warmCamera = new THREE.PerspectiveCamera();
    try {
      await renderer.compileAsync(engine.warm, warmCamera);
    } catch {
      /* compila no primeiro quadro */
    }
    // Um desenho de 1 pixel: o three.js confere cada shader no primeiro uso, com
    // chamadas que esperam a placa de vídeo; melhor agora, com ela ociosa.
    engine.warm.traverse((obj) => (obj.frustumCulled = false));
    renderer.setSize(1, 1, false);
    renderer.render(engine.warm, warmCamera);
    return engine;
  })().catch(() => {
    enginePromise = null;
    return null;
  });
  return enginePromise;
}

/**
 * Prepara o 3D antes do primeiro zoom (chamado com o navegador ocioso): baixa o
 * three.js, cria o renderizador e compila os shaders.
 */
export function preloadObject3D(): void {
  void getEngine();
}

function addLights(THREE: ThreeModule, scene: Three.Scene) {
  scene.add(new THREE.HemisphereLight(0xfff4e0, 0x2a2f3a, 1.7));
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(3, 4, 5);
  scene.add(key);
}

/**
 * Textura de 1 pixel até a arte chegar: o shader já nasce "com textura" e trocar
 * pela arte não obriga a compilar outro. Copo: pixel transparente (a estampa
 * some pelo alphaTest até chegar).
 */
function withPlaceholders(engine: Engine, kind: Object3DKind, { print, back }: Built) {
  print.map = kind === "cup" ? engine.clear : engine.white;
  if (back) back.map = engine.white;
}

type Object3DViewProps = {
  kind: Object3DKind;
  /** Nome mostrado embaixo (ex.: "Caneca · estilo 2"). */
  title: string;
  /** Design aplicado no objeto (arte da caneta, estampa da caneca/copo, capa da agenda). */
  textureSrc?: string;
  /** Só agenda: contracapa (sem ela, a contracapa fica lisa). */
  backTextureSrc?: string;
};

/**
 * Objeto 3D no centro da tela ao dar zoom (three.js, carregado só para isso):
 * caneta, caneca, copo ou agenda. Arraste gira; sem reduced-motion, gira sozinho.
 * Trocar `textureSrc` só troca a textura (sem recriar a cena).
 */
export function Object3DView({ kind, title, textureSrc, backTextureSrc }: Object3DViewProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  /** Material que recebe o design e o carregador de texturas (preenchidos ao montar). */
  const printRef = useRef<{ load: (src: string) => void; loadBack: (src: string | undefined) => void } | null>(null);
  const textureRef = useRef(textureSrc);
  const backTextureRef = useRef(backTextureSrc);
  const labelRef = useRef(title);
  useEffect(() => {
    labelRef.current = title;
    boxRef.current?.querySelector("canvas")?.setAttribute("aria-label", `${title} em 3D. Arraste para girar.`);
  }, [title]);

  useEffect(() => {
    let disposed = false;
    let cleanup = () => {};

    (async () => {
      const engine = await getEngine();
      const box = boxRef.current;
      if (disposed || !box) return;
      if (!engine) {
        setStatus("error");
        return;
      }
      const { THREE, OrbitControls, renderer } = engine;
      // O canvas do renderizador compartilhado entra nesta caixa (e sai ao fechar).
      const canvas = renderer.domElement;
      canvas.className = "absolute inset-0 size-full cursor-grab touch-none active:cursor-grabbing";
      canvas.setAttribute("role", "img");
      canvas.setAttribute("aria-label", `${labelRef.current} em 3D. Arraste para girar.`);
      renderer.clear();
      box.appendChild(canvas);

      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
      camera.position.set(0, kind === "pen" ? 0.5 : 1.2, DISTANCE[kind]);
      addLights(THREE, scene);
      const holder = new THREE.Group();
      scene.add(holder);
      // ImageBitmap: a imagem é decodificada fora da thread principal (uma arte
      // de 3000 px decodificada na hora travava a página). Já vem virada (flipY).
      const loader = new THREE.ImageBitmapLoader();
      loader.setOptions({ imageOrientation: "flipY", premultiplyAlpha: "none" });

      const built = BUILDERS[kind](THREE);
      const { group, print, back, accent } = built;
      withPlaceholders(engine, kind, built);
      // A caneta fica um pouco inclinada, como se estivesse na mão.
      if (kind === "pen") holder.rotation.z = 0.34;
      holder.add(group);
      const blank = back?.color.getHex();
      /** Troca a textura de um material; `flip` gira 180° (a face de baixo da caixa vem invertida). */
      const loadInto = (material: Three.MeshStandardMaterial, src: string, flip = false) =>
        loader.load(src, (bitmap) => {
          if (disposed) {
            bitmap.close();
            return;
          }
          const tex = new THREE.Texture(bitmap);
          tex.flipY = false;
          tex.needsUpdate = true;
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
          if (flip) {
            tex.repeat.set(-1, -1);
            tex.offset.set(1, 1);
          }
          disposeMap(material);
          material.map = tex;
          material.color.set(0xffffff);
          // Peças lisas (alça e fundo da caneca) ficam na cor principal do design.
          if (accent && material === print) accent.color.set(dominantColor(bitmap, src));
        });
      printRef.current = {
        load: (src) => loadInto(print, src),
        loadBack: (src) => {
          if (!back) return;
          if (src) return loadInto(back, src, true);
          disposeMap(back);
          back.map = engine.white;
          if (blank !== undefined) back.color.setHex(blank);
        },
      };
      if (textureRef.current) printRef.current.load(textureRef.current);
      printRef.current.loadBack(backTextureRef.current);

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
        const w = box.clientWidth;
        const h = box.clientHeight;
        if (w === 0 || h === 0) return;
        renderer.setSize(Math.max(1, Math.round(w * RENDER_SCALE)), Math.max(1, Math.round(h * RENDER_SCALE)), false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      };
      const ro = new ResizeObserver(resize);
      ro.observe(box);
      resize();

      let raf = 0;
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
            disposeMap(m as Three.MeshStandardMaterial);
            m.dispose();
          });
        });
        // O renderizador fica para o próximo zoom; só o canvas sai da página.
        canvas.remove();
        printRef.current = null;
      };

      // Shaders já compilados no aquecimento: aqui só confirma (sem travar).
      try {
        await renderer.compileAsync(scene, camera);
      } catch {
        /* compila no primeiro quadro */
      }
      if (disposed) return;
      const frame = () => {
        controls.update();
        renderer.render(scene, camera);
        raf = requestAnimationFrame(frame);
      };
      frame();
      setStatus((s) => (s === "error" ? s : "ready"));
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
      {/* Recebe o canvas do renderizador compartilhado */}
      <div ref={boxRef} className="relative min-h-0 w-full flex-1" />
      <p className="font-pixel mt-2 text-center text-[clamp(13px,1.5vw,20px)] leading-none text-white drop-shadow-[2px_2px_0_rgba(0,0,0,0.85)]">
        {status === "error" ? "Não foi possível mostrar o objeto em 3D" : `${title} · arraste para girar, role para aproximar`}
      </p>
    </div>
  );
}

/** Libera a textura do material e a imagem (ImageBitmap) dela (as de 1 pixel ficam). */
function disposeMap(material: Three.MeshStandardMaterial) {
  const map = material.map;
  if (!map || map.userData.placeholder) return;
  if (typeof ImageBitmap !== "undefined" && map.image instanceof ImageBitmap) map.image.close();
  map.dispose();
}

const mat = (THREE: ThreeModule, color: number, metal = 0.1, rough = 0.5) =>
  new THREE.MeshStandardMaterial({ color, metalness: metal, roughness: rough });

/**
 * Caneta: a arte envolve o corpo como um adesivo (como a estampa da caneca).
 * Corpo de 2,2 × 0,24 (comprimento ≈ 3 × a volta): arte de 3 : 1, com o
 * comprimento na horizontal (ponta à esquerda, topo à direita) e a volta na
 * vertical; o meio da altura da arte fica de frente (+z) e as bordas de cima e
 * de baixo se encontram atrás, embaixo do clipe. Ponta, anel e clipe metálicos.
 */
function buildPen(THREE: ThreeModule): Built {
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
  return { group, print, back: null, accent: undefined };
}

/**
 * Caneca: a estampa envolve o corpo (a volta inteira da textura = circunferência).
 * Proporção de caneca padrão: circunferência/altura ≈ 2,4 (molde de sublimação).
 * Como numa caneca personalizada, a emenda da estampa (bordas esquerda/direita
 * da imagem) fica embaixo da alça: a arte 1 (metade esquerda da estampa) e a
 * arte 2 (metade direita) ficam uma de cada lado. Visto de cima: alça a oeste,
 * uma arte ao sul (de frente para a câmera) e a outra ao norte.
 */
function buildMug(THREE: ThreeModule): Built {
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
  // Parede interna (vista por dentro: material próprio, com BackSide; dividir o
  // material com a borda e o fundo deixava o fundo vazado visto de baixo).
  const inner = new THREE.Mesh(
    new THREE.CylinderGeometry(R * 0.92, R * 0.92, H, 48, 1, true),
    new THREE.MeshStandardMaterial({ color: 0xf1eee6, metalness: 0, roughness: 0.4, side: THREE.BackSide }),
  );
  group.add(inner);
  const rim = new THREE.Mesh(new THREE.RingGeometry(R * 0.92, R, 64), ceramic);
  rim.rotation.x = -Math.PI / 2;
  rim.position.y = H / 2;
  group.add(rim);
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
  // Fundo (visto de baixo), na mesma cor da alça.
  const bottom = new THREE.Mesh(new THREE.CircleGeometry(R, 64), accent);
  bottom.rotation.x = Math.PI / 2;
  bottom.position.y = -H / 2;
  group.add(bottom);
  group.rotation.y = 0.35; // arte 1 de frente, alça à esquerda, visível
  return { group, print, back: null, accent };
}

/**
 * Copo ECO (copo de plástico reutilizável), cônico: boca mais larga que o fundo,
 * com o degrau perto da boca e a borda enrolada. A estampa envolve a parte de
 * baixo do degrau (proporção ≈ 2 : 1, 3000 × 1500 px), como na caneca: arte 1
 * (metade esquerda da imagem) de frente e arte 2 (metade direita) atrás; a emenda
 * (bordas da imagem) fica de lado, à esquerda. Partes transparentes da arte
 * deixam ver o plástico e a água; a estampa de trás aparece invertida através do
 * plástico, como num copo de verdade.
 */
function buildCup(THREE: ThreeModule): Built {
  const group = new THREE.Group();
  const H = 2.1;
  const RB = 0.47; // fundo
  const STEP = 0.7; // altura do degrau
  const RS = 0.585; // raio logo abaixo do degrau
  /** Raio da parte de baixo (cônica) na altura y. */
  const radiusAt = (y: number) => RB + ((y + H / 2) * (RS - RB)) / (STEP + H / 2);
  // Casca de plástico transparente (perfil girado: fundo, degrau, boca).
  const plastic = new THREE.MeshStandardMaterial({
    color: 0xe8f1f5,
    roughness: 0.15,
    metalness: 0,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const profile = [
    [RB, -H / 2],
    [RS, STEP],
    [RS + 0.03, STEP + 0.04],
    [RS + 0.05, H / 2 - 0.02],
  ].map(([r, y]) => new THREE.Vector2(r, y));
  const shell = new THREE.Mesh(new THREE.LatheGeometry(profile, 64), plastic);
  shell.renderOrder = 2;
  group.add(shell);
  // Borda enrolada da boca.
  const lip = new THREE.Mesh(new THREE.TorusGeometry(RS + 0.05, 0.025, 8, 64), plastic);
  lip.rotation.x = Math.PI / 2;
  lip.position.y = H / 2 - 0.02;
  lip.renderOrder = 2;
  group.add(lip);
  const bottom = new THREE.Mesh(new THREE.CircleGeometry(RB, 48), plastic);
  bottom.rotation.x = Math.PI / 2;
  bottom.position.y = -H / 2;
  bottom.renderOrder = 2;
  group.add(bottom);
  // Água até um pouco abaixo do degrau.
  const WATER = 0.35;
  const water = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusAt(WATER) - 0.02, RB - 0.02, WATER + H / 2 - 0.03, 48),
    new THREE.MeshStandardMaterial({ color: 0x9cc9dc, roughness: 0.1, metalness: 0, transparent: true, opacity: 0.35, depthWrite: false }),
  );
  water.position.y = (WATER - H / 2 + 0.03) / 2;
  water.renderOrder = 1;
  group.add(water);
  // Estampa: um pouco por fora do plástico, recortada pelo alfa da arte
  // (alphaTest), dos dois lados.
  const yTop = STEP - 0.04;
  const yBottom = -H / 2 + 0.12;
  const print = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35, metalness: 0, alphaTest: 0.5, side: THREE.DoubleSide });
  // thetaStart = −π/2: a emenda (u = 0) fica em −x; a arte 1 (u = 0,25) em +z, de frente.
  const band = new THREE.Mesh(
    new THREE.CylinderGeometry(radiusAt(yTop) + 0.004, radiusAt(yBottom) + 0.004, yTop - yBottom, 64, 1, true, -Math.PI / 2),
    print,
  );
  band.position.y = (yTop + yBottom) / 2;
  group.add(band);
  group.rotation.y = 0.35;
  return { group, print, back: null, accent: undefined };
}

/** Agenda: capa em cima, páginas nas bordas e espiral do lado esquerdo. */
function buildAgenda(THREE: ThreeModule): Built {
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
