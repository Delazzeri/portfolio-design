"use client";

import type { HotspotRect } from "@/types";

type ForegroundBlurProps = {
  /** Área (em % da cena) e máscara com alfa do que está em primeiro plano. */
  area: { rect: HotspotRect; mask: string };
  /** Imagem-base da cena. */
  src: string;
  /** Tom do quarto multiplicado por cima (mesmo da `Ambience`), ou null de dia. */
  tint: string | null;
  tintOpacity: number;
};

/**
 * Primeiro plano fora de foco no zoom: a parte da cena na frente da tela (a
 * cabeça) é redesenhada desfocada e semitransparente por cima do projeto,
 * como uma câmera focando na tela. A máscara define a transparência.
 */
export function ForegroundBlur({ area, src, tint, tintOpacity }: ForegroundBlurProps) {
  const { rect, mask } = area;
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute overflow-hidden"
      style={{
        left: `${rect.left}%`,
        top: `${rect.top}%`,
        width: `${rect.width}%`,
        height: `${rect.height}%`,
        maskImage: `url("${mask}")`,
        WebkitMaskImage: `url("${mask}")`,
        maskSize: "100% 100%",
        WebkitMaskSize: "100% 100%",
        maskRepeat: "no-repeat",
        WebkitMaskRepeat: "no-repeat",
      }}
    >
      {/* A cena inteira, posicionada para que só a área apareça. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={src}
        alt=""
        draggable={false}
        className="absolute max-w-none select-none"
        style={{
          left: `${(-rect.left / rect.width) * 100}%`,
          top: `${(-rect.top / rect.height) * 100}%`,
          width: `${(100 / rect.width) * 100}%`,
          height: `${(100 / rect.height) * 100}%`,
          filter: "blur(0.2cqw)",
        }}
      />
      {tint && (
        <div className="absolute inset-0 mix-blend-multiply" style={{ background: tint, opacity: tintOpacity }} />
      )}
    </div>
  );
}
