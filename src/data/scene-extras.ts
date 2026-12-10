import type { HotspotRect } from "@/types";

/**
 * Detalhes animados e interativos da cena, medidos sobre
 * art-source/room-empty.png (4128×2304). Percentuais da imagem-base.
 */

/** Tamanho de um "pixel de arte" em px da imagem-base. */
export const ART_PIXEL = 6;

/** Visor do relógio digital na prateleira. */
export const clockDisplay: HotspotRect = { left: 6.49, top: 10.55, width: 4.0, height: 2.99 };

/**
 * Dedos que digitam (scripts/measure-hands.mjs). Cada grupo tem o sprite dos
 * dedos e um fundo com o teclado reconstruído, para o dedo levantar sem rastro.
 */
export type FingerSprite = {
  id: string;
  rect: HotspotRect;
  sprite: string;
  clean: string;
  /** Tamanho do recorte em px da imagem-base. */
  widthPx: number;
  heightPx: number;
};

export const fingers: FingerSprite[] = [
  {
    id: "fingers-a",
    rect: { left: 45.45, top: 61.81, width: 1.84, height: 2.34 },
    sprite: "/scene/hands/fingers-a.png",
    clean: "/scene/hands/fingers-a-clean.png",
    widthPx: 76,
    heightPx: 54,
  },
  {
    id: "fingers-b",
    rect: { left: 43.8, top: 63.63, width: 1.94, height: 2.86 },
    sprite: "/scene/hands/fingers-b.png",
    clean: "/scene/hands/fingers-b-clean.png",
    widthPx: 80,
    heightPx: 66,
  },
];

/** Vidro da janela (máscara exclui a luminária, que está na frente). */
export const windowGlass = {
  rect: { left: 77.18, top: 8.94, width: 17.59, height: 37.24 },
  mask: "/scene/masks/window.png",
  /** Janelinhas dos prédios que acendem à noite. */
  lightsMask: "/scene/masks/city-lights.png",
};

/** Estrelas no céu da janela: [x, y] em px da imagem-base, tamanho em pixels de arte. */
export const stars: [number, number, number][] = [
  [3214, 268, 1], [3262, 330, 1], [3318, 262, 2], [3376, 300, 1], [3430, 252, 1],
  [3470, 352, 1], [3236, 420, 1], [3402, 410, 1], [3510, 300, 1], [3640, 250, 2],
  [3700, 320, 1], [3752, 262, 1], [3810, 372, 1], [3862, 288, 1], [3668, 430, 1],
  [3890, 470, 1], [3300, 492, 1], [3760, 470, 1],
];

/** Luminária: centro da lâmpada (onde a luz nasce), em %. */
export const lampBulb = { x: 76.67, y: 43.4 };

/** Parte acesa dentro da cúpula (escurece quando a luminária apaga). */
export const lampBulbArea = {
  rect: { left: 75, top: 41.016, width: 3.295, height: 4.384 },
  mask: "/scene/masks/lamp-bulb.png",
};

/** Telas dos monitores (brilho à noite), em %. */
export const screenGlows: { x: number; y: number; w: number; h: number }[] = [
  { x: 43.0, y: 45.0, w: 30, h: 34 },
  { x: 63.6, y: 43.2, w: 26, h: 30 },
  // Celular deitado: a luz da tela sobe.
  { x: 73.9, y: 61.3, w: 9, h: 11 },
  // Anel de luz da caixa de som.
  { x: 27.13, y: 64.0, w: 4, h: 3 },
  // Televisão da parede.
  { x: 26.74, y: 15.5, w: 26, h: 28 },
];

/**
 * Celular deitado na mesa, tela acesa, no lugar da mesa digitalizadora da arte: camada com a
 * madeira refeita e o celular desenhado (scripts/make-phone.mjs). A imagem-base
 * não é alterada.
 */
export const phoneProp = {
  rect: { left: 68.702, top: 57.552, width: 12.984, height: 9.809 },
  src: "/scene/phone-desk.png?v=4",
};

