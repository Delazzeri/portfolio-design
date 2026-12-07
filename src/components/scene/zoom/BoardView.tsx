"use client";

import type { BoardItemRect } from "@/lib/board-layout";
import type { HotspotRect, Piece } from "@/types";
import { boardLayout, stickerLayout } from "@/lib/board-layout";
import { t } from "@/lib/text";

type BoardViewProps = {
  rect: HotspotRect;
  items: Piece[];
  sceneAspect: number;
  onOpen: (slug: string) => void;
};

const ratioOf = (p: Piece) => (p.images[0] ? p.images[0].height / p.images[0].width : 1);

/**
 * Com zoom no mural: um botão sobre cada papel preso e cada adesivo (o desenho
 * em si é o SlotArt, que fica mais nítido no zoom).
 */
export function BoardView({ rect, items, sceneAspect, onOpen }: BoardViewProps) {
  const papers = items.filter((p) => !p.sticker);
  const stickers = items.filter((p) => p.sticker);
  // largura/altura do mural em pixels reais
  const boardAspect = (rect.width / rect.height) * sceneAspect;
  const placed: { piece: Piece; it: BoardItemRect }[] = [
    ...boardLayout(papers.map(ratioOf), boardAspect, stickers.length > 0).map((it, i) => ({ piece: papers[i], it })),
    ...stickerLayout(stickers.map(ratioOf), boardAspect, papers.length).flatMap((it, i) => (it ? [{ piece: stickers[i], it }] : [])),
  ];

  return (
    <div
      className="absolute"
      style={{ left: `${rect.left}%`, top: `${rect.top}%`, width: `${rect.width}%`, height: `${rect.height}%` }}
    >
      {placed.map(({ piece, it }) => (
        <button
          key={piece.slug}
          type="button"
          data-piece={piece.slug}
          data-zoom-item=""
          aria-label={piece.sticker ? `Adesivo: ${t(piece.title)}` : t(piece.title)}
          onClick={() => onOpen(piece.slug)}
          className={`board-item group absolute cursor-pointer ${piece.sticker ? "board-sticker" : ""}`}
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
      ))}
    </div>
  );
}
