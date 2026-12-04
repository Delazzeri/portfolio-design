"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import type { Piece, PieceImage } from "@/types";
import { t } from "@/lib/text";
import { BROWSER_COLORS, wipView } from "@/lib/browser-layout";

/**
 * Visualizações de projetos em andamento (`Piece.wip`), dentro da tela, sem
 * abrir o visualizador. Usam `var(--dk)` (camada 4× da DesktopView).
 */
export function WipView({ piece }: { piece: Piece }) {
  const view = wipView(piece);
  return (
    <div
      className="relative size-full overflow-hidden"
      style={{ background: view === "page" ? BROWSER_COLORS.page : BROWSER_COLORS.workspace }}
    >
      {view === "page" && <PageView key={piece.slug} piece={piece} />}
      {view === "book" && <BookView key={piece.slug} piece={piece} />}
      {view === "gallery" && <GalleryView key={piece.slug} piece={piece} />}
    </div>
  );
}

const pct = (f: number) => `${f * 100}%`;

/* ------------------------------------------------------------------ */
/* Página longa rolando sozinha (landing page)                         */
/* ------------------------------------------------------------------ */

/** Rolagem automática: espera no topo, desce, espera no fim, volta ao topo. */
const WAIT_MS = 1800;
/** Velocidade, em alturas da janela por segundo. */
const DOWN_SPEED = 0.12;
const UP_SPEED = 1.4;
/** Depois de rolar à mão, a rolagem automática espera um pouco. */
const MANUAL_PAUSE_MS = 3500;

/**
 * Página longa rolando sozinha. Com `stack`, todas as imagens da peça ficam
 * empilhadas na rolagem (telas de um app no celular); sem ele, só a primeira.
 */
