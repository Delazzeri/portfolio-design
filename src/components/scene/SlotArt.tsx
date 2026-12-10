"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { HotspotArt, PieceImage } from "@/types";
import { boardLayout, stickerLayout } from "@/lib/board-layout";
import { ART_PIXEL } from "@/data/scene-extras";
import { dominantColor } from "@/lib/dominant-color";
import { BAR_H, BROWSER_COLORS, FAVICON_COLORS, TAB_H } from "@/lib/browser-layout";
import {
  DESKTOP_COLORS,
  ICON_H,
  PLANE_ASPECT,
  PLANE_SCALE,
  TASKBAR_H,
  TASKBAR_TOP,
  desktopGeometry,
  planeStyle,
} from "@/lib/desktop-layout";

/** Fora do zoom a área de trabalho segue a perspectiva da tela na arte. */
const DESKTOP_GEO = desktopGeometry(PLANE_ASPECT);

type SlotArtProps = {
  art: HotspotArt;
  /** Uma imagem (peça única) ou a capa de cada peça da coleção. */
  images: PieceImage[];
  /** Coleção: na tela, mostra a capa do projeto `index` em tela cheia. */
  collection: boolean;
  index?: number;
  /** Área de trabalho: um item por ícone (null = pasta, imagem = arquivo solto). */
  desktopIcons?: (PieceImage | null)[];
  /** Tela ligada sem peça: só o papel de parede. */
  idle?: boolean;
  /** Navegador com uma aba por imagem (sites): mostra o topo da página `index`. */
  browser?: boolean;
  /** Mural: quais imagens são adesivos (recortados, espalhados nos vãos), na ordem de `images`. */
  stickers?: boolean[];
  /** Com zoom: desenha com pixels menores (mais nítido). */
  detail: boolean;
  sceneWidth: number;
  sceneHeight: number;
};

const DETAIL_PIXEL = 2;
/** Caneca e agenda: estampa na escala da pixel art (meio pixel de arte), com ou sem zoom. */
const OBJECT_PIXEL = 3;
const PAPER = "#dfe3e4";
const SCREEN_BG = "#15181d";

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    img.decoding = "async";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/** Desenha `img` dentro da caixa mantendo a proporção (contain ou cover). */
function drawFitted(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  mode: "contain" | "cover",
) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const scale = mode === "contain" ? Math.min(w / iw, h / ih) : Math.max(w / iw, h / ih);
  const dw = Math.max(1, Math.round(iw * scale));
  const dh = Math.max(1, Math.round(ih * scale));
  const dx = Math.round(x + (w - dw) / 2);
  const dy = Math.round(y + (h - dh) / 2);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.drawImage(img, dx, dy, dw, dh);
  ctx.restore();
  return { dx, dy, dw, dh };
}

function drawFrame(ctx: CanvasRenderingContext2D, w: number, h: number, img: HTMLImageElement, u: number) {
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, w, h);
  const m = Math.max(2 * u, Math.round(Math.min(w, h) * 0.1));
  const r = drawFitted(ctx, img, m, m, w - m * 2, h - m * 2, "contain");
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.fillRect(0, 0, w, u);
  ctx.fillRect(0, 0, u, h);
  ctx.fillStyle = "rgba(0,0,0,0.12)";
  ctx.fillRect(r.dx, r.dy + r.dh, r.dw, u);
}

type Pt = readonly [number, number];

