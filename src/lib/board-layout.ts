/**
 * Posição dos papéis presos no mural, em fração (0–1) da área do mural.
 * Compartilhado entre o desenho pixelado (SlotArt) e os botões do zoom (BoardView).
 */

export type BoardItemRect = { x: number; y: number; w: number; h: number; tilt: number };

/** [x, y, largura máx., altura máx.] por quantidade de itens. */
const LAYOUTS: [number, number, number, number][][] = [
  [],
  [[0.28, 0.12, 0.44, 0.78]],
  [
    [0.1, 0.14, 0.36, 0.72],
    [0.54, 0.2, 0.36, 0.66],
  ],
  [
    [0.07, 0.12, 0.27, 0.62],
    [0.39, 0.22, 0.27, 0.62],
    [0.7, 0.1, 0.24, 0.62],
  ],
  [
    [0.06, 0.08, 0.26, 0.42],
    [0.4, 0.1, 0.24, 0.4],
    [0.7, 0.06, 0.24, 0.42],
    [0.22, 0.54, 0.3, 0.4],
  ],
  [
    [0.05, 0.07, 0.25, 0.42],
    [0.37, 0.1, 0.25, 0.4],
    [0.69, 0.06, 0.25, 0.42],
    [0.12, 0.55, 0.3, 0.38],
    [0.55, 0.53, 0.3, 0.4],
  ],
];

const MANY: [number, number, number, number][] = [
  [0.05, 0.07, 0.25, 0.4],
  [0.37, 0.05, 0.24, 0.4],
  [0.68, 0.09, 0.24, 0.4],
  [0.1, 0.54, 0.22, 0.38],
  [0.4, 0.52, 0.26, 0.4],
  [0.73, 0.56, 0.2, 0.36],
];

/**
 * O mural começa na borda esquerda da imagem (cortado pela arte): os papéis
 * ficam numa área que começa um pouco para dentro, sem encostar na borda.
 */
const LEFT_INSET = 0.09;

/** Pequena inclinação (graus) por posição, para parecer pregado à mão. */
const TILTS = [-3, 2, -1.5, 2.5, -2, 1.5];

/**
 * Mais de 6 papéis: grade de 4 × 3 (até 12), papéis menores. [x, y, largura máx., altura máx.]
 * Com adesivos, eles vão nos cruzamentos e nas faixas entre as fileiras (DENSE_STICKER_SLOTS).
 */
const DENSE: [number, number, number, number][] = [
  [0.03, 0.04, 0.2, 0.28],
  [0.27, 0.03, 0.2, 0.28],
  [0.51, 0.05, 0.2, 0.28],
  [0.75, 0.03, 0.2, 0.28],
  [0.03, 0.37, 0.2, 0.27],
  [0.27, 0.36, 0.2, 0.27],
  [0.51, 0.38, 0.2, 0.27],
  [0.75, 0.36, 0.2, 0.27],
  [0.03, 0.69, 0.2, 0.27],
  [0.27, 0.7, 0.2, 0.27],
  [0.51, 0.69, 0.2, 0.27],
  [0.75, 0.7, 0.2, 0.27],
];

export const BOARD_MAX_ITEMS = DENSE.length;

/**
 * Com adesivos, os papéis ficam um pouco menores (6 no máximo, 3 em cima e 3
 * embaixo) e sobram vãos
 * para os adesivos. [x, y, largura máx., altura máx.]
 */
const WITH_STICKERS: [number, number, number, number][] = [
  [0.07, 0.06, 0.21, 0.37],
  [0.39, 0.05, 0.21, 0.37],
  [0.71, 0.08, 0.21, 0.37],
  [0.08, 0.55, 0.2, 0.36],
  [0.4, 0.56, 0.2, 0.36],
  [0.72, 0.54, 0.2, 0.36],
];

/**
 * Vãos para os adesivos: [centro x, centro y, largura máx., altura máx.], na
 * mesma escala dos papéis. "wide" recebe os adesivos compridos (logotipo, faixa).
 */
