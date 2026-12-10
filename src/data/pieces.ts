import type { DesktopFolder, Piece, PieceCategory, PieceImage, PieceSpine } from "@/types";
import catalog from "./catalog.json";
import { SITE_DESCRIPTION, SITE_LINKS } from "./sites";

/**
 * Catálogo de peças.
 *
 * Peças REAIS (quadros, livros, mural, adesivos, canecas, agenda) vêm de `catalog.json`,
 * gerado a partir de art-source/pecas (imagens convertidas para public/pieces).
 * Títulos, descrições, ano e ferramentas: `DETAILS` abaixo (só o que o
 * Eduardo informar; não inventar). Celular e rascunhos ainda são PLACEHOLDER.
 *
 * Exemplo de peça real:
 *
 *   {
 *     slug: "nome-do-livro",
 *     title: { pt: "Nome do livro" },
 *     description: { pt: "Projeto gráfico e diagramação…" },
 *     category: "editorial",
 *     year: 2024,
 *     tools: ["InDesign"],
 *     spine: { color: "#7a2e2e", image: "/pieces/nome-do-livro/lombada.webp" },
 *     images: [
 *       { src: "/pieces/nome-do-livro/01.webp", thumb: "/pieces/nome-do-livro/01-thumb.webp",
 *         alt: { pt: "Capa do livro" }, width: 2000, height: 2800 },
 *     ],
 *   }
 *
 * Onde cada peça aparece na cena é definido em `hotspots.ts`.
 */

type PlaceholderOptions = {
  slug: string;
  title: string;
  category: PieceCategory;
  count: number;
  width: number;
  height: number;
  spine?: PieceSpine;
};

function placeholder({ slug, title, category, count, width, height, spine }: PlaceholderOptions): Piece {
  const images: PieceImage[] = Array.from({ length: count }, (_, i) => ({
    src: `/pieces/${slug}/0${i + 1}.svg`,
    alt: { pt: `Imagem de exemplo ${i + 1}`, en: `Sample image ${i + 1}` },
    width,
    height,
  }));
  return {
    slug,
    title: { pt: title },
    description: { pt: "Placeholder. A peça real será adicionada aqui." },
    category,
    images,
    spine,
  };
}

type CatalogImage = { src: string; thumb: string; width: number; height: number };
type CatalogEntry = { slug: string; title: string; images: CatalogImage[] };
type CatalogBook = CatalogEntry & {
  pdf: string;
  pages: number;
  previewPages: number;
  spine: { color: string; textColor: string; thickness: number; height: number; image?: string };
};

/** Informações das peças, por slug (preencher com o que o Eduardo mandar). */
const DETAILS: Record<string, { title?: string; description?: string; year?: number; tools?: string[] }> = {
  "planejamento-tributario-o-mapa-basico-para-pmes": { title: "Planejamento Tributário: o mapa básico para PMEs" },
  "valuation-como-ferramenta-de-gestao": { title: "Valuation como Ferramenta de Gestão" },
  "multiplique-seu-sucesso": { title: "Multiplique Seu Sucesso" },
  "a-chave-mestra-para-captacao-de-recursos": { title: "A Chave Mestra para Captação de Recursos" },
  "mapa-das-fontes-de-capital-para-pme-no-brasil": { title: "Mapa das Fontes de Capital para PME no Brasil" },
  // Adesivos (recortados da folha "arte 06.pdf"): título = o texto do próprio
  // adesivo. Descrição: preencher com o que o Eduardo mandar.
  "adesivo-01": { title: "Rumo ao Bilhão" },
  "adesivo-02": { title: "LTV — Long Term Vision" },
  "adesivo-03": { title: "Equity não é só para os grandes!" },
  "adesivo-04": { title: "O faturamento é bom, mas e teu equity?" },
  "adesivo-05": { title: "Bad to Good, Good to Great" },
  "adesivo-06": { title: "Growth Equity" },
  "adesivo-07": { title: "Símbolo Vispe" },
  "adesivo-08": { title: "EGPI — Equity Growth per Investment" },
  "adesivo-09": { title: "Símbolo Vispe (contorno)" },
  "adesivo-10": { title: "Honre seus compromissos" },
  "adesivo-11": { title: "Vispe Capital" },
  "adesivo-12": { title: "#VISPE2030" },
};

function fromCatalog(entry: CatalogEntry, category: PieceCategory, alt: string): Piece {
  const d = DETAILS[entry.slug] ?? {};
  const title = d.title ?? entry.title;
  return {
    slug: entry.slug,
    title: { pt: title },
    ...(d.description ? { description: { pt: d.description } } : {}),
    ...(d.year ? { year: d.year } : {}),
    ...(d.tools ? { tools: d.tools } : {}),
    category,
    images: entry.images.map((im, i) => ({
      ...im,
      alt: { pt: entry.images.length > 1 ? `${alt} — ${title} (${i + 1})` : `${alt} — ${title}` },
    })),
  };
}