/** Desenha o triângulo (s0,s1,s2) da imagem sobre o triângulo (d0,d1,d2) do canvas. */
function drawTriangle(ctx: CanvasRenderingContext2D, img: CanvasImageSource, s: [Pt, Pt, Pt], d: [Pt, Pt, Pt], clip = true) {
  const [[x0, y0], [x1, y1], [x2, y2]] = s;
  const [[u0, v0], [u1, v1], [u2, v2]] = d;
  const det = (x1 - x0) * (y2 - y0) - (x2 - x0) * (y1 - y0);
  if (Math.abs(det) < 1e-9) return;
  // Matriz afim que leva a imagem (s) para o canvas (d).
  const a = ((u1 - u0) * (y2 - y0) - (u2 - u0) * (y1 - y0)) / det;
  const b = ((v1 - v0) * (y2 - y0) - (v2 - v0) * (y1 - y0)) / det;
  const c = ((u2 - u0) * (x1 - x0) - (u1 - u0) * (x2 - x0)) / det;
  const dd = ((v2 - v0) * (x1 - x0) - (v1 - v0) * (x2 - x0)) / det;
  const e = u0 - a * x0 - c * y0;
  const f = v0 - b * x0 - dd * y0;
  ctx.save();
  ctx.beginPath();
  // Expande 1 px para não deixar fresta entre os dois triângulos.
  const cx = (u0 + u1 + u2) / 3;
  const cy = (v0 + v1 + v2) / 3;
  const grow = ([x, y]: Pt): Pt => [x + Math.sign(x - cx), y + Math.sign(y - cy)];
  const [g0, g1, g2] = [grow(d[0]), grow(d[1]), grow(d[2])];
  ctx.moveTo(g0[0], g0[1]);
  ctx.lineTo(g1[0], g1[1]);
  ctx.lineTo(g2[0], g2[1]);
  ctx.closePath();
  if (clip) ctx.clip();
  ctx.setTransform(a, b, c, dd, e, f);
  ctx.drawImage(img, 0, 0);
  ctx.restore();
}

/**
 * Quadro preenchido: a peça cobre a área inteira (recortada na proporção do
 * quadro, sem passe-partout) e é encaixada nos 4 cantos em perspectiva.
 */
function drawFrameFill(ctx: CanvasRenderingContext2D, w: number, h: number, img: HTMLImageElement, quad: [number, number][]) {
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  const [TL, TR, BR, BL] = quad.map(([x, y]): Pt => [x * w, y * h]);
  // Proporção do quadro (média dos lados opostos) → recorte "cover" da imagem.
  const qw = (Math.hypot(TR[0] - TL[0], TR[1] - TL[1]) + Math.hypot(BR[0] - BL[0], BR[1] - BL[1])) / 2;
  const qh = (Math.hypot(BL[0] - TL[0], BL[1] - TL[1]) + Math.hypot(BR[0] - TR[0], BR[1] - TR[1])) / 2;
  const aspect = qw / qh;
  let sw = iw;
  let sh = iw / aspect;
  if (sh > ih) {
    sh = ih;
    sw = ih * aspect;
  }
  const sx = (iw - sw) / 2;
  const sy = (ih - sh) / 2;
  // 1º triângulo sem recorte (cobre tudo, sem emenda); o 2º corrige a outra metade por cima.
  drawTriangle(ctx, img, [[sx, sy], [sx + sw, sy], [sx, sy + sh]], [TL, TR, BL], false);
  drawTriangle(ctx, img, [[sx + sw, sy], [sx + sw, sy + sh], [sx, sy + sh]], [TR, BR, BL]);
}

function drawScreenChrome(ctx: CanvasRenderingContext2D, w: number, h: number, u: number): number {
  ctx.fillStyle = SCREEN_BG;
  ctx.fillRect(0, 0, w, h);
  const bar = Math.max(2 * u, Math.round(h * 0.06));
  ctx.fillStyle = "#23272e";
  ctx.fillRect(0, 0, w, bar);
  ctx.fillStyle = "#3a3f48";
  for (let i = 0; i < 3; i++) ctx.fillRect(2 * u + i * 3 * u, Math.floor(bar / 2) - u, 2 * u, 2 * u);
  return bar;
}

function drawScreenGlow(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, "rgba(255,255,255,0.06)");
  g.addColorStop(0.5, "rgba(255,255,255,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function drawScreen(ctx: CanvasRenderingContext2D, w: number, h: number, img: HTMLImageElement, u: number) {
  const bar = drawScreenChrome(ctx, w, h, u);
  const m = Math.max(2 * u, Math.round(h * 0.07));
  drawFitted(ctx, img, m, bar + m, w - m * 2, h - bar - m * 2, "contain");
  drawScreenGlow(ctx, w, h);
}

