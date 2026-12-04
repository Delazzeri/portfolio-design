"use client";

import { useEffect, useRef, useState } from "react";
import type { HotspotRect } from "@/types";
import { tv, tvVideoId } from "@/data/tv";
import { t } from "@/lib/text";

/** O player é montado neste tamanho e reduzido até a tela da TV (o YouTube pede ≥ 200 px). */
const PLAYER_W = 640;
const PLAYER_H = 360;
/** Espera a cena carregar antes de trazer o player (não atrasa a imagem principal). */
const LOAD_DELAY_MS = 1500;
/** Ampliação do player dentro da tela: corta as bordas (título, logo e barra do YouTube). */
const CROP = 1.3;
/** De quanto em quanto tempo o player recebe "play" (o navegador pode pausar vídeos sem som). */
const KEEP_PLAYING_MS = 4000;

type Quad = [number, number][];

/**
 * CSS matrix3d que leva uma caixa w × h aos 4 cantos `quad` (px, na ordem
 * superior esquerdo, superior direito, inferior direito, inferior esquerdo).
 */
function quadMatrix(w: number, h: number, quad: Quad): string {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = quad;
  const sx = x0 - x1 + x2 - x3;
  const sy = y0 - y1 + y2 - y3;
  let g = 0;
  let k = 0;
  if (Math.abs(sx) > 1e-9 || Math.abs(sy) > 1e-9) {
    const dx1 = x1 - x2;
    const dx2 = x3 - x2;
    const dy1 = y1 - y2;
    const dy2 = y3 - y2;
    const den = dx1 * dy2 - dx2 * dy1;
    g = (sx * dy2 - dx2 * sy) / den;
    k = (dx1 * sy - sx * dy1) / den;
  }
  const a = x1 - x0 + g * x1;
  const b = x3 - x0 + k * x3;
  const d = y1 - y0 + g * y1;
  const e = y3 - y0 + k * y3;
  const m = [a / w, d / w, 0, g / w, b / h, e / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1];
  return `matrix3d(${m.join(",")})`;
}

/**
 * Tela da televisão da parede: o vídeo do YouTube passando sem som e em loop,
 * por cima da camada desenhada (public/scene/tv.png), entortado nos cantos da
 * tela (perspectiva da parede). Não recebe cliques (o hotspot da TV fica por cima).
 * Toca sempre, a pedido do Eduardo (também com reduced-motion).
 */
export function TvScreen({ rect, quad }: { rect: HotspotRect; quad?: Quad }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const [size, setSize] = useState<[number, number] | null>(null);
  const [load, setLoad] = useState(false);

  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const ro = new ResizeObserver(() => setSize([box.clientWidth, box.clientHeight]));
    ro.observe(box);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (!tvVideoId) return;
    let timer = 0;
    const start = () => {
      timer = window.setTimeout(() => setLoad(true), LOAD_DELAY_MS);
    };
    if (document.readyState === "complete") start();
    else window.addEventListener("load", start, { once: true });
    return () => {
      window.removeEventListener("load", start);
      window.clearTimeout(timer);
    };
  }, []);

  // Mantém o vídeo rodando: se o navegador pausar (aba em segundo plano,
  // economia de energia), o próximo "play" retoma.
  useEffect(() => {
    if (!load) return;
    const send = (func: string) =>
      frameRef.current?.contentWindow?.postMessage(JSON.stringify({ event: "command", func, args: [] }), "*");
    const id = window.setInterval(() => {
      send("mute");
      send("playVideo");
    }, KEEP_PLAYING_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible") send("playVideo");
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [load]);

  const id = tvVideoId;
  const params = new URLSearchParams({
    autoplay: "1",
    mute: "1",
    loop: "1",
    playlist: id ?? "",
    controls: "0",
    disablekb: "1",
    playsinline: "1",
    rel: "0",
    iv_load_policy: "3",
    modestbranding: "1",
    enablejsapi: "1",
  });

  const [w, h] = size ?? [0, 0];
  const transform = size && quad ? quadMatrix(w, h, quad.map(([x, y]) => [x * w, y * h])) : undefined;

  return (
    <div
      ref={boxRef}
      aria-hidden
      className="tv-screen pointer-events-none absolute"
      style={{ left: `${rect.left}%`, top: `${rect.top}%`, width: `${rect.width}%`, height: `${rect.height}%` }}
    >
      {size && (
        <div
          className="absolute top-0 left-0 origin-top-left overflow-hidden bg-[#090a0e]"
          style={{ width: w, height: h, transform }}
        >
          {!id && (
            <div className="tv-nosignal font-pixel absolute inset-0 flex items-center justify-center text-center leading-none text-white/85">
              <span>Vídeo em breve</span>
            </div>
          )}
          {id && !load && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={`https://i.ytimg.com/vi/${id}/hqdefault.jpg`}
              alt=""
              loading="lazy"
              className="absolute inset-0 size-full object-cover"
            />
          )}
          {id && load && (
            <iframe
              ref={frameRef}
              title={`Vídeo na TV: ${t(tv.title)}`}
              src={`https://www.youtube-nocookie.com/embed/${id}?${params}`}
              allow="autoplay; encrypted-media; picture-in-picture"
              tabIndex={-1}
              className="absolute top-1/2 left-1/2 origin-top-left border-0"
              style={{
                width: PLAYER_W,
                height: PLAYER_H,
                transform: `scale(${(w / PLAYER_W) * CROP}, ${(h / PLAYER_H) * CROP}) translate(-50%, -50%)`,
              }}
            />
          )}
          {/* Grade de pixels e reflexo leves: o vídeo combina com a pixel art */}
          <div className="tv-glass absolute inset-0" />
        </div>
      )}
    </div>
  );
}
