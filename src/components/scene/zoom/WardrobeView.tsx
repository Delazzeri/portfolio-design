"use client";

import type { Piece } from "@/types";
import wardrobe from "@/data/wardrobe.json";
import { t } from "@/lib/text";

type WardrobeViewProps = {
  items: Piece[];
  onOpen: (slug: string) => void;
};

/**
 * Com zoom no guarda-roupa: um botão sobre cada roupa pendurada (o desenho é a
 * camada public/scene/wardrobe.png; as caixas vêm de scripts/make-wardrobe.mjs).
 * As peças ocupam as roupas da esquerda para a direita. As roupas se encostam e
 * a da esquerda fica por cima (z-index), como no desenho.
 */
export function WardrobeView({ items, onOpen }: WardrobeViewProps) {
  return (
    <>
      {wardrobe.garments.map((box, i) => {
        const piece = items[i];
        if (!piece) return null;
        // Perto da borda esquerda da cena, a etiqueta abre para a direita (não é cortada).
        const nearEdge = box.left < 3;
        return (
          <button
            key={piece.slug}
            type="button"
            data-piece={piece.slug}
            data-zoom-item=""
            aria-label={t(piece.title)}
            onClick={() => onOpen(piece.slug)}
            className="paper-item group absolute cursor-pointer"
            style={{ left: `${box.left}%`, top: `${box.top}%`, width: `${box.width}%`, height: `${box.height}%`, zIndex: wardrobe.garments.length - i }}
          >
            <span aria-hidden className="paper-outline absolute inset-0" />
            <span
              aria-hidden
              className={`font-pixel pointer-events-none absolute bottom-full z-10 mb-[0.2cqw] ${nearEdge ? "left-0" : "left-1/2 -translate-x-1/2"} bg-[#141416] px-[0.25cqw] pb-[0.05cqw] text-[0.5cqw] leading-none whitespace-nowrap text-(--accent) opacity-0 shadow-[0.1cqw_0.1cqw_0_0_#000] transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100`}
            >
              {t(piece.title)}
            </span>
          </button>
        );
      })}
    </>
  );
}
