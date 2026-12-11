"use client";

import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import type { Hotspot as HotspotData, Piece } from "@/types";
import { hotspots, scene } from "@/data/hotspots";
import { getPiece, getPieces, pieces } from "@/data/pieces";
import { clockDisplay, echoDot, figurinesProp, guestbookProp, phoneProp, toolsFrame, paperProp, tattooProp, tvProp, wardrobeProp } from "@/data/scene-extras";
import { tv } from "@/data/tv";
import { useHour } from "@/lib/clock";
import { phaseForHour } from "@/lib/daylight";
import { CAMERA_IDLE, fitCamera } from "@/lib/camera";
import { t } from "@/lib/text";
import { clearSearchParam, pushSearchParam, pushSearchParams, replaceSearchParams, useSearchParam } from "@/lib/url-state";
import { PieceViewer } from "@/components/viewer/PieceViewer";
import { PieceList } from "@/components/ui/PieceList";
import { Ambience, roomTintColor, ZOOM_EXPOSURE } from "./Ambience";
import { ForegroundBlur } from "./zoom/ForegroundBlur";
import { DebugLayer } from "./DebugLayer";
import { Hotspot } from "./Hotspot";
import { SceneDetails } from "./SceneDetails";
import { ShelfClock } from "./ShelfClock";
import { SlotArt } from "./SlotArt";
import { SceneHints } from "./SceneHints";
import { TypingHands } from "./TypingHands";
import { WebcamOverlay } from "./WebcamOverlay";
import { BoardView } from "./zoom/BoardView";
import { AboutView } from "./zoom/AboutView";
import { GuestbookView } from "./zoom/GuestbookView";
import { Object3DView, preloadObject3D, type Object3DKind } from "./zoom/Object3DView";
import { PickerBar } from "./zoom/PickerBar";
import { PhoneView } from "./zoom/PhoneView";
import { AssistantView } from "./zoom/AssistantView";
import { DesktopView, type DesktopFolderView } from "./zoom/DesktopView";
import { ScreenView } from "./zoom/ScreenView";
import { SiteInfo, SitesView } from "./zoom/SitesView";
import { ShelfView } from "./zoom/ShelfView";
import { PapersView } from "./zoom/PapersView";
import { WardrobeView } from "./zoom/WardrobeView";
import { TvView } from "./zoom/TvView";
import { TvScreen } from "./TvScreen";

const PIECE_PARAM = "peca";
const FOCUS_PARAM = "foco";
/** Caderno de recados aberto a partir de uma peça: ?foco=recados&sobre=<slug>. */
const ABOUT_PARAM = "sobre";
const PARALLAX_MAX_PX = 6;
/** Leve ampliação para o parallax não revelar as bordas da cena. */
const PARALLAX_SCALE = 1.012;
const CAMERA_SECONDS = 0.8;
/** Espera o zoom antes de abrir a peça (quadros, links diretos, lista). */
const MODAL_DELAY = 0.5;

const COLLECTION_NOUN = {
  shelf: "livros",
  board: "itens",
  screen: "projetos",
  desktop: "projetos",
  about: "",
  guestbook: "",
  frame: "imagens",
  mug: "estilos",
  cup: "modelos",
  cover: "capas",
  pen: "",
  phone: "projetos",
  assistant: "",
  papers: "rascunhos",
  tv: "",
  wardrobe: "roupas",
  browser: "projetos",
} as const;

/** Escolhas do visitante (imagem do quadro, estilo da caneca, aba…), lembradas neste navegador. */
const SELECTION_KEY = "roomscene:selection";

function readSelection(): Record<string, number> {
  if (typeof window === "undefined") return {};
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(SELECTION_KEY) ?? "{}");
    return raw && typeof raw === "object" ? (raw as Record<string, number>) : {};
  } catch {
    return {};
  }
}
/** O botão "Contato" leva ao personagem ("Sobre mim", com o contato). */
const ABOUT_ID = "sobre-mim";
const GUESTBOOK_ID = "recados";

/** Área de trabalho: pastas e imagens soltas (peças fora de pastas). */
function desktopParts(h: HotspotData): { folders: DesktopFolderView[]; files: Piece[] } {
  const folders = (h.collection?.folders ?? []).map((f) => ({
    id: f.id,
    title: t(f.title),
    pieces: getPieces(f.pieceSlugs),
    parent: f.parent,
  }));
  const inFolder = new Set(folders.flatMap((f) => f.pieces.map((p) => p.slug)));
  const files = getPieces(h.collection?.pieceSlugs ?? []).filter((p) => !inFolder.has(p.slug));
  return { folders, files };
}

