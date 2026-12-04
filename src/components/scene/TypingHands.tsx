"use client";

import type { CSSProperties } from "react";
import { ART_PIXEL, fingers } from "@/data/scene-extras";

/**
 * Dedos digitando: cada grupo de dedos é um sprite recortado da arte, por cima
 * de um fundo com o teclado reconstruído. Os dedos levantam 1 pixel de arte e
 * batem de volta, em ritmos diferentes. Desligado com reduced-motion (CSS).
 */
export function TypingHands() {
  return (
    <>
      {fingers.map((f, i) => (
        <div
          key={f.id}
          aria-hidden
          className="pointer-events-none absolute"
          style={
            {
              left: `${f.rect.left}%`,
              top: `${f.rect.top}%`,
              width: `${f.rect.width}%`,
              height: `${f.rect.height}%`,
              // 1 pixel de arte em % do próprio recorte (usado nos keyframes).
              "--art-x": `${(ART_PIXEL / f.widthPx) * 100}%`,
              "--art-y": `${(ART_PIXEL / f.heightPx) * 100}%`,
            } as CSSProperties
          }
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={f.clean} alt="" width={f.widthPx} height={f.heightPx} className="pixelated absolute inset-0 size-full" />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={f.sprite}
            alt=""
            width={f.widthPx}
            height={f.heightPx}
            className={`typing-finger typing-finger-${i} pixelated absolute inset-0 size-full`}
          />
        </div>
      ))}
    </>
  );
}
