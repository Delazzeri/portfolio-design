"use client";

import type { HotspotRect, Piece } from "@/types";
import { boardLayout } from "@/lib/board-layout";
import { t } from "@/lib/text";

type BoardViewProps = {
  rect: HotspotRect;
  items: Piece[];
  sceneAspect: number;
  onOpen: (slug: string) => void;
};

/**
 * Com zoom no mural: um botão sobre cada papel preso (o desenho em si é o
 * SlotArt, que fica mais nítido no zoom).
 */
export function BoardView({ rect, items, sceneAspect, onOpen }: BoardViewProps) {
  const ratios = items.map((p) => (p.images[0] ? p.images[0].height / p.images[0].width : 1));
  // largura/altura do mural em pixels reais
  const boardAspect = (rect.width / rect.height) * sceneAspect;
  const layout = boardLayout(ratios, boardAspect);

  return (
    <div
      className="absolute"
      style={{ left: `${rect.left}%`, top: `${rect.top}%`, width: `${rect.width}%`, height: `${rect.height}%` }}
    >
      {layout.map((it, i) => {
        const piece = items[i];
        return (
          <button
            key={piece.slug}
            type="button"
            data-piece={piece.slug}
            data-zoom-item=""
            aria-label={t(piece.title)}
            onClick={() => onOpen(piece.slug)}
            className="board-item group absolute cursor-pointer"
            style={{
              left: `${it.x * 100}%`,
              top: `${it.y * 100}%`,
              width: `${it.w * 100}%`,
              height: `${it.h * 100}%`,
              rotate: `${it.tilt}deg`,
            }}
          >
            <span
              aria-hidden
              className="font-pixel pointer-events-none absolute top-full left-1/2 z-10 mt-[0.25cqw] -translate-x-1/2 bg-[#141416] px-[0.25cqw] pb-[0.05cqw] text-[0.5cqw] leading-none whitespace-nowrap text-(--accent) opacity-0 shadow-[0.1cqw_0.1cqw_0_0_#000] transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
              style={{ rotate: `${-it.tilt}deg` }}
            >
              {t(piece.title)}
            </span>
          </button>
        );
      })}
    </div>
  );
}
