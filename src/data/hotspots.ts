import type { Hotspot } from "@/types";
import { groupSlugs, monitorFolders } from "./pieces";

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
    // Artes impressas (papéis presos) + adesivos espalhados nos vãos.
    collection: {
      layout: "board",
      pieceSlugs: [...groupSlugs.mural, ...groupSlugs.adesivos],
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
    id: "televisao",
    pieceSlug: null,
    // TV de parede no lugar dos três quadros, entre o mural e a estante (camada public/scene/tv.png,
    // scripts/make-tv.mjs). Vídeo do YouTube em src/data/tv.ts.
    collection: { layout: "tv", pieceSlugs: [] },
    label: { pt: "Televisão", en: "TV" },
    rect: { left: 18.75, top: 7.031, width: 15.988, height: 16.927 },
    art: {
      kind: "tv",
      rect: { left: 19.041, top: 7.552, width: 15.407, height: 15.712 },
      mask: "/scene/masks/tv-screen.png?v=2",
      // Cantos da tela (perspectiva da parede: o topo desce para a direita).
      quad: [
        [0, 0],
        [1, 0.083],
        [1, 1],
        [0, 1],
      ],
      glow: true,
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
    pieceSlug: null,
    // Zoom + setas para trocar a imagem; a escolhida fica no quadro.
    // O quadro foi esticado para baixo 3,472% (80 px) pela camada tools-frame.png.
    collection: { layout: "frame", pieceSlugs: groupSlugs.quadros },
    label: { pt: "Quadro da direita", en: "Right frame" },
    rect: { left: 64.0, top: 7.4, width: 6.1, height: 20.0 },
    art: {
      kind: "frame",
      // Área interna inteira até a moldura (scripts/measure-frame-fill.mjs sobre a
      // camada tools-frame.png, máscara alargada 3 px): sem borda clara em volta da arte.
      rect: { left: 64.462, top: 8.116, width: 5.257, height: 18.359 },
      mask: "/scene/masks/frame-d-fill.png?v=2",
      // Cantos da máscara: o topo é inclinado.
      quad: [
        [0, 0.046],
        [1, 0],
        [1, 0.99],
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
      pieceSlugs: groupSlugs.telas,
      // Pastas de art-source/pecas/monitor (import, seção "monitor"); peças fora de pasta ficam soltas.
      folders: monitorFolders,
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
    // Sites que o Eduardo desenhou e desenvolveu (pedido dele, 2026-12-10):
    // navegador com uma aba por site; no zoom a página rola sozinha.
    collection: { layout: "browser", pieceSlugs: groupSlugs.sites },
    label: { pt: "Sites", en: "Websites" },
    rect: { left: 54.0, top: 32.9, width: 19.1, height: 20.8 },
    art: {
      kind: "screen",
      rect: { left: 54.58, top: 33.81, width: 18.02, height: 18.92 },
      mask: "/scene/masks/screen-r.png",
      glow: true,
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
    id: "copo",
    pieceSlug: null,
    // Copo d'água (copo ECO de plástico), como a caneca: zoom → copo 3D com o
    // modelo escolhido (setas trocam); ao sair, o copo fica na cor principal dele.
    collection: { layout: "cup", pieceSlugs: groupSlugs.copos },
    label: { pt: "Copo", en: "Cup" },
    rect: { left: 82.3, top: 54.8, width: 3.3, height: 8.4 },
    // Copo inteiro (sem o contorno): scripts/measure-cup.mjs. Desenhado opaco,
    // com a frente da estampa (SlotArt, drawCup).
    art: {
      kind: "cup",
      rect: { left: 82.607, top: 55.295, width: 2.641, height: 7.465 },
      mask: "/scene/masks/cup.png",
      base: "/scene/masks/cup-base.png",
    },
  },
  {
    id: "guarda-roupa",
    pieceSlug: null,
    // Estante baixa como guarda-roupa (camada wardrobe.png, scripts/make-wardrobe.mjs):
    // zoom → cada roupa pendurada abre uma peça (caixas em src/data/wardrobe.json).
    collection: { layout: "wardrobe", pieceSlugs: groupSlugs.roupas },
    label: { pt: "Guarda-roupa", en: "Wardrobe" },
    rect: { left: 0.0, top: 56.5, width: 19.0, height: 22.3 },
  },
  // Objetos da mesa: peças únicas (zoom + visualizador). Rects medidos na arte.
  {
    id: "porta-canetas",
    pieceSlug: null,
    // Zoom: caneta 3D com o design escolhido (setas trocam), como a caneca.
    collection: { layout: "pen", pieceSlugs: groupSlugs.canetas },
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
    id: "sobre-mim",
    pieceSlug: null,
    // O personagem é o Eduardo: zoom + painel "Sobre mim" com o contato
    // (zoom/AboutView). Vem antes da tatuagem: o antebraço fica por cima.
    collection: { layout: "about", pieceSlugs: [] },
    label: { pt: "Sobre mim", en: "About me" },
    rect: { left: 53.05, top: 35.2, width: 14.8, height: 37 },
  },
  {
    id: "tatuagem",
    // Antebraço do personagem com a tatuagem (camada tattoo.png, scripts/make-tattoo.mjs).
    pieceSlug: groupSlugs.tatuagem[0] ?? null,
    // As duas tatuagens no visualizador, trocadas com as setas (pedido do Eduardo).
    pieceSet: groupSlugs.tatuagem,
    label: { pt: "Tatuagem", en: "Tattoo" },
    rect: { left: 48.1, top: 65.5, width: 7.5, height: 8.3 },
  },
  {
    id: "rascunhos",
    pieceSlug: null,
    // Papéis presos na lateral da mesa: os rascunhos (um por papel).
    collection: { layout: "papers", pieceSlugs: groupSlugs.rascunhos },
    label: { pt: "Rascunhos", en: "Sketches" },
    rect: { left: 22.9, top: 69.8, width: 10.2, height: 17.4 },
    // Máscara e cantos: scripts/measure-sketches.mjs (cantos dos dois papéis da
    // esquerda, que se tocam embaixo da fita, ajustados à mão); o 4º papel e a
    // parte dele na máscara vêm de scripts/make-paper4.mjs.
    art: {
      kind: "papers",
      rect: { left: 23.11, top: 70.009, width: 9.787, height: 16.884 },
      mask: "/scene/masks/sketches.png?v=2",
      papers: [
        [
          [0.009, 0.008],
          [0.27, 0.091],
          [0.26, 0.494],
          [0.009, 0.42],
        ],
        [
          [0.165, 0.47],
          [0.359, 0.53],
          [0.352, 0.846],
          [0.152, 0.764],
        ],
        [
          [0.79, 0.37],
          [0.978, 0.447],
          [0.97, 0.982],
          [0.757, 0.895],
        ],
        // 4º papel, desenhado por scripts/make-paper4.mjs (camada paperProp).
        [
          [0.446, 0.265],
          [0.683, 0.347],
          [0.678, 0.851],
          [0.438, 0.774],
        ],
      ],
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
  {
    id: "recados",
    pieceSlug: null,
    // Caderno de recados no assento da poltrona (camada guestbook.png, scripts/make-guestbook.mjs):
    // zoom + caderno aberto (zoom/GuestbookView); recados em /api/recados.
    collection: { layout: "guestbook", pieceSlugs: [] },
    label: { pt: "Recados", en: "Guestbook" },
    rect: { left: 87.3, top: 84.0, width: 5.7, height: 6.7 },
  },
];