/** Imagens do quadro grande (setas trocam; a escolhida fica no quadro). */
const quadros: Piece[] = catalog.quadros.map((e) => fromCatalog(e, "poster", "Quadro"));

/** Livros na estante: clicar abre a PRÉVIA em PDF (~20% do livro); a capa é a imagem da peça. */
const livros: Piece[] = (catalog.livros as CatalogBook[]).map((e) => ({
  ...fromCatalog(e, "editorial", "Capa do livro"),
  pdf: e.pdf,
  pdfPages: { preview: e.previewPages, total: e.pages },
  spine: e.spine,
}));

/** Artes presas no mural de cortiça (com adesivos, até 5 aparecem). */
const mural: Piece[] = catalog.mural.map((e) => fromCatalog(e, "social", "Arte"));

/** Adesivos espalhados pelo mural (cada um clicável, com descrição). */
const adesivos: Piece[] = catalog.adesivos.map((e) => ({ ...fromCatalog(e, "branding", "Adesivo"), sticker: true }));

/**
 * Rascunhos nos papéis presos na lateral da mesa (3 papéis). Vêm de
 * art-source/pecas/rascunhos (import, seção "rascunhos"); enquanto a pasta
 * estiver vazia, PLACEHOLDER.
 */
const rascunhos: Piece[] = catalog.rascunhos.length
  ? catalog.rascunhos.map((e) => fromCatalog(e, "process", "Rascunho"))
  : [1, 2, 3].map((i) =>
      placeholder({ slug: `rascunho-exemplo-${i}`, title: `Rascunho de exemplo ${i}`, category: "process", count: 1, width: 1000, height: 1400 }),
    );

/**
 * Roupas criadas pelo Eduardo, penduradas no guarda-roupa (cada roupa clicável).
 * Vêm de art-source/pecas/roupas (import, seção "roupas"); enquanto a pasta
 * estiver vazia, PLACEHOLDER.
 */
const roupas: Piece[] = catalog.roupas.length
  ? catalog.roupas.map((e) => fromCatalog(e, "branding", "Peça de roupa"))
  : [1, 2, 3, 4].map((i) =>
      placeholder({ slug: `roupa-exemplo-${i}`, title: `Roupa de exemplo ${i}`, category: "branding", count: 1, width: 1200, height: 1200 }),
    );

/**
 * Tatuagem do braço (o Eduardo montou o desenho). Vem de art-source/pecas/tatuagem
 * (import, seção "tatuagem": uma peça com todas as imagens da pasta); enquanto
 * a pasta estiver vazia, PLACEHOLDER (desenho provisório de make-tattoo.mjs).
 */
const tatuagem: Piece[] = catalog.tatuagem.length
  ? catalog.tatuagem.map((e) => fromCatalog(e, "other", "Tatuagem"))
  : [placeholder({ slug: "tatuagem", title: "Tatuagem de exemplo", category: "other", count: 1, width: 900, height: 1200 })];

/**
 * Área de trabalho do monitor principal. Vem de art-source/pecas/monitor (import,
 * seção "monitor"): cada pasta de lá vira uma pasta aqui (`folder`), cada
 * arquivo/subpasta uma peça; arquivos soltos ficam soltos. Sem nada importado,
 * PLACEHOLDER (2 pastas de exemplo).
 */
type CatalogMonitor = CatalogEntry & { folder?: string; subfolder?: string };
const monitorEntries: CatalogMonitor[] = catalog.monitor;
/** Categoria só pelo que o próprio nome diz (identidade visual, brand…). */
const monitorCategory = (e: CatalogMonitor): PieceCategory =>
  /identidade|brand|logo/i.test(`${e.folder ?? ""} ${e.title}`) ? "branding" : "other";
const telas: Piece[] = monitorEntries.length
  ? monitorEntries.map((e) => fromCatalog(e, monitorCategory(e), e.title))
  : [1, 2, 3, 4].map((i) =>
      placeholder({
        slug: `tela-exemplo-${i}`,
        title: `Projeto de exemplo ${i}`,
        category: i % 2 ? "branding" : "ui",
        count: 2,
        width: 1600,
        height: 1000,
      }),
    );

/**
 * Pastas da área de trabalho (na ordem de art-source/pecas/monitor). Subpastas
 * de lá (ex.: Logos, Posts) viram pastas dentro da pasta (`parent`).
 */
