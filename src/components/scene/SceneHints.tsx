"use client";

import { useEffect, useMemo, useState } from "react";
import type { Hotspot } from "@/types";
import { isInteractive } from "./Hotspot";

const INTRO_KEY = "roomscene:intro-seen";
const VISITED_KEY = "roomscene:visited";
/** Intervalo entre brilhos (um objeto por vez, em rodízio). */
const SPARKLE_MS = 3200;
/** Atraso entre os contornos da apresentação. */
const INTRO_STAGGER_MS = 90;

const desktop = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;
const reduced = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function readVisited(): string[] {
  try {
    const raw: unknown = JSON.parse(window.localStorage.getItem(VISITED_KEY) ?? "[]");
    return Array.isArray(raw) ? raw.filter((v): v is string => typeof v === "string") : [];
  } catch {
    return [];
  }
}

/** Ordem embaralhada fixa (o brilho não segue a ordem da cena). */
function shuffled<T>(items: T[]): T[] {
  return items
    .map((item, i) => ({ item, k: Math.sin(i * 12.9898 + 78.233) }))
    .sort((a, b) => a.k - b.k)
    .map((x) => x.item);
}

/**
 * Deixa claro o que é clicável na cena:
 * - computador (mouse): na primeira visita, os contornos de todos os objetos
 *   piscam em sequência com o aviso "Clique nos objetos para explorar"; depois,
 *   um brilho pixelado aparece num objeto por vez, em rodízio (para sobre um objeto);
 * - celular (toque): um marcador balança acima de cada objeto até a pessoa
 *   abri-lo (lembrado no navegador).
 * Sem animação com reduced-motion (o marcador do celular fica parado).
 */
export function SceneHints({ hotspots, active }: { hotspots: Hotspot[]; active: boolean }) {
  const targets = useMemo(() => hotspots.filter(isInteractive), [hotspots]);
  const order = useMemo(() => shuffled(targets), [targets]);
  const [mode, setMode] = useState<"desktop" | "touch" | null>(null);
  const [visited, setVisited] = useState<string[] | null>(null);
  const [intro, setIntro] = useState<"outlines" | "toast" | null>(null);
  const [sparkle, setSparkle] = useState<{ id: string; n: number } | null>(null);

  // Lê o aparelho e o que já foi visto (depois de montar: o servidor não sabe).
  useEffect(() => {
    const t = window.setTimeout(() => {
      setMode(desktop() ? "desktop" : "touch");
      setVisited(readVisited());
    }, 0);
    return () => window.clearTimeout(t);
  }, []);

  // Objeto aberto (clique em qualquer hotspot) → some o marcador dele.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const id = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-hotspot]")?.dataset.hotspot;
      if (!id) return;
      setVisited((prev) => {
        const next = Array.from(new Set([...(prev ?? []), id]));
        try {
          window.localStorage.setItem(VISITED_KEY, JSON.stringify(next));
        } catch {
          /* sem armazenamento: vale só nesta visita */
        }
        return next;
      });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, []);

  // Apresentação na primeira visita (computador).
  useEffect(() => {
    if (mode !== "desktop" || !active) return;
    let seen = false;
    try {
      // `?intro=1` mostra de novo (para testar).
      seen = window.localStorage.getItem(INTRO_KEY) === "1" && !new URLSearchParams(window.location.search).has("intro");
    } catch {
      seen = false;
    }
    if (seen) return;
    const outlinesMs = targets.length * INTRO_STAGGER_MS + 1500;
    const timers = [
      window.setTimeout(() => setIntro("outlines"), 900),
      window.setTimeout(() => setIntro("toast"), 900 + outlinesMs),
      window.setTimeout(() => {
        setIntro(null);
        try {
          window.localStorage.setItem(INTRO_KEY, "1");
        } catch {
          /* sem armazenamento */
        }
      }, 900 + outlinesMs + 2600),
    ];
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [mode, active, targets.length]);

  // Brilho em rodízio (computador, fora da apresentação).
  useEffect(() => {
    if (mode !== "desktop" || !active || intro === "outlines" || reduced() || order.length === 0) return;
    let n = 0;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      const h = order[n % order.length];
      n++;
      setSparkle({ id: h.id, n });
    }, SPARKLE_MS);
    return () => window.clearInterval(timer);
  }, [mode, active, intro, order]);

  if (!mode) return null;

  const box = (h: Hotspot) => ({
    left: `${h.rect.left}%`,
    top: `${h.rect.top}%`,
    width: `${h.rect.width}%`,
    height: `${h.rect.height}%`,
  });

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      {/* Apresentação: contornos piscando em sequência */}
      {mode === "desktop" &&
        intro &&
        targets.map((h, i) => (
          <span
            key={h.id}
            className="hint-flash hotspot-frame absolute"
            style={{ ...box(h), animationDelay: `${i * INTRO_STAGGER_MS}ms` }}
          />
        ))}

      {/* Brilho pixelado num objeto (canto de cima, à direita) */}
      {mode === "desktop" &&
        sparkle &&
        (() => {
          const h = targets.find((t) => t.id === sparkle.id);
          if (!h) return null;
          return (
            <span
              key={sparkle.n}
              className="hint-sparkle absolute"
              style={{ left: `${h.rect.left + h.rect.width * 0.82}%`, top: `${h.rect.top + h.rect.height * 0.18}%` }}
            >
              <Sparkle />
            </span>
          );
        })()}

      {/* Celular: marcador acima de cada objeto ainda não aberto */}
      {mode === "touch" &&
        visited &&
        targets
          .filter((h) => !visited.includes(h.id))
          .map((h, i) => (
            <span
              key={h.id}
              className="hint-marker absolute"
              style={{
                left: `${h.rect.left + h.rect.width / 2}%`,
                top: `${h.rect.top}%`,
                animationDelay: `${(i % 5) * 180}ms`,
              }}
            >
              <Marker />
            </span>
          ))}

      {/* Aviso da apresentação */}
      {mode === "desktop" && intro && <p className="hint-toast font-pixel">Clique nos objetos para explorar</p>}
    </div>
  );
}