export function PageView({ piece, stack = false }: { piece: Piece; stack?: boolean }) {
  const reduceMotion = useReducedMotion();
  const viewportRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLDivElement>(null);
  const thumbRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef(0);
  const manualUntilRef = useRef(0);
  const dragRef = useRef<{ y: number; start: number } | null>(null);
  const pages = stack ? piece.images : piece.images.slice(0, 1);

  /** Limite da rolagem, em px de layout (não afetados pelo zoom da câmera). */
  const maxScroll = () => {
    const vp = viewportRef.current;
    const img = imgRef.current;
    return vp && img ? Math.max(0, img.offsetHeight - vp.offsetHeight) : 0;
  };

  const apply = () => {
    const max = maxScroll();
    scrollRef.current = Math.min(max, Math.max(0, scrollRef.current));
    if (imgRef.current) imgRef.current.style.transform = `translateY(${-scrollRef.current}px)`;
    const vp = viewportRef.current;
    const img = imgRef.current;
    if (thumbRef.current && vp && img && img.offsetHeight > 0) {
      const ratio = Math.min(1, vp.offsetHeight / img.offsetHeight);
      thumbRef.current.style.height = pct(ratio);
      thumbRef.current.style.top = pct(max > 0 ? (scrollRef.current / max) * (1 - ratio) : 0);
    }
  };

  /** Rola à mão (em px de layout) e pausa a rolagem automática. */
  const scrollBy = (dy: number) => {
    scrollRef.current += dy;
    manualUntilRef.current = performance.now() + MANUAL_PAUSE_MS;
    apply();
  };

  /** px de layout por px de tela (a câmera e a camada 4× mudam a escala). */
  const layoutPerScreenPx = () => {
    const vp = viewportRef.current;
    if (!vp) return 1;
    const h = vp.getBoundingClientRect().height;
    return h > 0 ? vp.offsetHeight / h : 1;
  };

  // Página "em execução": rolagem automática.
  useEffect(() => {
    if (reduceMotion) return;
    let phase: "wait-top" | "down" | "wait-bottom" | "up" = "wait-top";
    let phaseStart = performance.now();
    let last = phaseStart;
    let raf = 0;
    const frame = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      const vp = viewportRef.current;
      const max = maxScroll();
      if (now < manualUntilRef.current) {
        // Depois de rolar à mão, continua de onde parou.
        phase = scrollRef.current >= max ? "wait-bottom" : "down";
        phaseStart = now;
      } else if (vp && max > 0) {
        const speed = vp.offsetHeight;
        if (phase === "wait-top" && now - phaseStart > WAIT_MS) phase = "down";
        else if (phase === "down") {
          scrollRef.current += speed * DOWN_SPEED * dt;
          if (scrollRef.current >= max) {
            phase = "wait-bottom";
            phaseStart = now;
          }
        } else if (phase === "wait-bottom" && now - phaseStart > WAIT_MS) phase = "up";
        else if (phase === "up") {
          scrollRef.current -= speed * UP_SPEED * dt;
          if (scrollRef.current <= 0) {
            phase = "wait-top";
            phaseStart = now;
          }
        }
        apply();
      }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- as funções só leem refs
  }, [reduceMotion]);

  // Roda do mouse rola a página (listener não passivo para não rolar o site todo).
  useEffect(() => {
    const vp = viewportRef.current;
    if (!vp) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      scrollBy(e.deltaY * layoutPerScreenPx());
    };
    vp.addEventListener("wheel", onWheel, { passive: false });
    return () => vp.removeEventListener("wheel", onWheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- as funções só leem refs
  }, []);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { y: e.clientY, start: scrollRef.current };
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    scrollRef.current = drag.start - (e.clientY - drag.y) * layoutPerScreenPx();
    manualUntilRef.current = performance.now() + MANUAL_PAUSE_MS;
    apply();
  };
  const endDrag = () => {
    dragRef.current = null;
  };

  const onKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const vp = viewportRef.current;
    if (!vp) return;
    const h = vp.offsetHeight;
    const steps: Record<string, number> = {
      ArrowDown: h * 0.15,
      ArrowUp: -h * 0.15,
      PageDown: h * 0.85,
      PageUp: -h * 0.85,
      " ": h * 0.85,
      Home: -1e7,
      End: 1e7,
    };
    if (e.key in steps) {
      e.preventDefault();
      scrollBy(steps[e.key]);
    }
  };

  return (
    <div
      ref={viewportRef}
      tabIndex={0}
      aria-label={`${t(piece.title)}: role com as setas`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onKeyDown={onKey}
      className="browser-viewport absolute inset-0 cursor-grab touch-none overflow-hidden outline-none select-none active:cursor-grabbing"
    >
      <div ref={imgRef} className="absolute top-0 left-0 w-full">
        {pages.map((page) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={page.src}
            src={page.src}
            alt={t(page.alt)}
            width={page.width}
            height={page.height}
            draggable={false}
            onLoad={apply}
            className="block h-auto w-full max-w-none"
          />
        ))}
      </div>
      {/* Barra de rolagem */}
      <div aria-hidden className="absolute top-0 right-0 bottom-0 w-[calc(0.35*var(--dk))] bg-black/10">
        <div ref={thumbRef} className="absolute inset-x-0 bg-black/35" />
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Livro: capa sozinha à direita, depois páginas em pares              */
/* ------------------------------------------------------------------ */

export function BookView({ piece }: { piece: Piece }) {
  const reduceMotion = useReducedMotion();
  const pages = piece.images;
  const spreads = Math.floor(pages.length / 2) + 1;
  const [spread, setSpread] = useState(0);
  const [dir, setDir] = useState(1);
  const left = spread === 0 ? null : (pages[spread * 2 - 1] ?? null);
  const right = pages[spread * 2] ?? null;

  const go = (step: number) => {
    const next = Math.min(spreads - 1, Math.max(0, spread + step));
    if (next === spread) return;
    setDir(step);
    setSpread(next);
  };

  const label =
    spread === 0 ? "Capa"
    : left && right ? `págs. ${spread * 2}–${spread * 2 + 1} de ${pages.length}`
    : `pág. ${spread * 2} de ${pages.length}`;

  const ratio = pages[0] ? pages[0].width / pages[0].height : 0.7;

  return (
    <div
      tabIndex={0}
      aria-label={`${t(piece.title)}: ${label}. Setas folheiam.`}
      onKeyDown={(e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          go(e.key === "ArrowRight" ? 1 : -1);
        }
      }}
      className="browser-viewport absolute inset-0 outline-none"
    >
      <AnimatePresence mode="wait" initial={false} custom={dir}>
        <motion.div
          key={spread}
          className="absolute inset-x-[6%] top-[6%] bottom-[16%] flex items-center justify-center"
          initial={reduceMotion ? false : { opacity: 0, x: dir * 24 }}
          animate={{ opacity: 1, x: 0 }}
          exit={reduceMotion ? undefined : { opacity: 0, x: -dir * 24 }}
          transition={{ duration: 0.22 }}
        >
          <BookPage image={left} ratio={ratio} side="left" />
          <BookPage image={right} ratio={ratio} side="right" />
        </motion.div>
      </AnimatePresence>
      <Pager label={label} onPrev={() => go(-1)} onNext={() => go(1)} canPrev={spread > 0} canNext={spread < spreads - 1} />
    </div>
  );
}

