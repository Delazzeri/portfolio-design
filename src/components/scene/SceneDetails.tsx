"use client";

import type { CSSProperties } from "react";
import { ART_PIXEL, mugSteam, pcLeds } from "@/data/scene-extras";

type SceneDetailsProps = {
  sceneWidth: number;
  sceneHeight: number;
};

/** Fumaça: colunas de "pixels" subindo da caneca, cada uma com seu ritmo. */
const PUFFS: { dx: number; size: number; delay: number; dur: number }[] = [
  { dx: -14, size: 2, delay: 0, dur: 3.2 },
  { dx: 4, size: 1, delay: 0.9, dur: 2.8 },
  { dx: 18, size: 2, delay: 1.7, dur: 3.6 },
  { dx: -4, size: 1, delay: 2.4, dur: 3.0 },
  { dx: 10, size: 1, delay: 0.4, dur: 3.4 },
];

/** Altura que a fumaça sobe, em px da imagem-base. */
const STEAM_HEIGHT = 180;

/** Fumaça do café e LEDs do gabinete. */
export function SceneDetails({ sceneWidth, sceneHeight }: SceneDetailsProps) {
  const pctX = (px: number) => `${(px / sceneWidth) * 100}%`;
  const pctY = (px: number) => `${(px / sceneHeight) * 100}%`;

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {/* Fumaça */}
      <div
        className="absolute"
        style={{
          left: pctX(mugSteam.x - 40),
          top: pctY(mugSteam.y - STEAM_HEIGHT),
          width: pctX(80),
          height: pctY(STEAM_HEIGHT),
        }}
      >
        {PUFFS.map((p, i) => (
          <span
            key={i}
            className="steam-puff absolute bottom-0 bg-white"
            style={
              {
                left: `${((40 + p.dx) / 80) * 100}%`,
                width: `${((ART_PIXEL * p.size) / 80) * 100}%`,
                height: `${((ART_PIXEL * p.size) / STEAM_HEIGHT) * 100}%`,
                animationDelay: `${p.delay}s`,
                animationDuration: `${p.dur}s`,
                "--rise": `-${(STEAM_HEIGHT / (ART_PIXEL * p.size)) * 100}%`,
                "--sway": `${(ART_PIXEL * 1.5) / (ART_PIXEL * p.size) * 100}%`,
              } as CSSProperties
            }
          />
        ))}
      </div>

      {/* LEDs do gabinete */}
      {pcLeds.map(([x, y, w, h], i) => (
        <span
          key={i}
          className={`pc-led absolute ${i === 4 ? "pc-led-hdd" : ""}`}
          style={{
            left: pctX(x),
            top: pctY(y),
            width: pctX(w),
            height: pctY(h),
            animationDelay: `${(i * 0.61) % 2.3}s`,
          }}
        />
      ))}
    </div>
  );
}
