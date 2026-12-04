"use client";

import { useEffect } from "react";
import type { Piece } from "@/types";
import { t } from "@/lib/text";

type PickerBarProps = {
  items: Piece[];
  index: number;
  onIndex: (index: number) => void;
  /** Abre a peça escolhida no visualizador. */
  onExpand: (slug: string) => void;
  /** Ex.: "Imagem", "Estilo". */
  noun: string;
  /** ← → trocam (desligado com o visualizador aberto). */
  keyboard: boolean;
};

/**
 * Barra fixa embaixo da cena (fora do zoom da câmera, para ficar legível):
 * setas trocam o que aparece no objeto (imagem do quadro, estilo da caneca).
 * A escolha fica no objeto ao sair do zoom.
 */
export function PickerBar({ items, index, onIndex, onExpand, noun, keyboard }: PickerBarProps) {
  const count = items.length;
  const current = items[index];
  const go = (step: number) => onIndex((index + step + count) % count);

  useEffect(() => {
    if (!keyboard || count <= 1) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") onIndex((index + 1) % count);
      else if (e.key === "ArrowLeft") onIndex((index - 1 + count) % count);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [keyboard, count, index, onIndex]);

  if (!current) return null;

  return (
    <div className="picker-bar font-pixel absolute bottom-[3%] left-1/2 z-40 flex -translate-x-1/2 items-center gap-2">
      <button type="button" aria-label={`${noun} anterior`} onClick={() => go(-1)} className="picker-btn" disabled={count <= 1}>
        ‹
      </button>
      <div className="picker-label" aria-live="polite">
        <span className="text-white/55 tabular-nums">
          {noun} {index + 1}/{count}
        </span>{" "}
        {t(current.title)}
      </div>
      <button
        type="button"
        data-zoom-item=""
        aria-label={`Próximo ${noun.toLowerCase()}`}
        onClick={() => go(1)}
        className="picker-btn"
        disabled={count <= 1}
      >
        ›
      </button>
      <button type="button" data-piece={current.slug} onClick={() => onExpand(current.slug)} className="picker-btn whitespace-nowrap">
        Ampliar ⤢
      </button>
    </div>
  );
}
