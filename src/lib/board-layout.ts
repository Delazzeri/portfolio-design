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

export const BOARD_MAX_ITEMS = MANY.length;

/**
 * @param ratios altura/largura de cada imagem
 * @param boardAspect largura/altura do mural
 */
export function boardLayout(ratios: number[], boardAspect: number): BoardItemRect[] {
  const layout = LAYOUTS[ratios.length] ?? MANY;
  return ratios.slice(0, layout.length).map((ratio, i) => {
    const [fx, fy, fw, fhMax] = layout[i];
    // Converte a proporção da imagem para o espaço do mural (frações).
    let w = fw;
    let h = w * ratio * boardAspect;
    if (h > fhMax) {
      h = fhMax;
      w = h / (ratio * boardAspect);
    }
    const k = 1 - LEFT_INSET;
    return { x: LEFT_INSET + (fx + (fw - w) / 2) * k, y: fy, w: w * k, h: h * k, tilt: TILTS[i % TILTS.length] };
  });
}