const STICKER_SLOTS: { c: [number, number, number, number]; wide?: boolean }[] = [
  { c: [0.335, 0.15, 0.103, 0.172] },
  { c: [0.655, 0.27, 0.092, 0.161] },
  { c: [0.045, 0.76, 0.08, 0.17] },
  { c: [0.34, 0.68, 0.09, 0.17] },
  { c: [0.96, 0.7, 0.065, 0.15] },
  { c: [0.335, 0.36, 0.092, 0.149] },
  { c: [0.04, 0.48, 0.081, 0.149] },
  { c: [0.66, 0.86, 0.085, 0.15] },
  { c: [0.29, 0.485, 0.17, 0.07], wide: true },
  { c: [0.71, 0.5, 0.15, 0.07], wide: true },
  { c: [0.53, 0.95, 0.13, 0.055], wide: true },
  { c: [0.2, 0.965, 0.14, 0.06], wide: true },
];
/** Vãos dos adesivos com a grade densa: cruzamentos, faixas entre fileiras e borda direita. */
const DENSE_STICKER_SLOTS: { c: [number, number, number, number]; wide?: boolean }[] = [
  { c: [0.25, 0.345, 0.075, 0.12] },
  { c: [0.73, 0.665, 0.075, 0.12] },
  { c: [0.49, 0.345, 0.075, 0.12] },
  { c: [0.25, 0.665, 0.075, 0.12] },
  { c: [0.975, 0.2, 0.05, 0.11] },
  { c: [0.73, 0.345, 0.075, 0.12] },
  { c: [0.49, 0.665, 0.075, 0.12] },
  { c: [0.975, 0.52, 0.05, 0.11] },
  { c: [0.975, 0.84, 0.05, 0.11] },
  { c: [0.13, 0.345, 0.15, 0.05], wide: true },
  { c: [0.61, 0.665, 0.15, 0.05], wide: true },
  { c: [0.85, 0.345, 0.15, 0.05], wide: true },
  { c: [0.37, 0.665, 0.15, 0.05], wide: true },
  { c: [0.13, 0.665, 0.15, 0.05], wide: true },
];
/** Inclinação dos adesivos (graus), colados meio tortos. */
const STICKER_TILTS = [-8, 6, -4, 9, -6, 4, -10, 7, -3, 5, -5, 3];

/** Adesivo comprido (altura/largura menor que isso) vai para um vão "wide". */
const WIDE_RATIO = 0.6;

function fitIn(ratio: number, boardAspect: number, maxW: number, maxH: number) {
  let w = maxW;
  let h = w * ratio * boardAspect;
  if (h > maxH) {
    h = maxH;
    w = h / (ratio * boardAspect);
  }
  return { w, h };
}

/**
 * Papéis presos no mural.
 * @param ratios altura/largura de cada imagem
 * @param boardAspect largura/altura do mural
 * @param withStickers há adesivos: papéis menores, deixando vãos para eles
 */
export function boardLayout(ratios: number[], boardAspect: number, withStickers = false): BoardItemRect[] {
  const layout = ratios.length > MANY.length ? DENSE : withStickers ? WITH_STICKERS : (LAYOUTS[ratios.length] ?? MANY);
  return ratios.slice(0, layout.length).map((ratio, i) => {
    const [fx, fy, fw, fhMax] = layout[i];
    // Converte a proporção da imagem para o espaço do mural (frações).
    const { w, h } = fitIn(ratio, boardAspect, fw, fhMax);
    const k = 1 - LEFT_INSET;
    return { x: LEFT_INSET + (fx + (fw - w) / 2) * k, y: fy, w: w * k, h: h * k, tilt: TILTS[i % TILTS.length] };
  });
}

export const BOARD_MAX_STICKERS = DENSE_STICKER_SLOTS.length;

/**
 * Adesivos espalhados nos vãos entre os papéis. Os compridos vão para os vãos
 * "wide"; o resto, na ordem, para os outros. Devolve um rect por adesivo (na
 * ordem recebida); os que não couberem ficam de fora. Com mais de 6 papéis
 * (paperCount), usa os vãos da grade densa.
 */
export function stickerLayout(ratios: number[], boardAspect: number, paperCount = 0): (BoardItemRect | null)[] {
  const k = 1 - LEFT_INSET;
  const slots = paperCount > MANY.length ? DENSE_STICKER_SLOTS : STICKER_SLOTS;
  const free = slots.map((s, i) => ({ ...s, i, used: false }));
  return ratios.map((ratio) => {
    const wide = ratio < WIDE_RATIO;
    const slot = free.find((s) => !s.used && Boolean(s.wide) === wide) ?? free.find((s) => !s.used);
    if (!slot) return null;
    slot.used = true;
    const [cx, cy, mw, mh] = slot.c;
    const { w, h } = fitIn(ratio, boardAspect, mw, mh);
    return {
      x: LEFT_INSET + (cx - w / 2) * k,
      y: cy - (h * k) / 2,
      w: w * k,
      h: h * k,
      tilt: STICKER_TILTS[slot.i % STICKER_TILTS.length],
    };
  });
}