function BookPage({ image, ratio, side }: { image: PieceImage | null; ratio: number; side: "left" | "right" }) {
  return (
    <div className="relative h-full" style={{ aspectRatio: `${ratio}` }}>
      {image && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image.src}
            alt={t(image.alt)}
            width={image.width}
            height={image.height}
            draggable={false}
            className="size-full object-cover shadow-[calc(0.15*var(--dk))_calc(0.15*var(--dk))_0_0_rgba(0,0,0,0.45)]"
          />
          {/* Dobra do livro */}
          <span
            aria-hidden
            className="absolute inset-y-0 w-[12%]"
            style={{
              [side === "left" ? "right" : "left"]: 0,
              background: `linear-gradient(to ${side === "left" ? "left" : "right"}, rgba(0,0,0,0.35), rgba(0,0,0,0))`,
            }}
          />
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Galeria: uma imagem por vez (identidade, quadro…)                   */
/* ------------------------------------------------------------------ */

export function GalleryView({ piece }: { piece: Piece }) {
  const reduceMotion = useReducedMotion();
  const images = piece.images;
  const [i, setI] = useState(0);
  const image = images[i];
  const go = (step: number) => setI((v) => (v + step + images.length) % images.length);
  const label = `${i + 1} / ${images.length}`;

  return (
    <div
      tabIndex={0}
      aria-label={`${t(piece.title)}: imagem ${label}. Setas trocam.`}
      onKeyDown={(e) => {
        if ((e.key === "ArrowRight" || e.key === "ArrowLeft") && images.length > 1) {
          e.preventDefault();
          go(e.key === "ArrowRight" ? 1 : -1);
        }
      }}
      className="browser-viewport absolute inset-0 outline-none"
    >
      <AnimatePresence mode="wait" initial={false}>
        {image && (
          <motion.img
            key={image.src}
            src={image.src}
            alt={t(image.alt)}
            width={image.width}
            height={image.height}
            draggable={false}
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={reduceMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-x-[5%] top-[5%] bottom-[16%] m-auto size-auto max-h-[79%] max-w-[90%] object-contain shadow-[calc(0.15*var(--dk))_calc(0.15*var(--dk))_0_0_rgba(0,0,0,0.45)]"
          />
        )}
      </AnimatePresence>
      {images.length > 1 && (
        <Pager label={label} onPrev={() => go(-1)} onNext={() => go(1)} canPrev canNext />
      )}
    </div>
  );
}

/** Controles no canto inferior direito (a cabeça cobre a esquerda). */
function Pager({
  label,
  onPrev,
  onNext,
  canPrev,
  canNext,
}: {
  label: string;
  onPrev: () => void;
  onNext: () => void;
  canPrev: boolean;
  canNext: boolean;
}) {
  return (
    <div className="absolute right-[3%] bottom-[3.5%] flex items-center gap-[calc(0.2*var(--dk))]">
      <button type="button" aria-label="Anterior" onClick={onPrev} disabled={!canPrev} className="desktop-btn font-pixel disabled:opacity-35">
        ‹
      </button>
      <span className="font-pixel min-w-[calc(2.6*var(--dk))] text-center text-[calc(0.45*var(--dk))] leading-none text-white/80" aria-live="polite">
        {label}
      </span>
      <button type="button" aria-label="Próximo" onClick={onNext} disabled={!canNext} className="desktop-btn font-pixel disabled:opacity-35">
        ›
      </button>
    </div>
  );
}
