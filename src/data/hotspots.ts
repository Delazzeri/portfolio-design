import type { Hotspot } from "@/types";
import { groupSlugs } from "./pieces";

/**
 * Imagem-base da cena (versão com quadros, telas e mural vazios — as peças
 * são desenhadas por cima pelo código). Coordenadas dos hotspots são % desta
 * imagem. Original em `art-source/room-empty.png`.
 */
export const scene = {
  src: "/scene/room-2752.webp",
  srcSet: [
    { src: "/scene/room-1376.webp", width: 1376 },
    { src: "/scene/room-2752.webp", width: 2752 },
    { src: "/scene/room-4128.webp", width: 4128 },
  ],
  width: 4128,
  height: 2304,
} as const;

/**
 * Hotspots da cena, em ordem visual (de cima para baixo, da esquerda para a
 * direita) — é a ordem do Tab.
 *
 * `art.rect` e `art.mask` foram medidos automaticamente sobre
 * `art-source/room-empty.png`. Os `rect` clicáveis podem ser ajustados em `?debug=1`.
 */
export const hotspots: Hotspot[] = [
  {
    id: "mural-cortica",
    pieceSlug: null,
    collection: {
      layout: "board",
      pieceSlugs: groupSlugs.mural,
    },
    label: { pt: "Mural de cortiça", en: "Cork board" },
    rect: { left: 0.0, top: 20.7, width: 14.0, height: 21.2 },
    art: {
      kind: "board",
      rect: { left: 0, top: 21.66, width: 13.47, height: 19.27 },
      mask: "/scene/masks/board.png",
    },
  },
  {
    id: "poster-grande",
    pieceSlug: null,
    // Zoom + setas para trocar a imagem; a escolhida fica no quadro.
    collection: { layout: "frame", pieceSlugs: groupSlugs.quadros },
    label: { pt: "Quadro grande", en: "Large frame" },
    rect: { left: 20.0, top: 5.8, width: 8.5, height: 22.5 },
    art: {
      kind: "frame",
      // Área interna inteira até a moldura (scripts/measure-frame-fill.mjs):
      // a peça preenche o quadro todo, na perspectiva (topo inclinado).
      rect: { left: 20.567, top: 6.554, width: 7.607, height: 20.964 },
      mask: "/scene/masks/frame-a-fill.png",
      quad: [
        [0.006, 0],
        [0.997, 0.031],
        [0.997, 1],
        [0.006, 1],
      ],
    },
  },
  {
    id: "poster-tipografia",
    pieceSlug: null,
    label: { pt: "Quadro do meio", en: "Middle frame" },
    rect: { left: 30.3, top: 6.9, width: 7.6, height: 19.9 },
    art: {
      kind: "frame",
      rect: { left: 30.91, top: 7.9, width: 6.4, height: 17.84 },
      mask: "/scene/masks/frame-b.png",
    },
  },
  {
    id: "quadro-baixo-esquerdo",
    pieceSlug: null,
    label: { pt: "Quadro atrás do monitor", en: "Frame behind monitor" },
    rect: { left: 30.2, top: 28.5, width: 7.8, height: 4.4 },
    art: {
      kind: "frame",
      rect: { left: 30.79, top: 29.51, width: 6.66, height: 12.07 },
      mask: "/scene/masks/frame-c.png",
    },
  },
  {
    id: "estante-grande",
    pieceSlug: null,
    collection: {
      layout: "shelf",
      pieceSlugs: groupSlugs.livros,
      rows: [
        { left: 44.14, top: 14.11, width: 17.51, height: 9.33 },
        { left: 44.14, top: 24.74, width: 17.51, height: 8.03 },
      ],
    },
    label: { pt: "Estante de livros", en: "Bookshelf" },
    rect: { left: 39.2, top: 11.7, width: 23.3, height: 20.8 },
  },
  {
    id: "quadro-cidade",
    // Pôster "Ferramentas" (src/lib/posters.ts), preenchendo o quadro. Só para ver.
    // O quadro foi descido 3,472% (80 px) pela camada tools-frame.png.
    pieceSlug: "quadro-ferramentas",
    displayOnly: true,
    label: { pt: "Quadro da direita", en: "Right frame" },
    rect: { left: 64.0, top: 10.872, width: 6.1, height: 16.5 },
    art: {
      kind: "frame",
      rect: { left: 64.58, top: 11.892, width: 4.94, height: 14.41 },
      mask: "/scene/masks/frame-d.png",
      sharp: true,
      // Cantos medidos na máscara (scripts/measure-quad.mjs): o topo é inclinado.
      quad: [
        [0.005, 0.054],
        [1, 0],
        [1, 0.994],
        [0, 1],
      ],
    },
  },
  {
    id: "janela",
    pieceSlug: null,
    label: { pt: "Janela", en: "Window" },
    rect: { left: 76.9, top: 5.2, width: 18.0, height: 46.0 },
  },
  {
    id: "monitor-esquerdo",
    pieceSlug: null,
    collection: {
      layout: "desktop",
      title: { pt: "Área de trabalho" },
      pieceSlugs: [
        "tela-exemplo-1",
        "tela-exemplo-2",
        "tela-exemplo-3",
        "tela-exemplo-4",
        "andamento-landing",
        "andamento-livro",
        "andamento-identidade",
        "andamento-quadro",
      ],
      // Placeholder: nomes genéricos até o Eduardo definir as pastas reais.
      folders: [
        { id: "pasta-1", title: { pt: "Pasta de exemplo 1" }, pieceSlugs: ["tela-exemplo-1", "tela-exemplo-2"] },
        { id: "pasta-2", title: { pt: "Pasta de exemplo 2" }, pieceSlugs: ["tela-exemplo-3"] },
        // Projetos não concluídos (`wip`): abrem dentro da janela, sem o visualizador.
        {
          id: "em-andamento",
          title: { pt: "Em andamento" },
          pieceSlugs: ["andamento-landing", "andamento-livro", "andamento-identidade", "andamento-quadro"],
        },
      ],
    },
    label: { pt: "Monitor esquerdo", en: "Left monitor" },
    rect: { left: 32.2, top: 32.9, width: 21.7, height: 24.1 },
    art: {
      kind: "screen",
      rect: { left: 32.7, top: 33.85, width: 20.62, height: 22.18 },
      mask: "/scene/masks/screen-l.png",
    },
  },
  {
    id: "monitor-direito",
    pieceSlug: null,
    collection: {
      layout: "contact",
      title: { pt: "Contato" },
      pieceSlugs: [],
    },
    label: { pt: "Monitor direito", en: "Right monitor" },
    rect: { left: 54.0, top: 32.9, width: 19.1, height: 20.8 },
    art: {
      kind: "screen",
      rect: { left: 54.58, top: 33.81, width: 18.02, height: 18.92 },
      mask: "/scene/masks/screen-r.png",
      zoomMask: "/scene/masks/screen-r-zoom.png",
      // Gerado por scripts/measure-foreground.mjs.
      foreground: {
        rect: { left: 54.385, top: 33.984, width: 12.258, height: 24.175 },
        mask: "/scene/masks/screen-r-foreground.png",
      },
    },
  },
  {
    id: "luminaria",
    pieceSlug: null,
    action: "lamp",
    label: { pt: "Luminária", en: "Desk lamp" },
    rect: { left: 74.61, top: 36.46, width: 7.51, height: 24.31 },
  },
  {
    id: "estante-baixa",
    pieceSlug: null,
    label: { pt: "Estante baixa", en: "Low shelf" },
    rect: { left: 0.0, top: 57.3, width: 9.1, height: 19.5 },
  },
  {
    id: "pastas",
    pieceSlug: null,
    label: { pt: "Pastas", en: "Binders" },
    rect: { left: 9.4, top: 63.8, width: 8.7, height: 13.7 },
  },
  // Objetos da mesa: peças únicas (zoom + visualizador). Rects medidos na arte.
  {
    id: "porta-canetas",
    pieceSlug: null,
    // Zoom mostra a caneta em 3D (three.js); modelo em src/data/pen.ts.
    collection: { layout: "pen", pieceSlugs: [] },
    label: { pt: "Porta-canetas", en: "Pen holder" },
    rect: { left: 13.8, top: 45.0, width: 2.8, height: 8.7 },
  },
  {
    id: "caneca",
    pieceSlug: null,
    // Zoom: caneca 3D com o estilo; ao sair, a caneca fica na cor principal dele.
    collection: { layout: "mug", pieceSlugs: groupSlugs.canecas },
    label: { pt: "Caneca", en: "Mug" },
    rect: { left: 33.4, top: 61.1, width: 4.1, height: 7.2 },
    // Corpo da caneca (sem alça e café): scripts/measure-mug.mjs.
    art: {
      kind: "mug",
      rect: { left: 33.6, top: 61.068, width: 3.828, height: 7.118 },
      mask: "/scene/masks/mug.png",
      base: "/scene/masks/mug-base.png",
    },
  },
  {
    id: "agenda",
    pieceSlug: null,
    // Zoom: agenda 3D com a capa; ao sair, a agenda fica na cor principal dela.
    collection: { layout: "cover", pieceSlugs: groupSlugs.agendas },
    label: { pt: "Agenda", en: "Planner" },
    rect: { left: 33.9, top: 68.2, width: 8.25, height: 5.0 },
    // Máscara da capa: scripts/measure-agenda.mjs.
    art: {
      kind: "cover",
      rect: { left: 34.981, top: 68.62, width: 6.541, height: 3.212 },
      mask: "/scene/masks/agenda.png",
    },
  },
  {
    id: "assistente",
    pieceSlug: null,
    // Caixa de som com IA: zoom + conversa (zoom/AssistantView, rota /api/ask).
    collection: { layout: "assistant", pieceSlugs: [] },
    label: { pt: "Assistente", en: "Smart speaker" },
    rect: { left: 25.3, top: 58.6, width: 3.6, height: 6.8 },
  },
  {
    id: "celular",
    pieceSlug: null,
    // Peças mobile: a tela rola; setas trocam a peça (a escolhida fica na tela).
    // O celular é desenhado por cima da arte (scripts/make-phone.mjs).
    collection: { layout: "phone", pieceSlugs: ["mobile-exemplo-1", "mobile-exemplo-2"] },
    label: { pt: "Celular", en: "Phone" },
    rect: { left: 71.976, top: 60.408, width: 3.82, height: 4.878 },
    art: {
      kind: "phone",
      // Celular deitado na mesa: a tela em perspectiva (cantos em `quad`).
      rect: { left: 72.626, top: 61.198, width: 2.616, height: 3.125 },
      mask: "/scene/masks/phone-desk-screen.png?v=4",
      quad: [
        [-0.023, 0.071],
        [0.64, 0.001],
        [0.986, 0.901],
        [0.323, 0.971],
      ],
    },
  },
];