/** Projeto em tela cheia (contain), como na tela com zoom (ScreenView). */
function drawScreenFull(ctx: CanvasRenderingContext2D, w: number, h: number, img: HTMLImageElement) {
  ctx.fillStyle = "#0b0c0f";
  ctx.fillRect(0, 0, w, h);
  drawFitted(ctx, img, 0, 0, w, h, "contain");
  drawScreenGlow(ctx, w, h);
}

/** Proporção da tela do celular (largura/altura), para montar a imagem antes da perspectiva. */
const PHONE_SCREEN_ASPECT = 0.49;

/**
 * Celular deitado: a peça mobile na largura da tela, alinhada pelo topo
 * (início da página), encaixada nos 4 cantos da tela em perspectiva.
 */
function drawPhone(ctx: CanvasRenderingContext2D, w: number, h: number, img: HTMLImageElement, quad?: [number, number][]) {
  const sh = Math.max(16, h * 4);
  const sw = Math.round(sh * PHONE_SCREEN_ASPECT);
  const screen = document.createElement("canvas");
  screen.width = sw;
  screen.height = sh;
  const sctx = screen.getContext("2d");
  if (!sctx) return;
  sctx.fillStyle = "#f4f1ea";
  sctx.fillRect(0, 0, sw, sh);
  const iw = img.naturalWidth || img.width || 1;
  const ih = img.naturalHeight || img.height || 1;
  sctx.drawImage(img, 0, 0, sw, Math.round((ih * sw) / iw));
  ctx.fillStyle = "#f4f1ea";
  ctx.fillRect(0, 0, w, h);
  if (quad) {
    const [TL, TR, BR, BL] = quad.map(([x, y]): Pt => [x * w, y * h]);
    drawTriangle(ctx, screen, [[0, 0], [sw, 0], [0, sh]], [TL, TR, BL], false);
    drawTriangle(ctx, screen, [[sw, 0], [sw, sh], [0, sh]], [TR, BR, BL]);
  } else ctx.drawImage(screen, 0, 0, w, h);
  drawScreenGlow(ctx, w, h);
}

/** Tela ligada sem nada (monitor direito, por enquanto): só o papel de parede da área de trabalho. */
function drawIdle(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, DESKTOP_COLORS.wallpaperTop);
  g.addColorStop(0.58, DESKTOP_COLORS.wallpaperMid);
  g.addColorStop(1, DESKTOP_COLORS.wallpaperBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  drawScreenGlow(ctx, w, h);
}

/**
 * Navegador (sites do monitor direito; mesma geometria da SitesView): abas,
 * barra de endereço e o topo da página do site `index`, na largura da tela.
 */
function drawBrowser(ctx: CanvasRenderingContext2D, w: number, h: number, pages: HTMLImageElement[], index: number, u: number) {
  const tabH = Math.max(2 * u, Math.round(h * TAB_H));
  const barH = Math.max(2 * u, Math.round(h * BAR_H));
  ctx.fillStyle = BROWSER_COLORS.tabStrip;
  ctx.fillRect(0, 0, w, tabH);
  const tabW = Math.max(4 * u, Math.min(Math.round(w * 0.2), Math.floor((w - 2 * u) / Math.max(1, pages.length))));
  pages.forEach((_, i) => {
    const x = u + i * tabW;
    ctx.fillStyle = i === index ? BROWSER_COLORS.tabActive : BROWSER_COLORS.tab;
    ctx.fillRect(x, Math.round(tabH * 0.25), tabW - u, tabH - Math.round(tabH * 0.25));
    ctx.fillStyle = FAVICON_COLORS[i % FAVICON_COLORS.length];
    ctx.fillRect(x + u, Math.round(tabH * 0.45), u, u);
  });
  ctx.fillStyle = BROWSER_COLORS.toolbar;
  ctx.fillRect(0, tabH, w, barH);
  ctx.fillStyle = BROWSER_COLORS.address;
  ctx.fillRect(Math.round(w * 0.12), tabH + Math.round(barH * 0.2), Math.round(w * 0.8), barH - 2 * Math.round(barH * 0.2));
  const top = tabH + barH;
  ctx.fillStyle = BROWSER_COLORS.page;
  ctx.fillRect(0, top, w, h - top);
  const img = pages[index];
  if (img) {
    const iw = img.naturalWidth || img.width || 1;
    const ih = img.naturalHeight || img.height || 1;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, top, w, h - top);
    ctx.clip();
    ctx.drawImage(img, 0, top, w, Math.round((ih * w) / iw));
    ctx.restore();
  }
  drawScreenGlow(ctx, w, h);
}