/**
 * Caderno de RECADOS no assento da poltrona (o livro da arte com a capa
 * mostarda, espiral, etiqueta e marcadores; scripts/make-guestbook.mjs). A
 * imagem-base não é alterada.
 */
export const guestbookProp = {
  rect: { left: 86.919, top: 83.854, width: 5.959, height: 7.292 },
  src: "/scene/guestbook.png",
};

/**
 * Caixa de som inteligente esférica (estilo Echo Dot 5ª geração, sem logo) no
 * lugar do vaso com gravetos da arte: camada com o fundo refeito e a esfera
 * desenhada (scripts/make-echo.mjs). A imagem-base não é alterada.
 */
export const echoDot = {
  rect: { left: 24.952, top: 55.556, width: 4.409, height: 10.417 },
  src: "/scene/echo-dot.png?v=2",
  /** Anel de luz (pulsa quando a assistente pensa ou fala). */
  ring: { left: 25.55, top: 62.9, width: 3.15, height: 2.4 },
};

/**
 * Parede da direita: o quadro pequeno some e o quadro editável é esticado
 * 80 px para baixo (camada com a parede refeita e o quadro redesenhado,
 * scripts/make-tools-frame.mjs). A imagem-base não é alterada.
 */
export const toolsFrame = {
  rect: { left: 63.59, top: 6.076, width: 7.146, height: 26.519 },
  src: "/scene/tools-frame.png?v=2",
};

/**
 * Televisão de parede no lugar dos três quadros (o grande, o do meio e o de
 * trás do monitor): camada com a parede refeita e a TV desenhada
 * (scripts/make-tv.mjs). O vídeo vai por cima, na tela (TvScreen). A imagem-base
 * não é alterada.
 */
export const tvProp = {
  rect: { left: 18.169, top: 3.906, width: 20.349, height: 38.845 },
  src: "/scene/tv.png?v=5",
};

/**
 * Prateleira da esquerda: o vaso de planta e o notebook fechado saem e entram
 * miniaturas das ferramentas (Figma, Photoshop, Illustrator, InDesign, Premiere,
 * After Effects) em pedestais: camada com a parede e o tampo refeitos
 * (scripts/make-figurines.mjs). A imagem-base não é alterada.
 */
export const figurinesProp = {
  rect: { left: 0, top: 45.139, width: 15.504, height: 13.021 },
  src: "/scene/figurines.png?v=3",
};

/**
 * 4º papel preso na lateral da mesa (rascunho 4), entre os papéis da arte
 * (scripts/make-paper4.mjs). A imagem-base não é alterada.
 */
export const paperProp = {
  rect: { left: 26.744, top: 73.438, width: 3.634, height: 11.979 },
  src: "/scene/paper4.png",
};

/**
 * Tatuagem no antebraço do personagem (o Eduardo tem o braço fechado):
 * só a tinta, por cima da pele (scripts/make-tattoo.mjs). A imagem-base não é alterada.
 */
export const tattooProp = {
  rect: { left: 48.11, top: 65.495, width: 7.485, height: 8.333 },
  src: "/scene/tattoo.png?v=2",
};

/**
 * Estante baixa da esquerda como guarda-roupa aberto: livros, aparelhos e pastas
 * e a divisória saem; um varão de ponta a ponta com moletons e camisetas
 * pendurados de lado, quase no chão
 * (scripts/make-wardrobe.mjs). A imagem-base não é alterada.
 */
export const wardrobeProp = {
  rect: { left: 0, top: 55.99, width: 19.38, height: 23.438 },
  src: "/scene/wardrobe.png?v=5",
};

/** Café: boca da caneca (de onde sai a fumaça), em px da imagem-base. */
export const mugSteam = { x: 1450, y: 1412 };

/** LEDs do gabinete embaixo da mesa: [x, y, largura, altura] em px da imagem-base. */
export const pcLeds: [number, number, number, number][] = [
  [1797, 2148, 9, 14],
  [1822, 2147, 11, 12],
  [1822, 2175, 11, 12],
  [1822, 2202, 11, 12],
  [1822, 2226, 11, 17],
  [1822, 2252, 11, 12],
];

