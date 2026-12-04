"use client";

import type { CSSProperties } from "react";
import type { HotspotArt } from "@/types";
import type { DayPhase } from "@/lib/daylight";
import { ART_PIXEL, lampBulb, lampBulbArea, screenGlows, stars, windowGlass } from "@/data/scene-extras";

type AmbienceProps = {
  phase: DayPhase;
  lampOn: boolean;
  /** Com zoom a "câmera ajusta a exposição": efeitos ficam mais suaves. */
  zoomed: boolean;
  /** Telas (emitem luz: não escurecem à noite). */
  screens: HotspotArt[];
  sceneWidth: number;
  sceneHeight: number;
};

/** Cor multiplicada sobre o quarto em cada fase (branco = sem efeito). */
const ROOM_TINT: Record<DayPhase, string> = {
  dawn: "#d9cbd6",
  day: "#ffffff",
  dusk: "#f0cfb0",
  night: "#5f6890",
};

/** Intensidade dos efeitos de luz com zoom ("a câmera ajusta a exposição"). */
export const ZOOM_EXPOSURE = 0.35;

/** Cor multiplicada sobre o quarto (luminária apagada escurece mais à noite). */
export function roomTintColor(phase: DayPhase, lampOn: boolean): string {
  return phase === "night" && !lampOn ? "#4a5378" : ROOM_TINT[phase];
}

/** Céu da janela em cada fase (multiplicado sobre o céu de dia da arte). */
const SKY: Record<DayPhase, string | null> = {
  dawn: "linear-gradient(to bottom, #b9a3d6 0%, #f3b49a 55%, #ffd9a8 100%)",
  day: null,
  dusk: "linear-gradient(to bottom, #5d5aa3 0%, #c97a8c 45%, #ffa36b 100%)",
  night: "linear-gradient(to bottom, #0e1430 0%, #1b2450 60%, #2a3260 100%)",
};

const pctPos = (left: number, width: number) => `${(left / (100 - width)) * 100}%`;

function maskLayers(url: string): CSSProperties {
  return {
    maskImage: `url("${url}")`,
    WebkitMaskImage: `url("${url}")`,
    maskSize: "100% 100%",
    WebkitMaskSize: "100% 100%",
    maskRepeat: "no-repeat",
    WebkitMaskRepeat: "no-repeat",
  };
}

/**
 * Luz da cena conforme a hora real e a luminária. Tudo por cima da arte com
 * blend modes; nada captura cliques.
 */
export function Ambience({ phase, lampOn, zoomed, screens, sceneWidth, sceneHeight }: AmbienceProps) {
  const dark = phase === "night";
  const warm = phase === "dusk" || phase === "dawn";
  const w = windowGlass.rect;

  // Quarto escurece/esquenta, exceto as telas (emitem luz).
  const roomMask: CSSProperties = {
    maskImage: ["linear-gradient(#000, #000)", ...screens.map((s) => `url("${s.mask}")`)].join(", "),
    WebkitMaskImage: ["linear-gradient(#000, #000)", ...screens.map((s) => `url("${s.mask}")`)].join(", "),
    maskSize: ["100% 100%", ...screens.map((s) => `${s.rect.width}% ${s.rect.height}%`)].join(", "),
    WebkitMaskSize: ["100% 100%", ...screens.map((s) => `${s.rect.width}% ${s.rect.height}%`)].join(", "),
    maskPosition: ["0 0", ...screens.map((s) => `${pctPos(s.rect.left, s.rect.width)} ${pctPos(s.rect.top, s.rect.height)}`)].join(", "),
    WebkitMaskPosition: ["0 0", ...screens.map((s) => `${pctPos(s.rect.left, s.rect.width)} ${pctPos(s.rect.top, s.rect.height)}`)].join(", "),
    maskRepeat: "no-repeat",
    WebkitMaskRepeat: "no-repeat",
    maskComposite: "exclude",
    WebkitMaskComposite: "xor",
  };

  const roomTint = roomTintColor(phase, lampOn);
  // Com zoom os efeitos ficam mais suaves. A opacidade vai em CADA camada:
  // opacidade no contêiner isolaria os blend modes (multiply/screen) e a cor
  // seria pintada chapada por cima da cena.
  const k = zoomed ? ZOOM_EXPOSURE : 1;
  const fade = (base = 1): CSSProperties => ({ opacity: base * k, transition: "opacity 700ms" });
  const starSize = (n: number) => ({
    width: `${((ART_PIXEL * n) / sceneWidth) * 100}%`,
    height: `${((ART_PIXEL * n) / sceneHeight) * 100}%`,
  });

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0"
    >
      {/* Céu e cidade */}
      {SKY[phase] && (
        <div
          className="absolute mix-blend-multiply transition-opacity duration-1000"
          style={{
            left: `${w.left}%`,
            top: `${w.top}%`,
            width: `${w.width}%`,
            height: `${w.height}%`,
            background: SKY[phase] ?? undefined,
            ...maskLayers(windowGlass.mask),
            ...fade(),
          }}
        />
      )}
      {dark && (
        <>
          <div
            className="absolute"
            style={{
              left: `${w.left}%`,
              top: `${w.top}%`,
              width: `${w.width}%`,
              height: `${w.height}%`,
              background: "#ffd47a",
              ...maskLayers(windowGlass.lightsMask),
              ...fade(0.9),
            }}
          />
          <div className="absolute inset-0" style={fade()}>
          {stars.map(([x, y, n], i) => (
            <span
              key={i}
              className="star absolute bg-white"
              style={{
                left: `${(x / sceneWidth) * 100}%`,
                top: `${(y / sceneHeight) * 100}%`,
                ...starSize(n),
                animationDelay: `${(i * 0.37) % 3}s`,
              }}
            />
          ))}
          </div>
        </>
      )}

      {/* Tom do quarto */}
      {phase !== "day" && (
        <div className="absolute inset-0 mix-blend-multiply transition-colors duration-700" style={{ background: roomTint, ...roomMask, ...fade() }} />
      )}

      {/* Luminária */}
      {lampOn ? (
        <div
          className="lamp-glow absolute inset-0 mix-blend-screen"
          style={{
            ...fade(),
            background: `radial-gradient(ellipse 22% 34% at ${lampBulb.x}% ${lampBulb.y}%, rgba(255, 196, 120, ${dark ? 0.42 : warm ? 0.25 : 0.1}) 0%, rgba(255, 180, 100, 0) 100%)`,
          }}
        />
      ) : (
        // Apagada: só a parte acesa dentro da cúpula escurece (máscara exata).
        <div
          className="absolute mix-blend-multiply"
          style={{
            left: `${lampBulbArea.rect.left}%`,
            top: `${lampBulbArea.rect.top}%`,
            width: `${lampBulbArea.rect.width}%`,
            height: `${lampBulbArea.rect.height}%`,
            background: "#6f675d",
            ...maskLayers(lampBulbArea.mask),
          }}
        />
      )}

      {/* Telas iluminam a mesa à noite */}
      {(dark || warm) &&
        screenGlows.map((g, i) => (
          <div
            key={i}
            className="absolute inset-0 mix-blend-screen"
            style={{
              ...fade(),
              background: `radial-gradient(ellipse ${g.w / 2}% ${g.h / 2}% at ${g.x}% ${g.y}%, rgba(120, 160, 255, ${dark ? (lampOn ? 0.14 : 0.22) : 0.06}) 0%, rgba(120, 160, 255, 0) 100%)`,
            }}
          />
        ))}
    </div>
  );
}
