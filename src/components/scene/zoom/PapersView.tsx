"use client";

import type { HotspotArt, Piece } from "@/types";
import { t } from "@/lib/text";

type PapersViewProps = {
  art: HotspotArt;
  items: Piece[];
  onOpen: (slug: string) => void;
};

/**
 * Com zoom nos papéis presos na lateral da mesa (rascunhos): um botão no
 * formato de cada papel (o desenho é o SlotArt). Clicar abre o rascunho.
 */
export function PapersView({ art, items, onOpen }: PapersViewProps) {
  const quads = art.papers ?? [];
  return (
    <div
      className="absolute"
      style={{ left: `${art.rect.left}%`, top: `${art.rect.top}%`, width: `${art.rect.width}%`, height: `${art.rect.height}%` }}
    >
      {quads.map((quad, i) => {
        const piece = items[i];
        if (!piece) return null;
        const xs = quad.map(([x]) => x);
        const ys = quad.map(([, y]) => y);
        const x0 = Math.min(...xs);
        const y0 = Math.min(...ys);
        const w = Math.max(...xs) - x0;
        const h = Math.max(...ys) - y0;
        // Formato do papel dentro da caixa do botão.
        const polygon = quad.map(([x, y]) => `${(((x - x0) / w) * 100).toFixed(2)}% ${(((y - y0) / h) * 100).toFixed(2)}%`).join(", ");
        return (
          <button
            key={piece.slug}
            type="button"
            data-piece={piece.slug}
            data-zoom-item=""
            aria-label={t(piece.title)}
            onClick={() => onOpen(piece.slug)}
            className="paper-item group absolute cursor-pointer"
            style={{ left: `${x0 * 100}%`, top: `${y0 * 100}%`, width: `${w * 100}%`, height: `${h * 100}%` }}
          >
            <span aria-hidden className="paper-outline absolute inset-0" style={{ clipPath: `polygon(${polygon})` }} />
            <span
              aria-hidden
              className="font-pixel pointer-events-none absolute top-full left-1/2 z-10 mt-[0.2cqw] -translate-x-1/2 bg-[#141416] px-[0.25cqw] pb-[0.05cqw] text-[0.5cqw] leading-none whitespace-nowrap text-(--accent) opacity-0 shadow-[0.1cqw_0.1cqw_0_0_#000] transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
            >
              {t(piece.title)}
            </span>
          </button>
        );
      })}
    </div>
  );
}
