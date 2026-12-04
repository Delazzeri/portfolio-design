"use client";

import { tv, tvWatchUrl } from "@/data/tv";
import { t } from "@/lib/text";

/**
 * Zoom na televisão: painel embaixo da cena (fora do zoom da câmera, para ficar
 * legível) com o título, a descrição e o botão para ver o vídeo no YouTube.
 */
export function TvView() {
  const description = tv.description ? t(tv.description) : null;
  return (
    <div
      role="group"
      aria-label={`Televisão: ${t(tv.title)}`}
      className="tv-panel font-pixel absolute bottom-[3%] left-1/2 z-40 flex -translate-x-1/2 flex-wrap items-center gap-x-4 gap-y-2 px-3 pt-2 pb-2.5"
    >
      <div className="min-w-0 flex-1">
        <p className="text-[clamp(14px,1.7vw,22px)] leading-none text-(--accent)">{t(tv.title)}</p>
        {description && <p className="mt-1.5 text-[clamp(12px,1.25vw,17px)] leading-snug text-white/85">{description}</p>}
        {!tvWatchUrl && <p className="mt-1.5 text-[clamp(12px,1.25vw,17px)] leading-snug text-white/70">Vídeo em breve.</p>}
      </div>
      {tvWatchUrl && (
        <a
          href={tvWatchUrl}
          target="_blank"
          rel="noopener noreferrer"
          data-zoom-item=""
          className="scene-btn shrink-0 whitespace-nowrap no-underline"
        >
          Ver no YouTube ↗
        </a>
      )}
    </div>
  );
}
