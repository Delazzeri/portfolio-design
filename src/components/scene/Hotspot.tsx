"use client";

import type { Hotspot as HotspotData } from "@/types";

type HotspotProps = {
  hotspot: HotspotData;
  /** Nome acessível e texto da etiqueta. */
  title: string;
  onActivate: (hotspot: HotspotData) => void;
};

/** Hotspot interativo quando tem uma peça, uma coleção com peças ou uma ação. */
export function isInteractive(h: HotspotData): boolean {
  if (h.displayOnly) return false;
  return (
    Boolean(h.pieceSlug) ||
    Boolean(h.collection?.pieceSlugs.length) ||
    h.collection?.layout === "about" ||
    h.collection?.layout === "guestbook" ||
    h.collection?.layout === "pen" ||
    h.collection?.layout === "assistant" ||
    h.collection?.layout === "tv" ||
    Boolean(h.action)
  );
}

export function Hotspot({ hotspot, title, onActivate }: HotspotProps) {
  const { rect } = hotspot;
  if (!isInteractive(hotspot)) return null;

  // Etiqueta abaixo quando o objeto está colado no topo da cena.
  const labelBelow = rect.top < 14;

  return (
    <button
      type="button"
      data-hotspot={hotspot.id}
      data-piece={hotspot.pieceSlug ?? undefined}
      aria-label={title}
      onClick={() => onActivate(hotspot)}
      className="group absolute cursor-pointer outline-none"
      style={{
        left: `${rect.left}%`,
        top: `${rect.top}%`,
        width: `${rect.width}%`,
        height: `${rect.height}%`,
      }}
    >
      {/* Área de toque mínima de ~44px, sem alterar o rect base. */}
      <span
        aria-hidden
        className="absolute top-1/2 left-1/2 size-full min-h-11 min-w-11 -translate-x-1/2 -translate-y-1/2"
      />

      {/* Contorno pixelado + brilho */}
      <span
        aria-hidden
        className="hotspot-frame pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100"
      />

      {/* Etiqueta */}
      <span
        aria-hidden
        className={`font-pixel pointer-events-none absolute left-1/2 z-10 -translate-x-1/2 bg-[#141416] px-2 pt-0.5 pb-1 text-base leading-none whitespace-nowrap text-(--accent) opacity-0 shadow-[2px_2px_0_0_#000] transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100 sm:text-lg ${
          labelBelow ? "top-full mt-2" : "bottom-full mb-2"
        }`}
      >
        {title}
      </span>
    </button>
  );
}