export const monitorFolders: DesktopFolder[] = monitorEntries.length
  ? [...new Set(monitorEntries.flatMap((e) => (e.folder ? [e.folder] : [])))].flatMap((folder, i) => {
      const id = `pasta-${i + 1}`;
      const inFolder = monitorEntries.filter((e) => e.folder === folder);
      const subs = [...new Set(inFolder.flatMap((e) => (e.subfolder ? [e.subfolder] : [])))];
      return [
        { id, title: { pt: folder }, pieceSlugs: inFolder.filter((e) => !e.subfolder).map((e) => e.slug) },
        ...subs.map((sub, j) => ({
          id: `${id}-${j + 1}`,
          title: { pt: sub },
          parent: id,
          pieceSlugs: inFolder.filter((e) => e.subfolder === sub).map((e) => e.slug),
        })),
      ];
    })
  : [
      { id: "pasta-1", title: { pt: "Pasta de exemplo 1" }, pieceSlugs: ["tela-exemplo-1", "tela-exemplo-2"] },
      { id: "pasta-2", title: { pt: "Pasta de exemplo 2" }, pieceSlugs: ["tela-exemplo-3"] },
    ];

/** Capas da agenda (setas trocam; a escolhida fica na agenda da mesa). `images` = [frente, contracapa]. */
const objetos: Piece[] = catalog.agendas.map((e) => fromCatalog(e, "editorial", "Capa da agenda"));

/**
 * Estilos da caneca (setas trocam; o escolhido fica estampado na caneca).
 * `images[0]` = estampa que envolve a caneca (proporção 2,4:1): arte 1 na
 * metade esquerda, arte 2 na direita; a alça fica na emenda (bordas da imagem).
 */
const canecas: Piece[] = catalog.canecas.map((e) => fromCatalog(e, "other", "Estampa da caneca"));

/**
 * Designs da caneta (setas trocam; o escolhido envolve a caneta 3D e dá a cor da
 * caneta do porta-canetas). `images[0]` = arte do corpo, 3 : 1, ponta à esquerda.
 */
const canetas: Piece[] = catalog.canetas.map((e) => fromCatalog(e, "other", "Design da caneta"));

/**
 * Modelos do copo ECO (copo d'água da mesa; setas trocam, o escolhido fica no
 * copo). `images[0]` = estampa que envolve o copo (2 : 1): arte 1 na metade
 * esquerda (de frente), arte 2 na direita.
 */
const copos: Piece[] = catalog.copos.map((e) => fromCatalog(e, "other", "Estampa do copo"));

/**
 * Peças mobile (celular da mesa). As imagens de uma peça são telas empilhadas
 * na rolagem (largura de celular, ex.: 390 px); uma tela longa também serve.
 */
const mobile: Piece[] = [
  placeholder({ slug: "mobile-exemplo-1", title: "Peça mobile de exemplo 1", category: "ui", count: 1, width: 390, height: 1800 }),
  placeholder({ slug: "mobile-exemplo-2", title: "Peça mobile de exemplo 2", category: "ui", count: 3, width: 390, height: 844 }),
];

/**
 * Sites que o Eduardo desenhou e desenvolveu (monitor direito). `images` = a
 * página inteira em blocos (art-source/pecas/sites, import "sites"); link e
 * descrição em sites.ts. Sem link, o site fica de fora.
 */
const sites: Piece[] = catalog.sites.flatMap((e) => {
  const url = SITE_LINKS[e.slug];
  if (!url) return [];
  const piece = fromCatalog(e, "ui", "Página do site");
  return [{ ...piece, description: piece.description ?? SITE_DESCRIPTION, site: { url } }];
});

export const pieces: Piece[] = [...quadros, ...livros, ...mural, ...adesivos, ...rascunhos, ...roupas, ...tatuagem, ...telas, ...sites, ...objetos, ...canecas, ...canetas, ...copos, ...mobile];

const bySlug = new Map(pieces.map((piece) => [piece.slug, piece]));

export function getPiece(slug: string | null | undefined): Piece | undefined {
  return slug ? bySlug.get(slug) : undefined;
}

/** Slugs de cada grupo (usados pelos hotspots). */
export const groupSlugs = {
  quadros: quadros.map((p) => p.slug),
  livros: livros.map((p) => p.slug),
  mural: mural.map((p) => p.slug),
  adesivos: adesivos.map((p) => p.slug),
  rascunhos: rascunhos.map((p) => p.slug),
  roupas: roupas.map((p) => p.slug),
  telas: telas.map((p) => p.slug),
  tatuagem: tatuagem.map((p) => p.slug),
  canecas: canecas.map((p) => p.slug),
  canetas: canetas.map((p) => p.slug),
  copos: copos.map((p) => p.slug),
  agendas: objetos.map((p) => p.slug),
  sites: sites.map((p) => p.slug),
};

export function getPieces(slugs: string[]): Piece[] {
  return slugs.map((s) => bySlug.get(s)).filter((p): p is Piece => Boolean(p));
}