/** Estrela de 4 pontas em pixel art (grade 7×7). */
function Sparkle() {
  const px = [
    [3, 0], [3, 1], [3, 2], [0, 3], [1, 3], [2, 3], [4, 3], [5, 3], [6, 3], [3, 4], [3, 5], [3, 6],
  ];
  return (
    <svg viewBox="0 0 7 7" shapeRendering="crispEdges" className="block size-full">
      {px.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill="#fff6c8" />
      ))}
      <rect x={3} y={3} width={1} height={1} fill="#fff" />
      <rect x={2} y={2} width={1} height={1} fill="var(--accent)" />
      <rect x={4} y={2} width={1} height={1} fill="var(--accent)" />
      <rect x={2} y={4} width={1} height={1} fill="var(--accent)" />
      <rect x={4} y={4} width={1} height={1} fill="var(--accent)" />
    </svg>
  );
}

/** Losango em pixel art apontando para baixo (grade 5×6). */
function Marker() {
  const rows = ["..#..", ".###.", "#####", ".###.", "..#..", "..#.."];
  return (
    <svg viewBox="-1 -1 7 8" shapeRendering="crispEdges" className="block size-full">
      {rows.flatMap((row, y) =>
        [...row].map((c, x) =>
          c === "#" ? (
            <g key={`${x}-${y}`}>
              <rect x={x - 0.5} y={y - 0.5} width={2} height={2} fill="#000" opacity={0.6} />
            </g>
          ) : null,
        ),
      )}
      {rows.flatMap((row, y) =>
        [...row].map((c, x) =>
          c === "#" ? <rect key={`f-${x}-${y}`} x={x} y={y} width={1} height={1} fill={y < 2 ? "#fff6c8" : "var(--accent)"} /> : null,
        ),
      )}
    </svg>
  );
}