/** Miniatura da área de trabalho (mesma geometria da DesktopView). */
function drawDesktop(ctx: CanvasRenderingContext2D, w: number, h: number, icons: (HTMLImageElement | null)[], u: number) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, DESKTOP_COLORS.wallpaperTop);
  g.addColorStop(0.58, DESKTOP_COLORS.wallpaperMid);
  g.addColorStop(1, DESKTOP_COLORS.wallpaperBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);

  const gw = Math.max(2 * u, Math.round(DESKTOP_GEO.iconW * w));
  const gh = Math.max(2 * u, Math.round(ICON_H * h));
  icons.forEach((img, i) => {
    const slot = DESKTOP_GEO.slot(i);
    const gx = Math.round(slot.x * w + (DESKTOP_GEO.cellW * w - gw) / 2);
    const gy = Math.round(slot.y * h + u);
    if (img) {
      ctx.fillStyle = DESKTOP_COLORS.fileFrame;
      ctx.fillRect(gx, gy, gw, gh);
      const pad = Math.max(1, Math.round(gw * 0.08));
      drawFitted(ctx, img, gx + pad, gy + pad, gw - 2 * pad, gh - 2 * pad, "cover");
    } else {
      const tab = Math.round(gh * 0.16);
      ctx.fillStyle = DESKTOP_COLORS.folderDark;
      ctx.fillRect(gx, gy, Math.round(gw * 0.4), tab);
      ctx.fillRect(gx, gy + tab, gw, gh - tab);
      ctx.fillStyle = DESKTOP_COLORS.folder;
      ctx.fillRect(gx, gy + Math.round(gh * 0.3), gw, gh - Math.round(gh * 0.3));
    }
    // nome do ícone (só uma faixa clara nesta escala)
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.fillRect(gx - u, gy + gh + u, gw + 2 * u, u);
  });

  // Barra de tarefas: da faixa visível até o fim (some sob a moldura inclinada).
  const top = Math.round(TASKBAR_TOP * h);
  const th = Math.max(u, Math.round(TASKBAR_H * h));
  ctx.fillStyle = DESKTOP_COLORS.taskbar;
  ctx.fillRect(0, top, w, h - top);
  ctx.fillStyle = DESKTOP_COLORS.taskbarLine;
  ctx.fillRect(0, top, w, Math.max(1, Math.round(u / 2)));
  ctx.fillStyle = "#ffd447";
  ctx.fillRect(2 * u, top + Math.round((th - 2 * u) / 2), 2 * u, 2 * u);
  ctx.fillStyle = "rgba(255,255,255,0.7)";
  ctx.fillRect(w - 11 * u, top + Math.round((th - u) / 2), 5 * u, u);
}

/**
 * Caneca na cena: os pixels originais da arte recoloridos com a cor principal
 * do design escolhido. Cada pixel mantém seu brilho relativo (faces, base
 * arredondada), então continua a mesma caneca desenhada, só que dessa cor.
 */
function drawMugColor(ctx: CanvasRenderingContext2D, w: number, h: number, base: HTMLImageElement, color: string) {
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(base, 0, 0, w, h);
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const target = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  const lum = (i: number) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
  // Brilho médio do corpo = a cor alvo; mais claro/escuro que a média vira variação dela.
  let sum = 0;
  let n = 0;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 128) continue;
    sum += lum(i);
    n++;
  }
  const mean = n ? sum / n : 1;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 128) continue;
    const k = lum(i) / mean;
    for (let c = 0; c < 3; c++) d[i + c] = Math.max(0, Math.min(255, Math.round(target[c] * k + (k > 1 ? (k - 1) * 90 : 0))));
  }
  ctx.putImageData(img, 0, 0);
}

