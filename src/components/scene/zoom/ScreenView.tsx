"use client";

import { useEffect } from "react";
import type { HotspotArt, Piece } from "@/types";
import { t } from "@/lib/text";

type ScreenViewProps = {
  art: HotspotArt;
  /** Nome do grupo de projetos desta tela. */
  title: string;
  projects: Piece[];
  index: number;
  onIndex: (index: number) => void;
  /** Abre o projeto no visualizador (galeria completa, zoom). */
  onExpand: (slug: string) => void;
  /** ← → trocam de projeto (desligado com o visualizador aberto). */
  keyboard: boolean;
  /** Lado dos controles: no monitor direito a cabeça cobre a esquerda. */
  controls: "left" | "right";
};

/**
 * Tela do computador com zoom: um projeto por vez, em tela cheia. Setas
 * trocam de projeto; clicar na imagem ou em "Ampliar" abre o visualizador.
 */
export function ScreenView({ art, title, projects, index, onIndex, onExpand, keyboard, controls }: ScreenViewProps) {
  const count = projects.length;
  const current = projects[index];
  const cover = current?.images[0];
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

  // Pré-carrega a capa do próximo projeto.
  useEffect(() => {
    if (count <= 1) return;
    const next = projects[(index + 1) % count]?.images[0];
    if (!next) return;
    const img = new window.Image();
    img.src = next.thumb ?? next.src;
  }, [index, count, projects]);

  // Com zoom a tela aparece inteira (a cabeça some), se houver `zoomMask`.
  const mask = `url("${art.zoomMask ?? art.mask}")`;
  // No monitor direito, os controles ficam à direita da cabeça.
  const bar = controls === "right" ? "left-[44%] right-[3%] items-end" : "left-[3%] right-[3%] items-start";

  return (
    <div
      className="screen-view absolute overflow-hidden"
      style={{
        left: `${art.rect.left}%`,
        top: `${art.rect.top}%`,
        width: `${art.rect.width}%`,
        height: `${art.rect.height}%`,
        maskImage: mask,
        WebkitMaskImage: mask,
        maskSize: "100% 100%",
        WebkitMaskSize: "100% 100%",
      }}
    >
      {current && cover && (
        <button
          type="button"
          data-piece={current.slug}
          data-zoom-item=""
          aria-label={`Abrir ${t(current.title)}`}
          onClick={() => onExpand(current.slug)}
          className="absolute inset-0 cursor-zoom-in outline-none"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={cover.src}
            src={cover.thumb ?? cover.src}
            alt={t(cover.alt)}
            width={cover.width}
            height={cover.height}
            decoding="async"
            className="screen-image size-full object-contain"
          />
        </button>
      )}

      {/* Nome do grupo */}
      <div
        className={`font-pixel pointer-events-none absolute top-[5%] ${controls === "right" ? "right-[3%]" : "left-[3%]"} bg-black/60 px-[0.35cqw] pb-[0.08cqw] text-[0.6cqw] leading-none text-white/80`}
      >
        {title}
      </div>

      {/* Controles: título em cima, botões embaixo */}
      <div className={`absolute bottom-[5%] flex flex-col gap-[0.3cqw] ${bar}`}>
        <div
          className="font-pixel max-w-full truncate bg-black/70 px-[0.4cqw] py-[0.12cqw] text-[0.7cqw] leading-none text-[#e8e8ea]"
          aria-live="polite"
        >
          <span className="text-white/55 tabular-nums">
            {index + 1}/{count}
          </span>{" "}
          {current ? t(current.title) : ""}
        </div>
        <div className="flex items-center gap-[0.3cqw]">
          {count > 1 && (
            <button type="button" aria-label="Projeto anterior" onClick={() => go(-1)} className="screen-btn">
              ‹
            </button>
          )}
          {count > 1 && (
            <button type="button" aria-label="Próximo projeto" onClick={() => go(1)} className="screen-btn">
              ›
            </button>
          )}
          {current && (
            <button
              type="button"
              onClick={() => onExpand(current.slug)}
              className="screen-btn font-pixel text-[0.65cqw] whitespace-nowrap"
            >
              Ampliar ⤢
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
