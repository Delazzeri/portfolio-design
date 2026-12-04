"use client";

import type { CSSProperties } from "react";
import type { HotspotRect, Piece } from "@/types";
import { t } from "@/lib/text";

type ShelfViewProps = {
  rows: HotspotRect[];
  books: Piece[];
  /** Com zoom: lombadas clicáveis. Sem zoom: só desenho. */
  active: boolean;
  onOpen: (slug: string) => void;
};

/** Largura base de uma lombada, em % da largura da prateleira. */
const BASE_SPINE = 0.055;
const GAP = 0.004;

type PlacedBook = { piece: Piece; row: number; x: number; w: number; h: number };

/**
 * Distribui os livros pelas prateleiras de forma equilibrada (da esquerda para
 * a direita); se uma prateleira encher, o resto passa para a seguinte.
 */
function placeBooks(rows: HotspotRect[], books: Piece[]): PlacedBook[] {
  const placed: PlacedBook[] = [];
  const perRow = Math.max(1, Math.ceil(books.length / rows.length));
  let row = 0;
  let inRow = 0;
  let x = 0.02;
  for (const piece of books) {
    const w = BASE_SPINE * (piece.spine?.thickness ?? 1);
    if (x + w > 0.98 || (inRow >= perRow && row < rows.length - 1)) {
      row++;
      inRow = 0;
      x = 0.02;
    }
    inRow++;
    if (row >= rows.length) break;
    placed.push({ piece, row, x, w, h: piece.spine?.height ?? 0.88 });
    x += w + GAP;
  }
  return placed;
}

/**
 * Lombadas dos livros nas prateleiras da estante. Ficam sempre desenhadas na
 * cena; com zoom viram botões que abrem o livro.
 */
export function ShelfView({ rows, books, active, onOpen }: ShelfViewProps) {
  const placed = placeBooks(rows, books);

  return (
    <div className="pointer-events-none absolute inset-0">
      {rows.map((r, i) => (
        <div
          key={i}
          aria-hidden
          className="shelf-back absolute"
          style={{ left: `${r.left}%`, top: `${r.top}%`, width: `${r.width}%`, height: `${r.height}%` }}
        />
      ))}

      {placed.map(({ piece, row, x, w, h }) => {
        const r = rows[row];
        const spine = piece.spine;
        const style: CSSProperties = {
          left: `${r.left + x * r.width}%`,
          top: `${r.top + (1 - h) * r.height}%`,
          width: `${w * r.width}%`,
          height: `${h * r.height}%`,
          backgroundColor: spine?.color ?? "#5b4a3a",
          backgroundImage: spine?.image ? `url("${spine.image}")` : undefined,
          color: spine?.textColor ?? "#efe9dc",
        };
        return (
          <button
            key={piece.slug}
            type="button"
            data-piece={piece.slug}
            data-zoom-item={active ? "" : undefined}
            tabIndex={active ? 0 : -1}
            aria-label={t(piece.title)}
            onClick={() => onOpen(piece.slug)}
            className={`book-spine group absolute ${active ? "pointer-events-auto cursor-pointer" : ""}`}
            style={style}
          >
            {!spine?.image && (
              <>
                <span aria-hidden className="book-band top-[6%]" />
                <span aria-hidden className="book-title font-pixel">
                  {t(piece.title)}
                </span>
                <span aria-hidden className="book-band bottom-[6%]" />
              </>
            )}
            {active && (
              <span
                aria-hidden
                className="font-pixel pointer-events-none absolute bottom-full left-1/2 z-10 mb-[0.3cqw] -translate-x-1/2 bg-[#141416] px-[0.25cqw] pb-[0.05cqw] text-[0.55cqw] leading-none whitespace-nowrap text-(--accent) opacity-0 shadow-[0.1cqw_0.1cqw_0_0_#000] transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
              >
                {t(piece.title)}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
