"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import type { PieceImage } from "@/types";
import { t } from "@/lib/text";

type ZoomPanProps = {
  image: PieceImage;
  /** Swipe horizontal sem zoom: 1 = próxima, -1 = anterior. */
  onSwipe?: (direction: 1 | -1) => void;
};

type View = { s: number; x: number; y: number };
type Point = { x: number; y: number };

const MIN_SCALE = 1;
const MAX_SCALE = 5;
const BUTTON_STEP = 1.5;
const DOUBLE_TAP_SCALE = 2.5;
const SWIPE_MIN_PX = 50;
const DOUBLE_TAP_MS = 300;

const clamp = (n: number, min: number, max: number): number => Math.min(max, Math.max(min, n));
const IDENTITY: View = { s: 1, x: 0, y: 0 };

/**
 * Zoom e arraste feitos à mão: roda do mouse, duplo clique/toque, pinça,
 * botões + / − e arraste quando ampliado. Use `key={image.src}` para
 * reiniciar ao trocar de imagem.
 */
export function ZoomPan({ image, onSwipe }: ZoomPanProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [view, setView] = useState<View>(IDENTITY);
  const [animating, setAnimating] = useState(true);
  const [dragging, setDragging] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const viewRef = useRef<View>(IDENTITY);

  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef({
    start: { x: 0, y: 0 } as Point,
    startView: IDENTITY,
    pinchDist: 0,
    pinchMid: { x: 0, y: 0 } as Point,
    moved: false,
    multi: false,
    lastTap: { time: 0, x: 0, y: 0 },
    lastPointerType: "mouse",
  });

  /** Mantém a imagem dentro da área visível. */
  const clampView = useCallback((v: View): View => {
    const c = containerRef.current;
    const img = imgRef.current;
    const s = clamp(v.s, MIN_SCALE, MAX_SCALE);
    if (!c || !img) return { s, x: v.x, y: v.y };
    const maxX = Math.max(0, (img.offsetWidth * s - c.clientWidth) / 2);
    const maxY = Math.max(0, (img.offsetHeight * s - c.clientHeight) / 2);
    return { s, x: clamp(v.x, -maxX, maxX), y: clamp(v.y, -maxY, maxY) };
  }, []);

  const apply = useCallback(
    (v: View, animate: boolean) => {
      const next = clampView(v);
      viewRef.current = next;
      setAnimating(animate);
      setView(next);
    },
    [clampView],
  );

  /** Zoom mantendo fixo o ponto `p` (coordenadas a partir do centro). */
  const zoomAt = useCallback(
    (factor: number, p: Point, animate: boolean) => {
      const v = viewRef.current;
      const s = clamp(v.s * factor, MIN_SCALE, MAX_SCALE);
      const k = s / v.s;
      apply({ s, x: p.x - (p.x - v.x) * k, y: p.y - (p.y - v.y) * k }, animate);
    },
    [apply],
  );

  const toLocal = useCallback((clientX: number, clientY: number): Point => {
    const box = containerRef.current?.getBoundingClientRect();
    if (!box) return { x: 0, y: 0 };
    return { x: clientX - box.left - box.width / 2, y: clientY - box.top - box.height / 2 };
  }, []);

  const toggleZoom = useCallback(
    (p: Point) => {
      if (viewRef.current.s > 1.01) apply(IDENTITY, true);
      else zoomAt(DOUBLE_TAP_SCALE, p, true);
    },
    [apply, zoomAt],
  );

  // Roda do mouse (listener não-passivo para poder impedir o scroll).
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const delta = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      zoomAt(Math.exp(-delta * 0.002), toLocal(e.clientX, e.clientY), false);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt, toLocal]);

  // Reajusta os limites quando a janela muda de tamanho.
  useEffect(() => {
    const onResize = () => apply(viewRef.current, false);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [apply]);

  const beginSingle = (p: Point) => {
    const g = gesture.current;
    g.start = p;
    g.startView = viewRef.current;
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    if ((e.target as HTMLElement).closest("button")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const g = gesture.current;
    g.lastPointerType = e.pointerType;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointers.current.size === 1) {
      g.moved = false;
      g.multi = false;
      beginSingle({ x: e.clientX, y: e.clientY });
      setDragging(true);
    } else if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      g.multi = true;
      g.pinchDist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      g.pinchMid = toLocal((a.x + b.x) / 2, (a.y + b.y) / 2);
      g.startView = viewRef.current;
    }
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const g = gesture.current;

    if (pointers.current.size >= 2) {
      const [a, b] = [...pointers.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      const mid = toLocal((a.x + b.x) / 2, (a.y + b.y) / 2);
      const base = g.startView;
      const s = clamp((base.s * dist) / g.pinchDist, MIN_SCALE, MAX_SCALE);
      const k = s / base.s;
      g.moved = true;
      apply(
        { s, x: mid.x - (g.pinchMid.x - base.x) * k, y: mid.y - (g.pinchMid.y - base.y) * k },
        false,
      );
      return;
    }

    const dx = e.clientX - g.start.x;
    const dy = e.clientY - g.start.y;
    if (Math.abs(dx) > 6 || Math.abs(dy) > 6) g.moved = true;
    if (viewRef.current.s > 1.01) {
      apply({ s: g.startView.s, x: g.startView.x + dx, y: g.startView.y + dy }, false);
    }
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!pointers.current.has(e.pointerId)) return;
    pointers.current.delete(e.pointerId);
    const g = gesture.current;

    if (pointers.current.size === 1) {
      // Saiu da pinça: continua arrastando com o dedo restante sem pular.
      const [rest] = [...pointers.current.values()];
      beginSingle(rest);
      return;
    }
    if (pointers.current.size > 0) return;

    setDragging(false);
    setAnimating(true);
    const dx = e.clientX - g.start.x;
    const dy = e.clientY - g.start.y;

    if (!g.moved && e.pointerType !== "mouse") {
      const now = performance.now();
      const last = g.lastTap;
      if (now - last.time < DOUBLE_TAP_MS && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 30) {
        toggleZoom(toLocal(e.clientX, e.clientY));
        g.lastTap = { time: 0, x: 0, y: 0 };
      } else {
        g.lastTap = { time: now, x: e.clientX, y: e.clientY };
      }
      return;
    }

    if (
      !g.multi &&
      viewRef.current.s <= 1.01 &&
      Math.abs(dx) > SWIPE_MIN_PX &&
      Math.abs(dx) > Math.abs(dy) * 1.2
    ) {
      onSwipe?.(dx < 0 ? 1 : -1);
    }
  };

  const onDoubleClick = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (gesture.current.lastPointerType !== "mouse") return;
    if ((e.target as HTMLElement).closest("button")) return;
    toggleZoom(toLocal(e.clientX, e.clientY));
  };

  const zoomed = view.s > 1.01;

  return (
    <div
      ref={containerRef}
      className={`relative flex size-full touch-none items-center justify-center overflow-hidden select-none ${
        zoomed ? (dragging ? "cursor-grabbing" : "cursor-grab") : "cursor-zoom-in"
      }`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onDoubleClick={onDoubleClick}
    >
      {!loaded && (
        <span className="font-pixel absolute text-xl text-white/40" aria-hidden>
          Carregando…
        </span>
      )}
      {/* <img> simples: o zoom precisa da imagem em resolução cheia. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={imgRef}
        src={image.src}
        alt={t(image.alt)}
        width={image.width}
        height={image.height}
        draggable={false}
        decoding="async"
        onLoad={() => setLoaded(true)}
        className={`h-auto max-h-full w-auto max-w-full object-contain will-change-transform ${
          loaded ? "opacity-100" : "opacity-0"
        }`}
        style={{
          transform: `translate3d(${view.x}px, ${view.y}px, 0) scale(${view.s})`,
          transition: animating ? "transform 180ms ease-out, opacity 150ms" : "opacity 150ms",
        }}
      />

      {/* Controles de zoom */}
      <div className="absolute right-3 bottom-3 z-10 flex items-stretch border-2 border-[#2a2a2f] bg-[#111113]/90 text-white shadow-[2px_2px_0_0_#000]">
        <button
          type="button"
          aria-label="Diminuir zoom"
          disabled={view.s <= MIN_SCALE + 0.01}
          onClick={() => zoomAt(1 / BUTTON_STEP, { x: 0, y: 0 }, true)}
          className="viewer-btn size-9"
        >
          −
        </button>
        <button
          type="button"
          aria-label="Restaurar zoom"
          onClick={() => apply(IDENTITY, true)}
          className="viewer-btn font-pixel min-w-14 px-1 text-lg tabular-nums"
        >
          {Math.round(view.s * 100)}%
        </button>
        <button
          type="button"
          aria-label="Aumentar zoom"
          disabled={view.s >= MAX_SCALE - 0.01}
          onClick={() => zoomAt(BUTTON_STEP, { x: 0, y: 0 }, true)}
          className="viewer-btn size-9"
        >
          +
        </button>
      </div>
    </div>
  );
}
