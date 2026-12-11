"use client";

import { motion, useReducedMotion } from "motion/react";
import { useId, useRef } from "react";
import type { Hotspot, Piece } from "@/types";
import { categoryLabels, t } from "@/lib/text";
import { useDialog } from "@/lib/use-dialog";
import { CloseIcon } from "./CloseIcon";

type PieceListProps = {
  hotspots: Hotspot[];
  pieces: Piece[];
  onSelect: (slug: string) => void;
  onClose: () => void;
};

type Group = { label: string; pieces: Piece[] };

/**
 * Agrupa as peças pelo objeto da cena onde estão (estante, mural, monitor…).
 * Objeto com uma peça só (tatuagem, agenda…) vira um grupo com o nome dele; uma
 * peça que não está em objeto nenhum entra no grupo de mesma categoria (a
 * Tatuagem Oriental vai para "Tatuagem") ou, sem nenhum, em "Outros".
 */
function groupPieces(hotspots: Hotspot[], pieces: Piece[]): Group[] {
  const bySlug = new Map(pieces.map((p) => [p.slug, p]));
  const used = new Set<string>();
  const groups: Group[] = [];
  const add = (label: string, list: Piece[]) => {
    const fresh = list.filter((p) => !used.has(p.slug));
    if (!fresh.length) return;
    fresh.forEach((p) => used.add(p.slug));
    const same = groups.find((g) => g.label === label);
    if (same) same.pieces.push(...fresh);
    else groups.push({ label, pieces: fresh });
  };
  for (const h of hotspots) {
    if (h.collection) {
      const list = h.collection.pieceSlugs.flatMap((s) => (bySlug.has(s) ? [bySlug.get(s) as Piece] : []));
      add(h.collection.title ? `${t(h.label)} · ${t(h.collection.title)}` : t(h.label), list);
    } else if (h.pieceSlug && bySlug.has(h.pieceSlug)) {
      add(t(h.label), [bySlug.get(h.pieceSlug) as Piece]);
    }
  }
  const others: Piece[] = [];
  for (const p of pieces) {
    if (used.has(p.slug)) continue;
    const home = groups.find((g) => g.pieces.length > 0 && g.pieces.every((q) => q.category === p.category));
    if (home) {
      home.pieces.push(p);
      used.add(p.slug);
    } else others.push(p);
  }
  if (others.length) groups.push({ label: "Outros", pieces: others });
  return groups;
}

/** Lista acessível de todas as peças — alternativa a clicar na cena. */
export function PieceList({ hotspots, pieces, onSelect, onClose }: PieceListProps) {
  const groups = groupPieces(hotspots, pieces);
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const reduceMotion = useReducedMotion();
  const { onKeyDown } = useDialog({ dialogRef, initialFocusRef: closeRef, onClose });

  return (
    <motion.div
      className="fixed inset-0 z-50 flex justify-end"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.2 }}
    >
      <div aria-hidden className="absolute inset-0 bg-black/70" onClick={onClose} />

      <motion.div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={onKeyDown}
        className="relative flex h-full w-full max-w-md flex-col bg-[#111113] text-[#e8e8ea] sm:border-l-2 sm:border-[#2a2a2f]"
        initial={reduceMotion ? false : { x: 40 }}
        animate={{ x: 0 }}
        exit={reduceMotion ? undefined : { x: 40 }}
        transition={{ duration: reduceMotion ? 0 : 0.22, ease: [0.2, 0.8, 0.2, 1] }}
      >
        <header className="flex items-center justify-between gap-4 border-b-2 border-[#2a2a2f] py-3 pr-2 pl-5">
          <h2 id={titleId} className="font-pixel text-3xl leading-none text-(--accent)">
            Peças
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Fechar lista"
            className="viewer-btn size-11"
          >
            <CloseIcon />
          </button>
        </header>

        <div className="flex-1 overflow-y-auto p-3">
          {groups.map((group) => (
            <section key={group.label} className="mb-4">
              <h3 className="font-pixel px-2 pb-1 text-lg leading-none tracking-wide text-white/45 uppercase">
                {group.label}
              </h3>
        <ul className="space-y-1">
          {group.pieces.map((piece) => {
            const cover = piece.images[0];
            return (
              <li key={piece.slug}>
                <button
                  type="button"
                  onClick={() => onSelect(piece.slug)}
                  className="group flex w-full cursor-pointer items-center gap-4 border-2 border-transparent p-2 text-left hover:border-[#2a2a2f] hover:bg-white/5 focus-visible:border-(--accent) focus-visible:outline-none"
                >
                  <span className="grid size-16 shrink-0 place-items-center overflow-hidden bg-[#0a0a0b]">
                    {cover && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={cover.thumb ?? cover.src}
                        alt=""
                        width={64}
                        height={64}
                        loading="lazy"
                        decoding="async"
                        className="size-full object-cover"
                      />
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-white group-hover:text-(--accent)">
                      {t(piece.title)}
                    </span>
                    <span className="mt-0.5 block text-sm text-white/55">
                      {t(categoryLabels[piece.category])}
                      {piece.client ? ` · ${piece.client}` : ""}
                      {piece.year ? ` · ${piece.year}` : ""}
                      {/* Sites: as imagens são blocos da mesma página, não conta */}
                      {piece.images.length > 1 && !piece.site ? ` · ${piece.images.length} imagens` : ""}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
            </section>
          ))}
        </div>
      </motion.div>
    </motion.div>
  );
}