/** Hotspot onde a peça está (peça única ou dentro de uma coleção). */
function hotspotForPiece(slug: string): HotspotData | null {
  return (
    hotspots.find((h) => h.pieceSlug === slug || h.pieceSet?.includes(slug) || h.collection?.pieceSlugs.includes(slug)) ??
    null
  );
}

function hotspotTitle(h: HotspotData, lampOn: boolean): string {
  const piece = getPiece(h.pieceSlug);
  if (piece) return t(piece.title);
  if (h.action === "lamp") return lampOn ? "Apagar luminária" : "Acender luminária";
  if (h.collection?.layout === "about") return `${t(h.label)} · Eduardo e contato`;
  if (h.collection?.layout === "guestbook") return `Caderno de ${t(h.label).toLowerCase()} · deixe o seu`;
  if (h.collection?.layout === "pen") return `${t(h.label)} · caneta em 3D`;
  if (h.collection?.layout === "assistant") return `${t(h.label)} · pergunte sobre o Eduardo`;
  if (h.collection?.layout === "tv") return `${t(h.label)} · ${t(tv.title)}`;
  if (h.collection) {
    const group = h.collection.title ? ` · ${t(h.collection.title)}` : "";
    return `${t(h.label)}${group} · ${h.collection.pieceSlugs.length} ${COLLECTION_NOUN[h.collection.layout]}`;
  }
  return t(h.label);
}

/** Telas dos monitores (não escurecem à noite). */
const SCREEN_LAYOUTS = new Set(["screen", "desktop", "phone", "browser"]);

const screenArts = hotspots.flatMap((h) =>
  h.art && (h.art.glow || (h.collection && SCREEN_LAYOUTS.has(h.collection.layout))) ? [h.art] : [],
);

/**
 * Cena do quarto em pixel art. Componente autocontido: ocupa o container em
 * que for colocado e não depende de layout global.
 *
 * Estado na URL: `?foco=<hotspot>` (zoom num objeto com várias peças) e
 * `?peca=<slug>` (peça aberta). O botão "voltar" do navegador desfaz cada passo.
 */
