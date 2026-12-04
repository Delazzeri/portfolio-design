"use client";

import { useEffect, useRef } from "react";
import { useReducedMotion } from "motion/react";
import type { HotspotRect } from "@/types";
import { ART_PIXEL } from "@/data/scene-extras";
import { useSecond } from "@/lib/clock";

/** Fonte 3×5 (cada string é uma linha; "1" = pixel aceso). */
const DIGITS: Record<string, string[]> = {
  "0": ["111", "101", "101", "101", "111"],
  "1": ["010", "110", "010", "010", "111"],
  "2": ["111", "001", "111", "100", "111"],
  "3": ["111", "001", "111", "001", "111"],
  "4": ["101", "101", "111", "001", "001"],
  "5": ["111", "100", "111", "001", "111"],
  "6": ["111", "100", "111", "101", "111"],
  "7": ["111", "001", "010", "010", "010"],
  "8": ["111", "101", "111", "101", "111"],
  "9": ["111", "101", "111", "001", "111"],
};

const LIT = "#d5dde8";
const GHOST = "rgba(213,221,232,0.08)";

type ShelfClockProps = {
  rect: HotspotRect;
  sceneWidth: number;
  sceneHeight: number;
};

/** Hora real no visor do relógio digital da prateleira. */
export function ShelfClock({ rect, sceneWidth, sceneHeight }: ShelfClockProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const second = useSecond();
  const reduceMotion = useReducedMotion();

  const w = Math.round(((rect.width / 100) * sceneWidth) / ART_PIXEL);
  const h = Math.round(((rect.height / 100) * sceneHeight) / ART_PIXEL);

  useEffect(() => {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx || second === null) return;
    const d = new Date(second * 1000);
    const text = `${String(d.getHours()).padStart(2, "0")}${String(d.getMinutes()).padStart(2, "0")}`;
    const colonOn = reduceMotion || second % 2 === 0;

    ctx.clearRect(0, 0, w, h);
    // HH:MM = 4 dígitos de 3px + espaços de 1px + dois-pontos de 1px
    const total = 4 * 3 + 3 + 2;
    let x = Math.floor((w - total) / 2);
    const y = Math.floor((h - 5) / 2);
    const drawDigit = (ch: string) => {
      DIGITS["8"].forEach((row, ry) =>
        [...row].forEach((_, rx) => {
          const on = DIGITS[ch][ry][rx] === "1";
          ctx.fillStyle = on ? LIT : GHOST;
          ctx.fillRect(x + rx, y + ry, 1, 1);
        }),
      );
      x += 4;
    };
    drawDigit(text[0]);
    drawDigit(text[1]);
    ctx.fillStyle = colonOn ? LIT : GHOST;
    ctx.fillRect(x, y + 1, 1, 1);
    ctx.fillRect(x, y + 3, 1, 1);
    x += 2;
    drawDigit(text[2]);
    drawDigit(text[3]);
  }, [second, w, h, reduceMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      width={w}
      height={h}
      className="pixelated pointer-events-none absolute drop-shadow-[0_0_2px_rgba(200,220,255,0.35)]"
      style={{
        left: `${rect.left}%`,
        top: `${rect.top}%`,
        width: `${rect.width}%`,
        height: `${rect.height}%`,
      }}
    />
  );
}