/**
 * Copo na cena: copo opaco (ECO / isopor) no formato do copo da arte (`base`, só
 * o alfa), com a frente da estampa enrolada como num cilindro (o centro da arte 1,
 * metade esquerda da imagem, de frente), sombra nas laterais (luz da esquerda) e
 * a boca na cor principal. O desenho de vidro da arte não aparece.
 */
function drawCup(ctx: CanvasRenderingContext2D, w: number, h: number, base: HTMLImageElement, tex: HTMLImageElement, color: string) {
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, w, h);
  ctx.drawImage(base, 0, 0, w, h);
  const shape = ctx.getImageData(0, 0, w, h).data;
  // Estampa reduzida (amostrada pixel a pixel).
  const TW = 256;
  const TH = 128;
  const tc = document.createElement("canvas");
  tc.width = TW;
  tc.height = TH;
  const tctx = tc.getContext("2d", { willReadFrequently: true });
  if (!tctx) return;
  tctx.imageSmoothingQuality = "high";
  tctx.drawImage(tex, 0, 0, TW, TH);
  const t = tctx.getImageData(0, 0, TW, TH).data;
  const accent = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
  const solid = (x: number, y: number) => shape[(y * w + x) * 4 + 3] >= 128;
  let top = -1;
  let bottom = -1;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (solid(x, y)) {
        if (top < 0) top = y;
        bottom = y;
        break;
      }
  if (top < 0) return;
  // Boca (vista um pouco de cima): o alto do desenho, até a borda da frente.
  const mouthEnd = top + Math.round((bottom - top) * 0.13);
  const out = ctx.createImageData(w, h);
  const o = out.data;
  // Começo e fim de cada linha; a mediana das 5 linhas vizinhas tira os
  // tracinhos de uma linha só que a máscara tem fora do contorno.
  const ends: [number, number][] = [];
  for (let y = top; y <= bottom; y++) {
    let first = -1;
    let last = -1;
    for (let x = 0; x < w; x++)
      if (solid(x, y)) {
        if (first < 0) first = x;
        last = x;
      }
    ends.push([first, last]);
  }
  const median = (v: number[]) => v.sort((p, q) => p - q)[v.length >> 1];
  for (let y = top; y <= bottom; y++) {
    const near = ends.slice(Math.max(0, y - top - 2), y - top + 3).filter(([f]) => f >= 0);
    if (near.length === 0) continue;
    const first = median(near.map((e) => e[0]));
    const last = median(near.map((e) => e[1]));
    const mid = (first + last + 1) / 2;
    const half = (last - first + 1) / 2;
    for (let x = first; x <= last; x++) {
      if (!solid(x, y)) continue;
      const nx = Math.max(-0.999, Math.min(0.999, (x + 0.5 - mid) / half));
      const theta = Math.asin(nx);
      // Luz da esquerda, um pouco de frente.
      const shade = 0.62 + 0.45 * Math.cos(theta + 0.45);
      let rgb: number[];
      if (y < mouthEnd) {
        // Borda enrolada (2 linhas de cima) clara; dentro do copo, escuro.
        rgb = accent.map((c) => c * (y < top + 2 ? 1.05 : 0.5));
      } else {
        const u = 0.25 + theta / (2 * Math.PI);
        const v = (y - mouthEnd) / (bottom - mouthEnd + 1);
        const k = (Math.min(TH - 1, Math.floor(v * TH)) * TW + Math.min(TW - 1, Math.floor(u * TW))) * 4;
        const base3 = t[k + 3] >= 128 ? [t[k], t[k + 1], t[k + 2]] : accent;
        // As 2 linhas de baixo um pouco mais escuras (base do copo).
        const foot = y > bottom - 2 ? 0.8 : 1;
        rgb = base3.map((c) => c * shade * foot);
      }
      const i = (y * w + x) * 4;
      o[i] = Math.min(255, Math.round(rgb[0]));
      o[i + 1] = Math.min(255, Math.round(rgb[1]));
      o[i + 2] = Math.min(255, Math.round(rgb[2]));
      o[i + 3] = 255;
    }
  }
  ctx.putImageData(out, 0, 0);
}

