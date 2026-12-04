"use client";

import { useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import type { Hotspot, HotspotRect } from "@/types";

type DebugLayerProps = {
  hotspots: Hotspot[];
};

type Point = { x: number; y: number };

const round = (n: number): number => Math.round(n * 10) / 10;
const clamp = (n: number): number => Math.min(100, Math.max(0, n));

function toRect(a: Point, b: Point): HotspotRect {
  return {
    left: round(Math.min(a.x, b.x)),
    top: round(Math.min(a.y, b.y)),
    width: round(Math.abs(a.x - b.x)),
    height: round(Math.abs(a.y - b.y)),
  };
}

const formatRect = (r: HotspotRect): string =>
  `rect: { left: ${r.left}, top: ${r.top}, width: ${r.width}, height: ${r.height} },`;

/**
 * Modo `?debug=1`: mostra todos os hotspots (inclusive sem peça) e permite
 * desenhar um retângulo para obter o `rect` em %.
 */
export function DebugLayer({ hotspots }: DebugLayerProps) {
  const layerRef = useRef<HTMLDivElement>(null);
  const [drawMode, setDrawMode] = useState(true);
  const [start, setStart] = useState<Point | null>(null);
  const [current, setCurrent] = useState<Point | null>(null);
  const [lastRect, setLastRect] = useState<HotspotRect | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const toPercent = (e: ReactPointerEvent): Point => {
    const box = layerRef.current?.getBoundingClientRect();
    if (!box) return { x: 0, y: 0 };
    return {
      x: clamp(((e.clientX - box.left) / box.width) * 100),
      y: clamp(((e.clientY - box.top) / box.height) * 100),
    };
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const p = toPercent(e);
    setStart(p);
    setCurrent(p);
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (start) setCurrent(toPercent(e));
  };

  const onPointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!start) return;
    const rect = toRect(start, toPercent(e));
    setStart(null);
    setCurrent(null);
    if (rect.width < 0.5 || rect.height < 0.5) return;
    setLastRect(rect);
    console.log(`[debug] ${formatRect(rect)}`);
  };

  const copy = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      window.setTimeout(() => setCopied(null), 1200);
    } catch {
      console.log(text);
    }
  };

  const drawing = start && current ? toRect(start, current) : null;
  const shown = drawing ?? lastRect;

  return (
    <>
      <div
        ref={layerRef}
        className={`absolute inset-0 z-30 ${drawMode ? "cursor-crosshair touch-none" : "pointer-events-none"}`}
        onPointerDown={drawMode ? onPointerDown : undefined}
        onPointerMove={drawMode ? onPointerMove : undefined}
        onPointerUp={drawMode ? onPointerUp : undefined}
      >
        {hotspots.map((h) => (
          <div
            key={h.id}
            className={`pointer-events-none absolute border-2 ${
              h.pieceSlug ? "border-[#3dff8b] bg-[#3dff8b]/10" : "border-dashed border-[#ff5ad1] bg-[#ff5ad1]/10"
            }`}
            style={{
              left: `${h.rect.left}%`,
              top: `${h.rect.top}%`,
              width: `${h.rect.width}%`,
              height: `${h.rect.height}%`,
            }}
          >
            <span className="absolute top-0 left-0 bg-black/80 px-1 font-mono text-[10px] leading-tight text-white">
              {h.id}
            </span>
          </div>
        ))}

        {hotspots.map((h) =>
          h.art ? (
            <div
              key={`art-${h.id}`}
              className="pointer-events-none absolute border border-dotted border-[#4cc9ff]"
              style={{
                left: `${h.art.rect.left}%`,
                top: `${h.art.rect.top}%`,
                width: `${h.art.rect.width}%`,
                height: `${h.art.rect.height}%`,
              }}
            />
          ) : null,
        )}

        {shown && (
          <div
            className="pointer-events-none absolute border-2 border-[#ffd447] bg-[#ffd447]/20"
            style={{
              left: `${shown.left}%`,
              top: `${shown.top}%`,
              width: `${shown.width}%`,
              height: `${shown.height}%`,
            }}
          />
        )}
      </div>

      {/* Painel */}
      <div className="fixed right-3 bottom-3 z-60 w-[min(360px,calc(100vw-24px))] space-y-2 border-2 border-[#ffd447] bg-[#141416]/95 p-3 font-mono text-xs text-white shadow-[4px_4px_0_0_#000]">
        <div className="flex items-center justify-between gap-2">
          <strong className="text-[#ffd447]">DEBUG · hotspots</strong>
          <button
            type="button"
            onClick={() => setDrawMode((v) => !v)}
            className="border border-white/40 px-2 py-0.5 hover:bg-white/10"
          >
            {drawMode ? "Modo: desenhar" : "Modo: interagir"}
          </button>
        </div>
        <p className="text-white/70">
          {drawMode
            ? "Arraste sobre a cena para medir um retângulo."
            : "Hotspots clicáveis normalmente."}{" "}
          <span className="text-[#3dff8b]">Verde</span> = com peça,{" "}
          <span className="text-[#ff5ad1]">rosa</span> = sem peça,{" "}
          <span className="text-[#4cc9ff]">azul</span> = área da arte.
        </p>
        <div className="min-h-9 bg-black/60 p-2 break-all text-[#ffd447]">
          {drawing ? formatRect(drawing) : lastRect ? formatRect(lastRect) : "—"}
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={!lastRect}
            onClick={() => lastRect && copy(formatRect(lastRect), "rect")}
            className="border border-white/40 px-2 py-0.5 hover:bg-white/10 disabled:opacity-40"
          >
            {copied === "rect" ? "Copiado!" : "Copiar rect"}
          </button>
          <button
            type="button"
            onClick={() => copy(JSON.stringify(hotspots, null, 2), "all")}
            className="border border-white/40 px-2 py-0.5 hover:bg-white/10"
          >
            {copied === "all" ? "Copiado!" : "Copiar todos (JSON)"}
          </button>
        </div>
      </div>
    </>
  );
}
