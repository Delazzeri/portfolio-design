"use client";

import { motion, useReducedMotion } from "motion/react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { Piece } from "@/types";
import { categoryLabels, t } from "@/lib/text";
import { useDialog } from "@/lib/use-dialog";
import { CloseIcon } from "@/components/ui/CloseIcon";
import { Gallery } from "./Gallery";
import { ZoomPan } from "./ZoomPan";

type PieceViewerProps = {
  piece: Piece;
  onClose: () => void;
  /** Imagem da galeria que abre primeiro. */
  initialIndex?: number;
  /** Atraso (s) para o zoom da câmera aparecer antes do modal. */
  delay?: number;
  /** Deixar um recado sobre a peça (abre o caderno de recados com ela marcada). */
  onComment?: () => void;
  /**
   * Conjunto de peças (ex.: as duas tatuagens): com uma imagem só, as setas,
   * ← → e o swipe trocam de peça em vez de imagem.
   */
  set?: { index: number; count: number; onStep: (step: 1 | -1) => void; preload?: string[] };
};

export function PieceViewer({ piece, onClose, initialIndex = 0, delay = 0, onComment, set }: PieceViewerProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const reduceMotion = useReducedMotion();
  const { onKeyDown } = useDialog({ dialogRef, initialFocusRef: closeRef, onClose });

  /** Livro com PDF: mostra o PDF no lugar da galeria. */
  const pdf = piece.pdf;
  const count = pdf ? 0 : piece.images.length;
  // A imagem volta para a 1ª quando a peça troca (conjunto de peças).
  const [pos, setPos] = useState(() => ({
    slug: piece.slug,
    index: Math.min(Math.max(0, initialIndex), Math.max(0, piece.images.length - 1)),
  }));
  const index = pos.slug === piece.slug ? pos.index : 0;
  const image = piece.images[index];

  const goImage = useCallback(
    (step: 1 | -1) => setPos((p) => ({ slug: piece.slug, index: ((p.slug === piece.slug ? p.index : 0) + step + count) % count })),
    [count, piece.slug],
  );
  /** Setas trocam de peça quando a peça é de um conjunto e tem uma imagem só. */
  const pieceNav = count <= 1 && set && set.count > 1 ? set : null;
  const navCount = pieceNav ? pieceNav.count : count;
  const go = useCallback(
    (step: 1 | -1) => (pieceNav ? pieceNav.onStep(step) : goImage(step)),
    [pieceNav, goImage],
  );

  // ← → trocam de imagem (ou de peça, num conjunto).
  useEffect(() => {
    if (navCount <= 1) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [navCount, go]);

  // Pré-carrega as imagens das outras peças do conjunto (troca sem esperar).
  const preloadKey = set?.preload?.join("\n") ?? "";
  useEffect(() => {
    for (const src of preloadKey ? preloadKey.split("\n") : []) {
      const img = new window.Image();
      img.decoding = "async";
      img.src = src;
    }
  }, [preloadKey]);

  // Pré-carrega a próxima imagem da galeria.
  useEffect(() => {
    if (count <= 1) return;
    const next = piece.images[(index + 1) % count];
    const img = new window.Image();
    img.decoding = "async";
    img.src = next.src;
  }, [index, count, piece.images]);

  const meta: { label: string; value: string }[] = [
    ...(piece.client ? [{ label: "Cliente", value: piece.client }] : []),
    { label: "Categoria", value: t(categoryLabels[piece.category]) },
    ...(piece.year ? [{ label: "Ano", value: String(piece.year) }] : []),
    ...(piece.tools?.length ? [{ label: "Ferramentas", value: piece.tools.join(", ") }] : []),
    ...(piece.pdfPages
      ? [{ label: "Prévia", value: `${piece.pdfPages.preview} de ${piece.pdfPages.total} páginas` }]
      : []),
  ];

  return (
    <motion.div
      className="fixed inset-0 z-50 flex items-center justify-center p-0 sm:p-6"
      initial={{ opacity: 0 }}
      // O atraso vale só para abrir (o zoom aparece antes); fechar é imediato.
      animate={{ opacity: 1, transition: { duration: reduceMotion ? 0 : 0.2, delay } }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.2 }}
    >
      {/* Fundo: clique fecha */}
      <div aria-hidden className="absolute inset-0 bg-black/85" onClick={onClose} />

      <motion.div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={onKeyDown}
        className="relative flex h-full w-full max-w-6xl min-w-0 flex-col overflow-hidden bg-[#111113] text-[#e8e8ea] sm:h-[min(88dvh,860px)] sm:border-2 sm:border-[#2a2a2f] sm:shadow-[6px_6px_0_0_#000] md:flex-row"
        initial={reduceMotion ? false : { scale: 0.96, opacity: 0 }}
        animate={{
          scale: 1,
          opacity: 1,
          transition: { duration: reduceMotion ? 0 : 0.22, ease: [0.2, 0.8, 0.2, 1], delay },
        }}
        exit={reduceMotion ? { opacity: 0 } : { scale: 0.97, opacity: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.22, ease: [0.2, 0.8, 0.2, 1] }}
      >
        <button
          ref={closeRef}
          type="button"
          onClick={onClose}
          aria-label="Fechar"
          className="viewer-btn absolute top-2 right-2 z-20 size-11 border-2 border-[#2a2a2f] bg-[#111113]/90 shadow-[2px_2px_0_0_#000]"
        >
          <CloseIcon />
        </button>

        {/* PDF do livro */}
        {pdf && (
          <div className="relative min-h-0 min-w-0 flex-1 bg-[#0a0a0b]">
            <iframe src={`${pdf}#view=FitH`} title={`PDF: ${t(piece.title)}`} className="size-full border-0 bg-[#525659]" />
          </div>
        )}

        {/* Imagem */}
        {!pdf && (
        <div className="relative min-h-0 min-w-0 flex-1 bg-[#0a0a0b] p-3 pb-16 md:p-6 md:pb-16">
          {image && (
            <ZoomPan
              key={image.src}
              image={image}
              onSwipe={navCount > 1 ? go : undefined}
            />
          )}
          <Gallery
            index={pieceNav ? pieceNav.index : index}
            count={navCount}
            onPrev={() => go(-1)}
            onNext={() => go(1)}
            unit={pieceNav ? "piece" : "image"}
          />
        </div>
        )}

        {/* Informações */}
        <aside className="flex max-h-[38dvh] w-full shrink-0 flex-col gap-4 overflow-y-auto border-t-2 border-[#2a2a2f] p-5 md:max-h-none md:w-80 md:gap-5 md:border-t-0 md:border-l-2 md:p-6 md:pt-16">
          <h2 id={titleId} className="font-pixel pr-12 text-3xl leading-none text-(--accent) md:pr-0">
            {t(piece.title)}
          </h2>

          {piece.link &&
            (piece.link.url ? (
              <a href={piece.link.url} target="_blank" rel="noopener noreferrer" className="scene-btn font-pixel self-start no-underline">
                {t(piece.link.label)} ↗
              </a>
            ) : (
              <button type="button" disabled className="scene-btn font-pixel cursor-not-allowed self-start opacity-50">
                {t(piece.link.label)} · em breve
              </button>
            ))}

          {piece.description && (
            <p className="text-sm leading-relaxed whitespace-pre-line text-white/75">{t(piece.description)}</p>
          )}

          <dl className="space-y-3 text-sm">
            {meta.map((m) => (
              <div key={m.label}>
                <dt className="font-pixel text-base leading-none tracking-wide text-white/45 uppercase">
                  {m.label}
                </dt>
                <dd className="mt-1 text-white/90">{m.value}</dd>
              </div>
            ))}
          </dl>

          {pdf && (
            <a href={pdf} target="_blank" rel="noopener noreferrer" className="scene-btn font-pixel self-start no-underline">
              Abrir em nova aba ↗
            </a>
          )}

          {onComment && (
            <button type="button" onClick={onComment} className="font-pixel cursor-pointer self-start text-left text-base leading-tight text-white/70 underline decoration-white/30 underline-offset-4 hover:text-(--accent) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--accent)">
              Deixar um recado sobre esta peça →
            </button>
          )}

          <p className="mt-auto hidden text-xs leading-relaxed text-white/40 md:block">
            {pdf
              ? "ESC fecha"
              : `Roda do mouse ou duplo clique para ampliar · arraste para mover${count > 1 ? " · ← → para navegar" : ""} · ESC fecha`}
          </p>
        </aside>
      </motion.div>
    </motion.div>
  );
}