/** Agenda na cena: capa pintada com a cor principal do design escolhido. */
function drawCoverColor(ctx: CanvasRenderingContext2D, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, w, h);
  // Leve sombra para assentar na luz da cena.
  ctx.fillStyle = "rgba(0, 0, 0, 0.12)";
  ctx.fillRect(0, 0, w, h);
}

const ratioOf = (img: HTMLImageElement) => (img.naturalHeight || 1) / (img.naturalWidth || 1);

function drawBoard(ctx: CanvasRenderingContext2D, w: number, h: number, all: HTMLImageElement[], u: number, stickerFlags: boolean[]) {
  const imgs = all.filter((_, i) => !stickerFlags[i]);
  const stickers = all.filter((_, i) => stickerFlags[i]);
  const items = boardLayout(imgs.map(ratioOf), w / h, stickers.length > 0);
  items.forEach((it, i) => {
    const img = imgs[i];
    const x = Math.round(it.x * w);
    const y = Math.round(it.y * h);
    const cw = Math.round(it.w * w);
    const ch = Math.round(it.h * h);
    ctx.save();
    ctx.translate(x + cw / 2, y + ch / 2);
    ctx.rotate((it.tilt * Math.PI) / 180);
    ctx.translate(-cw / 2, -ch / 2);
    ctx.fillStyle = "rgba(40,20,10,0.45)";
    ctx.fillRect(u, u, cw, ch);
    ctx.fillStyle = "#f1eee6";
    ctx.fillRect(0, 0, cw, ch);
    drawFitted(ctx, img, u, u, cw - 2 * u, ch - 2 * u, "cover");
    // alfinete
    const px = Math.floor(cw / 2) - u;
    ctx.fillStyle = "#7a1010";
    ctx.fillRect(px, -u, 2 * u, 2 * u);
    ctx.fillStyle = "#e0393e";
    ctx.fillRect(px, -u, u, u);
    ctx.restore();
  });
  // Adesivos colados nos vãos, por cima, com uma sombra curta.
  stickerLayout(stickers.map(ratioOf), w / h, imgs.length).forEach((it, i) => {
    if (!it) return;
    const img = stickers[i];
    const cw = Math.max(2, Math.round(it.w * w));
    const ch = Math.max(2, Math.round(it.h * h));
    ctx.save();
    ctx.translate(Math.round(it.x * w) + cw / 2, Math.round(it.y * h) + ch / 2);
    ctx.rotate((it.tilt * Math.PI) / 180);
    ctx.globalAlpha = 0.35;
    ctx.filter = "brightness(0)";
    ctx.drawImage(img, -cw / 2 + Math.max(1, u / 2), -ch / 2 + Math.max(1, u / 2), cw, ch);
    ctx.filter = "none";
    ctx.globalAlpha = 1;
    ctx.drawImage(img, -cw / 2, -ch / 2, cw, ch);
    ctx.restore();
  });
}

/** Cor do papel na sombra da mesa (os rascunhos são multiplicados por ela para assentar na cena). */
const PAPER_SHADE = "#787689";

/**
 * Rascunhos nos papéis presos (lateral da mesa): cada imagem num papel claro,
 * encaixada nos 4 cantos do papel; depois escurecida para a luz da cena.
 */
