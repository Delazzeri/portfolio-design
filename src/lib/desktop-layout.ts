import type { CSSProperties } from "react";

/**
 * Geometria da área de trabalho do monitor principal, em FRAÇÕES do plano da
 * tela (0–1). Compartilhada pela miniatura na cena (`SlotArt`) e pela área de
 * trabalho com zoom (`DesktopView`), para uma virar a outra sem pulo.
 */

export const DESKTOP_COLORS = {
  wallpaperTop: "#1b2a4a",
  wallpaperMid: "#3b3f73",
  wallpaperBottom: "#6b4f86",
  taskbar: "#16181e",
  taskbarLine: "#3a3f48",
  folder: "#e8b54a",
  folderDark: "#b9862c",
  fileFrame: "#f1eee6",
} as const;

export const WALLPAPER = `linear-gradient(180deg, ${DESKTOP_COLORS.wallpaperTop} 0%, ${DESKTOP_COLORS.wallpaperMid} 58%, ${DESKTOP_COLORS.wallpaperBottom} 100%)`;

/**
 * Perspectiva da tela esquerda — só na miniatura vista de longe (SlotArt),
 * para casar com a arte. Com zoom, a área de trabalho fica reta e de frente. Na arte o monitor está levemente virado: a
 * tela é um trapézio (medido em screen-l.png) — borda esquerda de 3,3% a
 * 99,8% da altura, borda direita de 0% a 86,6%. A área de trabalho é um plano
 * girado em Y (com perspectiva) que cai exatamente nesse trapézio.
 *
 * Contas: lado direito = 0,8974 do esquerdo (0,866 / 0,965); horizonte em
 * −28,9% da caixa (−33,3% do plano); com 25°, o plano tem 1,2295× a largura
 * da caixa e a perspectiva é 4,546× essa largura.
 */
const PLANE = { top: 0.033, height: 0.965, width: 1.2295, horizon: -0.3334, angle: 25, distance: 4.546 };

/** Proporção (largura / altura) da caixa da tela e do plano inclinado. */
export const BOX_ASPECT = (20.62 * 4128) / (22.18 * 2304);
export const PLANE_ASPECT = BOX_ASPECT * (PLANE.width / PLANE.height);
/** Tamanho do plano em relação à caixa da tela (para o canvas da miniatura). */
export const PLANE_SCALE = { x: PLANE.width, y: PLANE.height };

/**
 * Estilo do plano inclinado, dentro da caixa da tela (`art.rect`).
 * `screenWidthPct` = largura da tela em % da cena (vira cqw na perspectiva).
 */
export function planeStyle(screenWidthPct: number): CSSProperties {
  return {
    position: "absolute",
    left: 0,
    top: `${PLANE.top * 100}%`,
    width: `${PLANE.width * 100}%`,
    height: `${PLANE.height * 100}%`,
    transformOrigin: `0 ${PLANE.horizon * 100}%`,
    transform: `perspective(${(PLANE.distance * PLANE.width * screenWidthPct).toFixed(2)}cqw) rotateY(${PLANE.angle}deg)`,
  };
}

/** Altura da barra de tarefas (no pé do plano, acompanhando a inclinação). */
export const TASKBAR_H = 0.075;
export const TASKBAR_TOP = 1 - TASKBAR_H;

const COL_X = 0.02;
const COL_STEP = 0.1;
const CELL_W = 0.09;
const ROW_Y = 0.06;
const ROW_STEP = 0.205;
const ROWS = 4;
export const ICON_H = 0.105;

/**
 * Ícones na área de trabalho, para uma proporção de tela (`BOX_ASPECT` reta,
 * `PLANE_ASPECT` inclinada): larguras ajustadas para os ícones ficarem com o
 * mesmo tamanho e quadrados nos dois casos.
 */
export function desktopGeometry(aspect: number) {
  const k = PLANE_ASPECT / aspect;
  return {
    /** Largura do desenho do ícone (fração da largura). */
    iconW: ICON_H / aspect,
    /** Largura da célula (desenho + nome). */
    cellW: CELL_W * k,
    /** Canto superior esquerdo da célula do ícone `i`, em colunas. */
    slot(i: number) {
      const col = Math.floor(i / ROWS);
      return { x: (COL_X + col * COL_STEP) * k, y: ROW_Y + (i % ROWS) * ROW_STEP };
    },
  };
}