export function RoomScene() {
  const openSlug = useSearchParam(PIECE_PARAM);
  const focusId = useSearchParam(FOCUS_PARAM);
  const aboutSlug = useSearchParam(ABOUT_PARAM);
  const debug = useSearchParam("debug") === "1";
  const reduceMotion = useReducedMotion();

  const openPiece = getPiece(openSlug) ?? null;
  const focusHotspot = hotspots.find((h) => h.id === focusId && h.collection) ?? null;
  const pieceHotspot = openPiece ? hotspotForPiece(openPiece.slug) : null;
  const cameraHotspot = focusHotspot ?? pieceHotspot;
  const camera = cameraHotspot ? fitCamera(cameraHotspot.art?.rect ?? cameraHotspot.rect) : CAMERA_IDLE;
  const zoomed = cameraHotspot !== null;
  const cameraKey = `${camera.scale}|${camera.x}|${camera.y}`;

  // Site: a página rola no monitor, sem o visualizador (ver o efeito abaixo).
  const modalPiece = openPiece?.site ? null : openPiece;
  /** Peça de um conjunto (tatuagens): as setas do visualizador trocam de peça, sem novo passo no histórico. */
  const setSlugs = modalPiece ? (pieceHotspot?.pieceSet ?? null) : null;
  const setIndex = modalPiece && setSlugs ? setSlugs.indexOf(modalPiece.slug) : -1;
  const modalSet =
    setSlugs && setIndex >= 0 && setSlugs.length > 1
      ? {
          index: setIndex,
          count: setSlugs.length,
          onStep: (step: 1 | -1) =>
            replaceSearchParams({ [PIECE_PARAM]: setSlugs[(setIndex + step + setSlugs.length) % setSlugs.length] }),
          preload: getPieces(setSlugs).flatMap((p) => (p.slug === modalPiece?.slug || !p.images[0] ? [] : [p.images[0].src])),
        }
      : null;
  /** Projeto mostrado em cada tela (por id do hotspot). */
  const [screenIndex, setScreenIndex] = useState<Record<string, number>>(readSelection);
  useEffect(() => {
    try {
      window.localStorage.setItem(SELECTION_KEY, JSON.stringify(screenIndex));
    } catch {
      /* sem armazenamento: a escolha vale só nesta visita */
    }
  }, [screenIndex]);
  const [lampOn, setLampOn] = useState(true);
  /** Assistente pensando ou falando: o anel da caixa de som pulsa. */
  const [assistantActive, setAssistantActive] = useState(false);
  /** Projeto em andamento a abrir na área de trabalho (escolhido na lista). */
  const [desktopOpen, setDesktopOpen] = useState<string | null>(null);

  // Dia/noite pela hora real (?hora=21 força uma hora, para testar).
  const realHour = useHour();
  const hourParam = useSearchParam("hora");
  const forcedHour = hourParam !== null && /^[0-9]{1,2}$/.test(hourParam) ? Number(hourParam) % 24 : null;
  const hour = forcedHour ?? realHour ?? 12;
  const phase = phaseForHour(hour);

  const sceneRef = useRef<HTMLDivElement>(null);
  const listButtonRef = useRef<HTMLButtonElement>(null);
  const [listOpen, setListOpen] = useState(false);
  /** Botão "Contato": o "Sobre mim" abre já rolado até o "Fale comigo". */
  const [jumpToContact, setJumpToContact] = useState(false);

  /** Última peça aberta / último foco, para devolver o foco do teclado. */
  const lastSlugRef = useRef<string | null>(null);
  const lastFocusIdRef = useRef<string | null>(null);
  const pendingFocusRef = useRef<"zoom-in" | "zoom-out" | null>(null);
  useEffect(() => {
    if (openPiece) lastSlugRef.current = openPiece.slug;
  }, [openPiece]);
  useEffect(() => {
    if (focusId) {
      lastFocusIdRef.current = focusId;
      pendingFocusRef.current = "zoom-in";
    } else if (lastFocusIdRef.current) {
      pendingFocusRef.current = "zoom-out";
    }
  }, [focusId]);

  // Parallax discreto (só desktop, sem reduced-motion, fora do debug e do zoom).
  const rawX = useMotionValue(0);
  const rawY = useMotionValue(0);
  const x = useSpring(rawX, { stiffness: 120, damping: 20, mass: 0.4 });
  const y = useSpring(rawY, { stiffness: 120, damping: 20, mass: 0.4 });
  const parallaxEnabled = !reduceMotion && !debug && !zoomed;

  // Câmera animada no thread principal (motion values), não pelo compositor:
  // a animação acelerada fixava a resolução da camada no zoom máximo e o Chrome
  // deixava partes da cena sem pintar (tom da noite "chapado") ao sair do zoom.
  const camScale = useMotionValue(camera.scale);
  const camX = useMotionValue(camera.x);
  const camY = useMotionValue(camera.y);
  /** Câmera em movimento: os hotspots ficam escondidos até ela parar. */
  const [settledKey, setSettledKey] = useState(cameraKey);
  const cameraMoving = settledKey !== cameraKey;
  const cameraMovingRef = useRef(cameraMoving);
  useEffect(() => {
    cameraMovingRef.current = cameraMoving;
  }, [cameraMoving]);
  const settleRef = useRef<(key: string) => void>(() => {});
  /** Foco a devolver ao hotspot quando a câmera terminar de sair do zoom. */
  const pendingRestoreRef = useRef(false);

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!parallaxEnabled || e.pointerType !== "mouse" || !sceneRef.current) return;
    const box = sceneRef.current.getBoundingClientRect();
    const nx = ((e.clientX - box.left) / box.width) * 2 - 1;
    const ny = ((e.clientY - box.top) / box.height) * 2 - 1;
    rawX.set(-nx * PARALLAX_MAX_PX);
    rawY.set(-ny * PARALLAX_MAX_PX);
  };

  const onPointerLeave = () => {
    rawX.set(0);
    rawY.set(0);
  };

  const open = useCallback((slug: string) => {
    // Site: zoom no monitor com a aba dele (a página rola na tela, sem o visualizador).
    const siteHotspot = getPiece(slug)?.site ? hotspotForPiece(slug) : null;
    if (siteHotspot?.collection) {
      const i = siteHotspot.collection.pieceSlugs.indexOf(slug);
      setScreenIndex((prev) => ({ ...prev, [siteHotspot.id]: i }));
      pushSearchParams({ [PIECE_PARAM]: null, [FOCUS_PARAM]: siteHotspot.id });
      return;
    }
    // Livro com PDF no celular: PDF embutido funciona mal, abre em nova aba.
    const pdf = getPiece(slug)?.pdf;
    if (pdf && window.matchMedia("(pointer: coarse)").matches) {
      window.open(pdf, "_blank", "noopener");
      return;
    }
    pushSearchParam(PIECE_PARAM, slug);
  }, [setScreenIndex]);
  const close = useCallback(() => clearSearchParam(PIECE_PARAM), []);
  /** Do visualizador para o caderno de recados, com a peça marcada. */
  const commentOn = useCallback(
    (slug: string) => pushSearchParams({ [PIECE_PARAM]: null, [FOCUS_PARAM]: GUESTBOOK_ID, [ABOUT_PARAM]: slug }),
    [],
  );
  const exitZoom = useCallback(() => clearSearchParam(FOCUS_PARAM), []);

  // Link direto para um site (?peca=site-…): vira o zoom no monitor com a aba dele.
  // A aba é escolhida durante a renderização; a URL é trocada no efeito.
  const openSiteSlug = openPiece?.site ? openPiece.slug : null;
  const [siteLink, setSiteLink] = useState<string | null>(null);
  if (openSiteSlug !== siteLink) {
    setSiteLink(openSiteSlug);
    const h = openSiteSlug ? hotspotForPiece(openSiteSlug) : null;
    if (openSiteSlug && h?.collection) {
      const i = h.collection.pieceSlugs.indexOf(openSiteSlug);
      setScreenIndex((prev) => ({ ...prev, [h.id]: i }));
    }
  }
  useEffect(() => {
    const h = openSiteSlug ? hotspotForPiece(openSiteSlug) : null;
    if (h) replaceSearchParams({ [PIECE_PARAM]: null, [FOCUS_PARAM]: h.id });
  }, [openSiteSlug]);

  const activate = (h: HotspotData) => {
    rawX.set(0);
    rawY.set(0);
    if (h.action === "lamp") setLampOn((on) => !on);
    else if (h.collection) {
      setDesktopOpen(null);
      pushSearchParam(FOCUS_PARAM, h.id);
    }
    else if (h.pieceSlug) pushSearchParam(PIECE_PARAM, h.pieceSlug);
  };

  // ESC: fecha o projeto aberto na tela ou sai do zoom. Os modais tratam o
  // próprio ESC antes (fase de captura) e marcam o evento.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented || listOpen) return;
      if (focusHotspot && !openPiece) exitZoom();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [listOpen, focusHotspot, openPiece, exitZoom]);

  /** Ao fechar a peça, devolve o foco ao item dela (lombada, papel, hotspot…). */
  const restoreFocus = () => {
    // Saindo do zoom: o hotspot ainda está escondido; devolve o foco ao parar.
    if (cameraMovingRef.current) {
      pendingRestoreRef.current = true;
      return;
    }
    const slug = lastSlugRef.current;
    const target = slug
      ? sceneRef.current?.querySelector<HTMLElement>(`[data-piece="${CSS.escape(slug)}"]`)
      : null;
    (target ?? listButtonRef.current)?.focus({ preventScroll: true });
  };

  const onCameraSettled = (key: string) => {
    cameraMovingRef.current = false;
    setSettledKey(key);
    // Espera o React tirar o `inert` da camada de hotspots antes de focar.
    requestAnimationFrame(() => moveFocusAfterCamera());
  };

  const moveFocusAfterCamera = () => {
    if (pendingRestoreRef.current) {
      pendingRestoreRef.current = false;
      restoreFocus();
    }
    const pending = pendingFocusRef.current;
    pendingFocusRef.current = null;
    if (pending === "zoom-in" && !openPiece) {
      sceneRef.current?.querySelector<HTMLElement>("[data-zoom-item]")?.focus({ preventScroll: true });
    } else if (pending === "zoom-out" && lastFocusIdRef.current) {
      sceneRef.current
        ?.querySelector<HTMLElement>(`[data-hotspot="${CSS.escape(lastFocusIdRef.current)}"]`)
        ?.focus({ preventScroll: true });
      lastFocusIdRef.current = null;
    }
  };

  useEffect(() => {
    settleRef.current = onCameraSettled;
  });

  useEffect(() => {
    const [scale, x, y] = cameraKey.split("|");
    const transition = { duration: reduceMotion ? 0 : CAMERA_SECONDS, ease: [0.65, 0, 0.35, 1] as const };
    const controls = [
      animate(camScale, Number(scale), transition),
      animate(camX, x, transition),
      animate(camY, y, transition),
    ];
    let cancelled = false;
    void Promise.all(controls.map((c) => c.finished)).then(() => {
      if (!cancelled) settleRef.current(cameraKey);
    });
    return () => {
      cancelled = true;
      controls.forEach((c) => c.stop());
    };
  }, [cameraKey, reduceMotion, camScale, camX, camY]);

  // three.js baixado e compilado com o navegador ocioso, depois que a cena carregou:
  // o primeiro zoom na caneta/caneca/copo/agenda não espera o download.
  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((cb: () => void) => window.setTimeout(cb, 1));
    const timer = window.setTimeout(() => idle(preloadObject3D), 4000);
    return () => window.clearTimeout(timer);
  }, []);

  const closeList = () => setListOpen(false);
  const selectFromList = (slug: string) => {
    setListOpen(false);
    // Projeto em andamento: abre a janela dele na área de trabalho, sem o visualizador.
    const h = hotspotForPiece(slug);
    if (getPiece(slug)?.wip && h?.collection?.layout === "desktop") {
      setDesktopOpen(slug);
      pushSearchParam(FOCUS_PARAM, h.id);
      return;
    }
    open(slug);
  };

  /** Ao fechar a lista, devolve o foco ao botão — exceto se abriu uma peça. */
  const restoreListFocus = () => {
    if (new URLSearchParams(window.location.search).has(PIECE_PARAM)) return;
    listButtonRef.current?.focus({ preventScroll: true });
  };

  const sceneAspect = scene.width / scene.height;
  const modalDelay = reduceMotion || focusHotspot ? 0 : MODAL_DELAY;

  return (
    <section
      aria-label="Portfólio — cena do estúdio"
      className="relative flex h-full min-h-dvh w-full items-center justify-center overflow-hidden bg-[#0b0b0d]"
    >
      <div
        ref={sceneRef}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        className="relative overflow-hidden"
        style={{
          aspectRatio: `${scene.width} / ${scene.height}`,
          width: `min(100%, calc(100dvh * ${scene.width} / ${scene.height}))`,
          containerType: "inline-size",
        }}
      >
        {/* Câmera: zoom no objeto em foco. Durante o movimento a cena vira uma
            camada própria (will-change): a GPU só a estica, sem redesenhar a cada
            quadro; ao parar, sai da camada e é redesenhada nítida no novo zoom. */}
        <motion.div
          className="absolute inset-0"
          style={{ transformOrigin: "0 0", scale: camScale, x: camX, y: camY, willChange: cameraMoving ? "transform" : "auto" }}
        >
          {/* Parallax */}
          <motion.div
            className="absolute inset-0"
            style={
              parallaxEnabled
                ? { x, y, scale: PARALLAX_SCALE, willChange: cameraMoving ? "auto" : "transform" }
                : { x: 0, y: 0, scale: debug ? 1 : PARALLAX_SCALE }
            }
          >
            {/* <img> com srcset próprio: o otimizador do Next recomprimiria a pixel art. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={scene.src}
              srcSet={scene.srcSet.map((s) => `${s.src} ${s.width}w`).join(", ")}
              sizes={`min(100vw, calc(100dvh * ${scene.width} / ${scene.height}))`}
              alt="Estúdio em pixel art: um designer de costas trabalhando em dois monitores, cercado por estantes, quadros e um mural de cortiça."
              width={scene.width}
              height={scene.height}
              loading="eager"
              fetchPriority="high"
              decoding="async"
              draggable={false}
              className="pixelated absolute inset-0 size-full select-none"
            />
            {/* Objetos trocados (camadas por cima da arte): celular no lugar da mesa
                digitalizadora, caixa de som no lugar do vaso, TV no lugar de dois quadros,
                miniaturas das ferramentas no lugar da planta e do notebook */}
            {[echoDot, phoneProp, guestbookProp, toolsFrame, tvProp, figurinesProp, wardrobeProp, tattooProp, paperProp].map((prop) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={prop.src}
                src={prop.src}
                alt=""
                aria-hidden
                draggable={false}
                className="pixelated pointer-events-none absolute select-none"
                style={{
                  left: `${prop.rect.left}%`,
                  top: `${prop.rect.top}%`,
                  width: `${prop.rect.width}%`,
                  height: `${prop.rect.height}%`,
                }}
              />
            ))}

            {/* Anel da caixa de som pulsando (assistente pensando ou falando) */}
            {assistantActive && focusHotspot?.collection?.layout === "assistant" && (
              <div
                aria-hidden
                className="assistant-ring pointer-events-none absolute"
                style={{
                  left: `${echoDot.ring.left}%`,
                  top: `${echoDot.ring.top}%`,
                  width: `${echoDot.ring.width}%`,
                  height: `${echoDot.ring.height}%`,
                }}
              />
            )}

            {/* Detalhes animados */}
            <ShelfClock rect={clockDisplay} sceneWidth={scene.width} sceneHeight={scene.height} />
            <TypingHands />
            <SceneDetails sceneWidth={scene.width} sceneHeight={scene.height} />

            {/* Peças desenhadas dentro dos quadros, telas e mural */}
            <div className="absolute inset-0">
              {hotspots.map((h) => {
                if (!h.art) return null;
                const list = h.collection ? getPieces(h.collection.pieceSlugs) : getPieces(h.pieceSlug ? [h.pieceSlug] : []);
                // Tela sem nada (monitor direito, por enquanto): ligada, só com o papel de parede.
                const idle = h.art.kind === "screen" && !h.collection && !h.pieceSlug;
                if (list.length === 0 && !idle) return null;
                const images = h.collection
                  ? list.flatMap((p) => (p.images[0] ? [p.images[0]] : []))
                  : (list[0]?.images.slice(0, 1) ?? []);
                return (
                  <SlotArt
                    key={h.id}
                    art={h.art}
                    images={images}
                    collection={Boolean(h.collection)}
                    stickers={h.collection?.layout === "board" ? list.filter((p) => p.images[0]).map((p) => Boolean(p.sticker)) : undefined}
                    idle={idle}
                    browser={h.collection?.layout === "browser"}
                    desktopIcons={
                      h.collection?.layout === "desktop"
                        ? (() => {
                            const { folders, files } = desktopParts(h);
                            return [...folders.filter((f) => !f.parent).map(() => null), ...files.map((p) => p.images[0] ?? null)];
                          })()
                        : undefined
                    }
                    index={screenIndex[h.id] ?? 0}
                    detail={cameraHotspot?.id === h.id}
                    sceneWidth={scene.width}
                    sceneHeight={scene.height}
                  />
                );
              })}
            </div>

            {/* Vídeo na tela da televisão */}
            {hotspots.map((h) => (h.art?.kind === "tv" ? <TvScreen key={h.id} rect={h.art.rect} quad={h.art.quad} /> : null))}

            {/* Livros na estante (sempre desenhados; clicáveis com zoom) */}
            {hotspots.map((h) =>
              h.collection?.layout === "shelf" && h.collection.rows ? (
                <div key={h.id} className={`pointer-events-none absolute inset-0 ${focusHotspot?.id === h.id ? "z-30" : ""}`}>
                  <ShelfView
                    rows={h.collection.rows}
                    books={getPieces(h.collection.pieceSlugs)}
                    active={focusHotspot?.id === h.id && !openPiece}
                    onOpen={open}
                  />
                </div>
              ) : null,
            )}

            {/* Luz: hora do dia, luminária, telas */}
            <Ambience
              phase={phase}
              lampOn={lampOn}
              zoomed={zoomed}
              screens={screenArts.map((s) =>
                s === focusHotspot?.art && s.zoomMask ? { ...s, mask: s.zoomMask } : s,
              )}
              sceneWidth={scene.width}
              sceneHeight={scene.height}
            />

            {/* Hotspots (escondidos durante o zoom) */}
            <div
              className={`absolute inset-0 z-10 transition-opacity duration-300 ${zoomed || cameraMoving ? "opacity-0" : ""}`}
              inert={zoomed || cameraMoving}
            >
              {/* O que é clicável: brilho/apresentação no computador, marcadores no celular */}
              {!debug && <SceneHints hotspots={hotspots} active={!zoomed && !cameraMoving} />}
              {hotspots.map((h) => (
                <Hotspot key={h.id} hotspot={h} title={hotspotTitle(h, lampOn)} onActivate={activate} />
              ))}
            </div>

            {/* Zoom num objeto com várias peças */}
            {focusHotspot && (
              <>
                {/* Clicar fora do objeto sai do zoom */}
                <div aria-hidden className="absolute inset-0 z-20" onClick={() => !openPiece && exitZoom()} />
                <motion.div
                  className="pointer-events-none absolute inset-0 z-30 [&_button]:pointer-events-auto"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.3, delay: reduceMotion ? 0 : CAMERA_SECONDS * 0.6 }}
                >
                  {focusHotspot.collection?.layout === "board" && (
                    <BoardView
                      rect={focusHotspot.art?.rect ?? focusHotspot.rect}
                      items={getPieces(focusHotspot.collection.pieceSlugs)}
                      sceneAspect={sceneAspect}
                      onOpen={open}
                    />
                  )}
                  {focusHotspot.collection?.layout === "papers" && focusHotspot.art && (
                    <PapersView art={focusHotspot.art} items={getPieces(focusHotspot.collection.pieceSlugs)} onOpen={open} />
                  )}
                  {focusHotspot.collection?.layout === "wardrobe" && (
                    <WardrobeView items={getPieces(focusHotspot.collection.pieceSlugs)} onOpen={open} />
                  )}
                  {focusHotspot.collection?.layout === "screen" && focusHotspot.art && (
                    <ScreenView
                      art={focusHotspot.art}
                      title={focusHotspot.collection.title ? t(focusHotspot.collection.title) : t(focusHotspot.label)}
                      projects={getPieces(focusHotspot.collection.pieceSlugs)}
                      index={screenIndex[focusHotspot.id] ?? 0}
                      onIndex={(i) => setScreenIndex((prev) => ({ ...prev, [focusHotspot.id]: i }))}
                      onExpand={open}
                      keyboard={!modalPiece}
                      controls={focusHotspot.id === "monitor-direito" ? "right" : "left"}
                    />
                  )}
                  {focusHotspot.collection?.layout === "browser" && focusHotspot.art && (
                    <SitesView
                      art={focusHotspot.art}
                      sites={getPieces(focusHotspot.collection.pieceSlugs)}
                      index={(screenIndex[focusHotspot.id] ?? 0) % Math.max(1, focusHotspot.collection.pieceSlugs.length)}
                      onIndex={(i) => setScreenIndex((prev) => ({ ...prev, [focusHotspot.id]: i }))}
                    />
                  )}
                  {focusHotspot.collection?.layout === "desktop" && focusHotspot.art && (
                    <DesktopView
                      art={focusHotspot.art}
                      title={focusHotspot.collection.title ? t(focusHotspot.collection.title) : t(focusHotspot.label)}
                      {...desktopParts(focusHotspot)}
                      onOpenPiece={open}
                      keyboard={!modalPiece}
                      initialOpen={desktopOpen}
                    />
                  )}
                  {/* Pessoa na frente da tela: fora de foco, por cima do projeto */}
                  {focusHotspot.art?.foreground && (
                    <ForegroundBlur
                      area={focusHotspot.art.foreground}
                      src={scene.src}
                      tint={phase === "day" ? null : roomTintColor(phase, lampOn)}
                      tintOpacity={ZOOM_EXPOSURE}
                    />
                  )}
                </motion.div>
              </>
            )}

            {debug && <DebugLayer hotspots={hotspots} />}
          </motion.div>
        </motion.div>

        <WebcamOverlay zoom={camera.scale} />

        {/* Quadro e caneca: setas trocam a imagem/estilo (fica no objeto ao sair) */}
        {(focusHotspot?.collection?.layout === "frame" ||
          focusHotspot?.collection?.layout === "mug" ||
          ((focusHotspot?.collection?.layout === "pen" || focusHotspot?.collection?.layout === "cup") &&
            focusHotspot.collection.pieceSlugs.length > 0) ||
          focusHotspot?.collection?.layout === "cover" ||
          focusHotspot?.collection?.layout === "phone") && (
          <PickerBar
            key={`picker-${focusHotspot.id}`}
            items={getPieces(focusHotspot.collection.pieceSlugs)}
            index={(screenIndex[focusHotspot.id] ?? 0) % Math.max(1, focusHotspot.collection.pieceSlugs.length)}
            onIndex={(i) => setScreenIndex((prev) => ({ ...prev, [focusHotspot.id]: i }))}
            onExpand={open}
            noun={
              { frame: "Imagem", mug: "Estilo", cup: "Modelo", pen: "Design", cover: "Capa", phone: "Projeto" }[
                focusHotspot.collection.layout as "frame" | "mug" | "cup" | "pen" | "cover" | "phone"
              ]
            }
            keyboard={!modalPiece}
          />
        )}
        {/* Celular: a tela de frente, no centro (na mesa ele está deitado) */}
        {focusHotspot?.collection?.layout === "phone" &&
          !cameraMoving &&
          (() => {
            const items = getPieces(focusHotspot.collection.pieceSlugs);
            const current = items[(screenIndex[focusHotspot.id] ?? 0) % Math.max(1, items.length)];
            return current ? <PhoneView piece={current} /> : null;
          })()}
        {/* Objetos em 3D no centro: caneta, caneca, copo e agenda (o design escolhido vira textura) */}
        {(focusHotspot?.collection?.layout === "pen" ||
          focusHotspot?.collection?.layout === "mug" ||
          focusHotspot?.collection?.layout === "cup" ||
          focusHotspot?.collection?.layout === "cover") &&
          !cameraMoving &&
          (() => {
            const items = getPieces(focusHotspot.collection.pieceSlugs);
            const current = items[(screenIndex[focusHotspot.id] ?? 0) % Math.max(1, items.length)];
            return (
              <Object3DView
                key={`3d-${focusHotspot.id}`}
                kind={
                  ({ pen: "pen", mug: "mug", cup: "cup", cover: "agenda" } as const)[
                    focusHotspot.collection.layout as "pen" | "mug" | "cup" | "cover"
                  ] satisfies Object3DKind
                }
                title={current ? t(current.title) : t(focusHotspot.label)}
                textureSrc={current?.images[0]?.src}
                backTextureSrc={current?.images[1]?.src}
              />
            );
          })()}

        {/* TV: título, descrição e o botão para o YouTube */}
        {focusHotspot?.collection?.layout === "tv" && !cameraMoving && <TvView />}

        {focusHotspot && (
          <button
            type="button"
            onClick={exitZoom}
            className="font-pixel absolute right-[2.5%] bottom-[3%] z-40 cursor-pointer border-2 border-white/70 bg-[#141416]/85 px-3 pt-0.5 pb-1 text-[clamp(14px,1.8vw,24px)] leading-none text-white shadow-[2px_2px_0_0_#000] hover:border-(--accent) hover:text-(--accent) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent)"
          >
            ← Voltar
          </button>
        )}
      </div>

      {/* Assistente: conversa ao lado da caixa de som (fora da cena: no celular
          a cena é baixa demais, o painel vira uma folha embaixo) */}
      {focusHotspot?.collection?.layout === "assistant" && !cameraMoving && (
        <AssistantView onActive={setAssistantActive} />
      )}
      {/* Sites: nome, o que o Eduardo fez, setas e o link (fora da cena: no celular fica embaixo dela) */}
      {focusHotspot?.collection?.layout === "browser" && !cameraMoving && (
        <SiteInfo
          sites={getPieces(focusHotspot.collection.pieceSlugs)}
          index={(screenIndex[focusHotspot.id] ?? 0) % Math.max(1, focusHotspot.collection.pieceSlugs.length)}
          onIndex={(i) => setScreenIndex((prev) => ({ ...prev, [focusHotspot.id]: i }))}
          onComment={commentOn}
          keyboard={!modalPiece}
        />
      )}
      {/* Personagem: "Sobre mim" com o contato, ao lado da cena (como a assistente) */}
      {focusHotspot?.collection?.layout === "about" && !cameraMoving && (
        <AboutView
          onGuestbook={() => pushSearchParam(FOCUS_PARAM, GUESTBOOK_ID)}
          onClose={exitZoom}
          scrollToContact={jumpToContact}
          onContactShown={() => setJumpToContact(false)}
        />
      )}
      {/* Caderno de recados aberto, por cima da cena (no celular, uma página por vez) */}
      {focusHotspot?.collection?.layout === "guestbook" && !cameraMoving && (
        <GuestbookView about={aboutSlug} onOpenPiece={open} onClose={exitZoom} keyboard={!modalPiece} />
      )}

      {!debug && !focusHotspot && (
        // No centro, embaixo: o canto de baixo à direita é a poltrona com o caderno de recados.
        <div className="absolute bottom-3 left-1/2 z-30 flex -translate-x-1/2 gap-2 whitespace-nowrap">
          {/* Contato sempre a um clique, mesmo sem explorar a cena */}
          <button
            type="button"
            onClick={() => {
              rawX.set(0);
              rawY.set(0);
              setJumpToContact(true);
              pushSearchParam(FOCUS_PARAM, ABOUT_ID);
            }}
            className="scene-btn font-pixel"
          >
            Contato
          </button>
          <button
            ref={listButtonRef}
            type="button"
            onClick={() => setListOpen(true)}
            aria-haspopup="dialog"
            className="scene-btn font-pixel"
          >
            Ver lista de peças
          </button>
        </div>
      )}

      <AnimatePresence onExitComplete={restoreListFocus}>
        {listOpen && (
          <PieceList
            hotspots={hotspots}
            pieces={pieces}
            onSelect={selectFromList}
            onClose={closeList}
          />
        )}
      </AnimatePresence>

      <AnimatePresence onExitComplete={restoreFocus}>
        {modalPiece && (
          <PieceViewer
            key={modalSet ? `set:${pieceHotspot?.id}` : modalPiece.slug}
            piece={modalPiece}
            set={modalSet ?? undefined}
            delay={modalDelay}
            onClose={close}
            onComment={() => commentOn(modalPiece.slug)}
          />
        )}
      </AnimatePresence>
    </section>
  );
}