function drawPapers(ctx: CanvasRenderingContext2D, w: number, h: number, imgs: HTMLImageElement[], quads: [number, number][][]) {
  quads.forEach((quad, i) => {
    const img = imgs[i];
    if (!img) return;
    const [TL, TR, BR, BL] = quad.map(([x, y]): Pt => [x * w, y * h]);
    const qw = Math.max(4, Math.round((Math.hypot(TR[0] - TL[0], TR[1] - TL[1]) + Math.hypot(BR[0] - BL[0], BR[1] - BL[1])) / 2));
    const qh = Math.max(4, Math.round((Math.hypot(BL[0] - TL[0], BL[1] - TL[1]) + Math.hypot(BR[0] - TR[0], BR[1] - TR[1])) / 2));
    // O papel reto, num tamanho maior (nitidez), antes da perspectiva.
    const k = 4;
    const paper = document.createElement("canvas");
    paper.width = qw * k;
    paper.height = qh * k;
    const pctx = paper.getContext("2d");
    if (!pctx) return;
    pctx.fillStyle = "#f2f0ea";
    pctx.fillRect(0, 0, paper.width, paper.height);
    const m = Math.round(Math.min(paper.width, paper.height) * 0.06);
    pctx.imageSmoothingQuality = "high";
    drawFitted(pctx, img, m, m, paper.width - 2 * m, paper.height - 2 * m, "contain");
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(...TL);
    ctx.lineTo(...TR);
    ctx.lineTo(...BR);
    ctx.lineTo(...BL);
    ctx.closePath();
    ctx.clip();
    const pw = paper.width;
    const ph = paper.height;
    drawTriangle(ctx, paper, [[0, 0], [pw, 0], [0, ph]], [TL, TR, BL], false);
    drawTriangle(ctx, paper, [[pw, 0], [pw, ph], [0, ph]], [TR, BR, BL]);
    ctx.restore();
  });
  ctx.save();
  ctx.globalCompositeOperation = "multiply";
  ctx.fillStyle = PAPER_SHADE;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

/**
 * Desenha a(s) peça(s) dentro da área da cena (quadro, tela ou mural) em baixa
 * resolução, ampliada com `image-rendering: pixelated` para combinar com a
 * pixel art. A máscara recorta o que está na frente (ex.: a cabeça).
 */
export function SlotArt({ art, images, collection, index = 0, desktopIcons, idle, browser, stickers, detail, sceneWidth, sceneHeight }: SlotArtProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const zoomCanvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);

  // Com zoom, cada pixel da arte vira `u` pixels do canvas: as formas
  // (bordas, alfinetes) mantêm o tamanho e só as imagens ganham nitidez.
  const pixel = art.sharp || art.kind === "mug" ? 1 : art.kind === "cover" || art.kind === "phone" || art.kind === "cup" ? OBJECT_PIXEL : detail ? DETAIL_PIXEL : ART_PIXEL;
  const u = Math.round(ART_PIXEL / pixel);
  // Área de trabalho: desenhada no plano inclinado (perspectiva da tela).
  const plane = Boolean(desktopIcons);
  const cw = Math.max(8, Math.round((((art.rect.width / 100) * sceneWidth) / pixel) * (plane ? PLANE_SCALE.x : 1)));
  const ch = Math.max(8, Math.round((((art.rect.height / 100) * sceneHeight) / pixel) * (plane ? PLANE_SCALE.y : 1)));
  const srcKey = images.map((im) => im.thumb ?? im.src).join("|");
  /** Ícones da área de trabalho ("" = pasta). */
  const desktopKey = desktopIcons ? desktopIcons.map((im) => (im ? (im.thumb ?? im.src) : "")).join("|") : null;
  const stickerKey = stickers ? stickers.map((v) => (v ? 1 : 0)).join("") : "";

  useEffect(() => {
    let cancelled = false;
    const icons = desktopKey === null ? null : desktopKey.split("|");
    const srcs = icons ? icons : srcKey ? srcKey.split("|") : [];
    const baseSrc = art.base;
    Promise.all([
      Promise.all(srcs.map((src) => (src ? loadImage(src) : Promise.resolve(null)))),
      baseSrc ? loadImage(baseSrc) : Promise.resolve(null),
    ])
      .then(([loaded, base]) => {
        const canvas = canvasRef.current;
        const ctx = canvas?.getContext("2d");
        const imgs = loaded.filter((im): im is HTMLImageElement => im !== null);
        if (cancelled || !canvas || !ctx || (!icons && !idle && imgs.length === 0)) return;
        ctx.clearRect(0, 0, cw, ch);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        if (icons) drawDesktop(ctx, cw, ch, loaded, u);
        else if (idle) drawIdle(ctx, cw, ch);
        else if (browser) drawBrowser(ctx, cw, ch, imgs, Math.min(index, imgs.length - 1), u);
        else if (art.kind === "frame" && art.quad) drawFrameFill(ctx, cw, ch, imgs[Math.min(index, imgs.length - 1)], art.quad);
        else if (art.kind === "frame") drawFrame(ctx, cw, ch, imgs[Math.min(index, imgs.length - 1)], u);
        else if (art.kind === "cup" && base) {
          const tex = imgs[Math.min(index, imgs.length - 1)];
          drawCup(ctx, cw, ch, base, tex, dominantColor(tex));
        } else if (art.kind === "mug" && base) drawMugColor(ctx, cw, ch, base, dominantColor(imgs[Math.min(index, imgs.length - 1)]));
        else if (art.kind === "cover") drawCoverColor(ctx, cw, ch, dominantColor(imgs[Math.min(index, imgs.length - 1)]));
        else if (art.kind === "phone") drawPhone(ctx, cw, ch, imgs[Math.min(index, imgs.length - 1)], art.quad);
        else if (art.kind === "screen" && collection) drawScreenFull(ctx, cw, ch, imgs[Math.min(index, imgs.length - 1)]);
        else if (art.kind === "screen") drawScreen(ctx, cw, ch, imgs[0], u);
        else if (art.kind === "papers") drawPapers(ctx, cw, ch, imgs, art.papers ?? []);
        else drawBoard(ctx, cw, ch, imgs, u, stickerKey.split("").map((v) => v === "1"));
        // Cópia para a camada do zoom (tela inteira, por cima da cabeça).
        const zoomCtx = zoomCanvasRef.current?.getContext("2d");
        if (zoomCtx) {
          zoomCtx.clearRect(0, 0, cw, ch);
          zoomCtx.drawImage(canvas, 0, 0);
        }
        setReady(true);
      })
      .catch(() => {
        /* imagem indisponível: a área fica vazia, como na arte */
      });
    return () => {
      cancelled = true;
    };
  }, [art, srcKey, desktopKey, idle, browser, stickerKey, collection, index, cw, ch, u]);

  const layer = (mask: string): CSSProperties => ({
    left: `${art.rect.left}%`,
    top: `${art.rect.top}%`,
    width: `${art.rect.width}%`,
    height: `${art.rect.height}%`,
    maskImage: `url("${mask}")`,
    WebkitMaskImage: `url("${mask}")`,
    maskSize: "100% 100%",
    WebkitMaskSize: "100% 100%",
    maskRepeat: "no-repeat",
    WebkitMaskRepeat: "no-repeat",
  });

  return (
    <>
      <div
        aria-hidden
        className={`pointer-events-none absolute transition-opacity duration-300 ${ready ? "opacity-100" : "opacity-0"}`}
        style={layer(art.mask)}
      >
        {plane ? (
          <div style={planeStyle(art.rect.width)}>
            <canvas ref={canvasRef} width={cw} height={ch} className="pixelated block size-full" />
          </div>
        ) : (
          <canvas
            ref={canvasRef}
            width={cw}
            height={ch}
            className={`${art.sharp ? "" : "pixelated "}block size-full`}
          />
        )}
      </div>
      {/* Com zoom, a tela inteira aparece por cima do que estava na frente (a cabeça). */}
      {art.zoomMask && (
        <div
          aria-hidden
          className={`pointer-events-none absolute transition-opacity duration-500 ${ready && detail ? "opacity-100" : "opacity-0"}`}
          style={layer(art.zoomMask)}
        >
          <canvas ref={zoomCanvasRef} width={cw} height={ch} className="pixelated block size-full" />
        </div>
      )}
    </>
  );
}
