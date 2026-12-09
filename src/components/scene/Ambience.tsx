"use client";

import { useEffect, useRef, type CSSProperties } from "react";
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

/** Máscaras já carregadas (as telas recortam o tom do quarto). */
const images = new Map<string, Promise<HTMLImageElement>>();
function loadImage(src: string): Promise<HTMLImageElement> {
  let p = images.get(src);
  if (!p) {
    p = new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
    images.set(src, p);
  }
  return p;
}

/** Brilho radial em elipse, como `radial-gradient(ellipse rx ry at x y, c0, c1)` (tudo em %). */
function ellipseGlow(ctx: CanvasRenderingContext2D, w: number, h: number, x: number, y: number, rx: number, ry: number, c0: string, c1: string) {
  ctx.save();
  ctx.translate((x / 100) * w, (y / 100) * h);
  ctx.scale((rx / 100) * w, (ry / 100) * h);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, c0);
  g.addColorStop(1, c1);
  ctx.fillStyle = g;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.restore();
}

/**
 * Camada de luz que cobre a cena inteira, desenhada num canvas só quando muda.
 * Com divs (gradientes, máscaras e blend modes do CSS), a placa de vídeo
 * redesenhava cada camada a cada quadro do zoom da câmera, e o zoom travava;
 * o canvas é uma imagem pronta, que ela só estica.
 */
function LightCanvas({
  width,
  height,
  paintKey,
  paint,
  className,
  style,
}: {
  width: number;
  height: number;
  /** Muda quando o desenho muda (redesenha). */
  paintKey: string;
  paint: (ctx: CanvasRenderingContext2D, w: number, h: number) => Promise<void> | void;
  className: string;
  style?: CSSProperties;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const paintRef = useRef(paint);
  useEffect(() => {
    paintRef.current = paint;
  });
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    let current = true;
    // Desenha fora da tela e só copia quando pronto (as máscaras carregam antes).
    const off = document.createElement("canvas");
    off.width = width;
    off.height = height;
    const octx = off.getContext("2d");
    if (!octx) return;
    void Promise.resolve(paintRef.current(octx, width, height))
      .then(() => {
        if (!current) return;
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(off, 0, 0);
      })
      .catch(() => {
        /* máscara não carregou: fica sem esta luz */
      });
    return () => {
      current = false;
    };
  }, [paintKey, width, height]);
  return <canvas ref={ref} width={width} height={height} className={`absolute inset-0 size-full ${className}`} style={style} />;
}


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


  const roomTint = roomTintColor(phase, lampOn);
  // Canvas do tom do quarto na metade da resolução da arte (bordas das telas
  // nítidas); brilhos, que são suaves, num canvas pequeno.
  const tintW = Math.round(sceneWidth / 2);
  const tintH = Math.round(sceneHeight / 2);
  const glowW = Math.round(sceneWidth / 6);
  const glowH = Math.round(sceneHeight / 6);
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

      {/* Tom do quarto: escurece/esquenta, exceto as telas (emitem luz) */}
      {phase !== "day" && (
        <LightCanvas
          width={tintW}
          height={tintH}
          className="mix-blend-multiply"
          style={fade()}
          paintKey={[roomTint, ...screens.map((s) => s.mask)].join("|")}
          paint={async (ctx, cw, ch) => {
            const masks = await Promise.all(screens.map((s) => loadImage(s.mask)));
            ctx.fillStyle = roomTint;
            ctx.fillRect(0, 0, cw, ch);
            ctx.globalCompositeOperation = "destination-out";
            screens.forEach((s, i) =>
              ctx.drawImage(masks[i], (s.rect.left / 100) * cw, (s.rect.top / 100) * ch, (s.rect.width / 100) * cw, (s.rect.height / 100) * ch),
            );
          }}
        />
      )}

      {/* Luminária */}
      {lampOn ? (
        <LightCanvas
          width={glowW}
          height={glowH}
          className="lamp-glow mix-blend-screen"
          style={fade()}
          paintKey={phase}
          paint={(ctx, cw, ch) =>
            ellipseGlow(ctx, cw, ch, lampBulb.x, lampBulb.y, 22, 34, `rgba(255, 196, 120, ${dark ? 0.42 : warm ? 0.25 : 0.1})`, "rgba(255, 180, 100, 0)")
          }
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
      {(dark || warm) && (
        <LightCanvas
          width={glowW}
          height={glowH}
          className="mix-blend-screen"
          style={fade()}
          paintKey={`${phase}|${lampOn}`}
          paint={(ctx, cw, ch) => {
            // Cada brilho clareia por cima dos outros (screen), como as camadas separadas.
            ctx.globalCompositeOperation = "screen";
            const a = dark ? (lampOn ? 0.14 : 0.22) : 0.06;
            for (const g of screenGlows) ellipseGlow(ctx, cw, ch, g.x, g.y, g.w / 2, g.h / 2, `rgba(120, 160, 255, ${a})`, "rgba(120, 160, 255, 0)");
          }}
        />
      )}
    </div>
  );
}
