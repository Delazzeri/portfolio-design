import type { DesktopFolder, Piece, PieceCategory, PieceImage, PieceSpine } from "@/types";
import catalog from "./catalog.json";
import { SITE_DESCRIPTION, SITES } from "./sites";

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

type Details = { title?: string; description?: string; year?: number; client?: string; tools?: string[] };

const VISPE = "Vispe Capital";
const UNO = "Vem Pra Uno";
const G2P = "G2P Tech";

/** Número da peça no fim do slug (quadro-07 → 7). */
const num = (slug: string) => Number(slug.match(/-(\d+)$/)?.[1] ?? 0);

/**
 * Cliente, ano e ferramentas por grupo, como o Eduardo informou (2026-12-11).
 * `DETAILS` (abaixo) tem prioridade sobre isto.
 */
function groupFacts(slug: string, group: string): Details {
  const n = num(slug);
  switch (group) {
    case "quadros":
      return { client: VISPE, year: 2025, tools: ["Illustrator"] };
    case "livros":
      // Vispe Capital e Vispe Skills: o Eduardo pediu para ficar só "Vispe".
      return slug.startsWith("revista-")
        ? { client: UNO, year: 2024, tools: ["InDesign"] }
        : { client: "Vispe", year: 2026, tools: ["InDesign"] };
    case "mural":
      return { client: n <= 6 ? VISPE : n === 10 || n === 11 ? "UniDiFranco" : UNO };
    case "adesivos":
      return { client: VISPE };
    case "rascunhos":
      return { client: "Código Kid" };
    case "roupas": {
      // Pelo que aparece em cada roupa: lilás = Colégio Adventista de Gravataí;
      // vinho e bege = Nicolau Chiavaro Neto; G2P na camiseta branca e na preta
      // "Programando o futuro"; o resto (amarelas, pretas, moletom branco) tem o logo da Vispe.
      const byNumber: Record<number, string> = {
        1: G2P, 2: G2P, 9: "Colégio Adventista de Gravataí", 14: "Colégio Adventista de Gravataí",
        10: "Escola Nicolau Chiavaro Neto", 15: "Escola Nicolau Chiavaro Neto",
      };
      return { client: byNumber[n] ?? VISPE };
    }
    case "canecas":
      return { client: n <= 3 ? VISPE : G2P };
    case "canetas":
      return { client: n <= 2 ? VISPE : G2P };
    case "copos":
      return { client: n <= 2 ? G2P : VISPE };
    case "agendas":
      return { client: [VISPE, UNO, G2P][n - 1] };
    case "sites":
      return { year: 2026 };
    default:
      return {};
  }
}

/** Informações das peças, por slug (preencher com o que o Eduardo mandar). */
const DETAILS: Record<string, Details> = {
  "planejamento-tributario-o-mapa-basico-para-pmes": { title: "Planejamento Tributário: o mapa básico para PMEs" },
  "valuation-como-ferramenta-de-gestao": { title: "Valuation como Ferramenta de Gestão" },
  "multiplique-seu-sucesso": { title: "Multiplique Seu Sucesso" },
  "a-chave-mestra-para-captacao-de-recursos": { title: "A Chave Mestra para Captação de Recursos" },
  "mapa-das-fontes-de-capital-para-pme-no-brasil": { title: "Mapa das Fontes de Capital para PME no Brasil" },
  // Lote 1 (quadros, mural, adesivos): rascunho do Claude pela arte, revisado e
  // confirmado pelo Eduardo em 2026-12-11 (art-source/revisao/lote-1.csv).
  "quadro-01": { title: "Honre seus compromissos", description: "Quadro da série de pontos de cultura da Vispe Capital: um urso rugindo em tons dourados e a frase \"Se você ver alguém da Vispe lutando com um urso, reze pelo urso!\". Ponto de cultura: honre seus compromissos." },
  "quadro-02": { title: "Mais ação, menos glamour", description: "Quadro da série de pontos de cultura da Vispe Capital: retrato em colagem dourada com a frase \"Você é um mecânico, não é? Devia construir alguma coisa\". Ponto de cultura: mais ação, menos glamour." },
  "quadro-03": { title: "Se for agregar, comunique-se livremente", description: "Quadro da série de pontos de cultura da Vispe Capital: retrato em colagem dourada com a frase \"Se amanhã eu não tiver mais nada, ainda vou ter a minha voz\". Ponto de cultura: se for agregar, comunique-se livremente." },
  "quadro-04": { title: "A culpa é minha e a solução também", description: "Quadro da série de pontos de cultura da Vispe Capital: retrato em colagem dourada com a frase \"O único obstáculo entre você e seu sucesso é a história que você conta pra não fazer o que precisa ser feito\". Ponto de cultura: a culpa é minha e a solução também." },
  "quadro-05": { title: "Sem intrigas e sem mi-mi-mi", description: "Quadro da série de pontos de cultura da Vispe Capital: retrato em colagem dourada com a frase \"Eu estou aqui para criar algo para o longo prazo. Qualquer outra coisa é distração\". Ponto de cultura: sem intrigas e sem mi-mi-mi." },
  "quadro-06": { title: "Busque suas próprias oportunidades de melhoria", description: "Quadro da série de pontos de cultura da Vispe Capital: retrato em colagem dourada com a frase \"Pense constantemente sobre como você pode fazer as coisas melhor e questione a si mesmo\". Ponto de cultura: busque suas próprias oportunidades de melhoria." },
  "quadro-07": { title: "Intraempreendedorismo", description: "Quadro da série de pontos de cultura da Vispe Capital: retrato em colagem dourada com a frase \"Inovação é o que distingue um líder de um seguidor\". Ponto de cultura: intraempreendedorismo." },
  "quadro-08": { title: "Encare a verdade nua e crua", description: "Quadro da série de pontos de cultura da Vispe Capital: retrato em colagem dourada com a frase \"Se você não quiser ser criticado, nunca faça nada\". Ponto de cultura: encare a verdade nua e crua." },
  "quadro-09": { title: "Sem fofocas", description: "Quadro da série de pontos de cultura da Vispe Capital: retrato em colagem dourada com a frase \"A cultura morre onde a fofoca nasce. Proteja a cultura\". Ponto de cultura: sem fofocas." },
  "quadro-10": { title: "Se for reclamar, já venha com a solução", description: "Quadro da série de pontos de cultura da Vispe Capital: retrato em colagem dourada com a frase \"Reclamar me diz que existe um problema. Trazer a solução me diz que posso contar com você\". Ponto de cultura: se for reclamar, já venha com a solução." },
  "mural-01": { title: "Impulsione sua empresa com a Vispe", description: "Material de apresentação dos serviços da Vispe Capital (CFOaaS, captação de recursos, valuation, M&A e aceleração comercial), em preto e dourado, com o contato da consultora." },
  "mural-02": { title: "Gestoras de Equity", description: "Placa de banheiro feminino com o pictograma de terninho e o trocadilho \"Gestoras de Equity\"." },
  "mural-03": { title: "Gestores de Equity", description: "Placa de banheiro masculino com o pictograma de terno e gravata e o trocadilho \"Gestores de Equity\". Faz par com a placa \"Gestoras de Equity\"." },
  "mural-04": { title: "Bem-vindo à maior aceleradora de equity do país", description: "Cartaz de boas-vindas com tipografia condensada em branco sobre o degradê preto e dourado da marca." },
  "mural-05": { title: "Pontos de cultura e acessos", description: "Cartão com os 10 pontos de cultura da Vispe Capital, QR codes de acesso e as redes da empresa. \"Este é o marco zero da sua jornada com a gente.\"" },
  "mural-06": { title: "Adesivo da porta do elevador", description: "Adesivação da porta do elevador com um retrato em preto e branco que se divide ao abrir a porta e a frase \"A melhor maneira de começar alguma coisa é parar de falar e dar o primeiro passo\"." },
  "mural-07": { title: "Você está pronto para entrar em nosso mundo?", description: "Peça do provedor de internet Vem Pra Uno sobre os mais de 5 anos de experiência e os diferenciais da internet em fibra óptica, com QR code para contato." },
  "mural-08": { title: "Conheça nossos planos", description: "Tabela com os quatro planos de internet (400 a 1000 mega), os preços, os serviços de streaming incluídos e os horários de atendimento." },
  "mural-09": { title: "Internet fibra óptica de qualidade", description: "Peça da Vem Pra Uno com a chamada \"Internet fibra óptica de qualidade e velocidade incrível\", em tons quentes, com as redes e o telefone da empresa." },
  "mural-10": { title: "Faça já sua matrícula: #2024deVidaNova", description: "Peça de matrícula da UniDiFranco (inglês, EJA e cursos técnicos) com a campanha \"Comece 2024 de vida nova\", em azul e branco." },
  "mural-11": { title: "Conclua seus estudos: supletivo EJA 100% EAD", description: "Peça da UniDiFranco para o supletivo EJA a distância, com o ensino fundamental e o médio em 6 meses, em azul." },
  "mural-12": { title: "Condomínio Santa Fé", description: "Comunicado da Vem Pra Uno aos moradores do Condomínio Santa Fé: o provedor já está adequado à nova estrutura do condomínio." },
  "adesivo-01": { title: "Rumo ao Bilhão", description: "Adesivo com barras de crescimento e seta em dourado e o lettering \"Rumo ao Bilhão\" com contorno preto." },
  "adesivo-02": { title: "LTV — Long Term Vision", description: "Adesivo com a sigla LTV em letras douradas com volume e o significado \"Long Term Vision\" numa seta." },
  "adesivo-03": { title: "Equity não é só para os grandes!", description: "Adesivo quadrado e inclinado, em preto e branco, com a frase \"Equity não é só para os grandes!\"." },
  "adesivo-04": { title: "O faturamento é bom, mas e teu equity?", description: "Adesivo redondo com o símbolo da Vispe no centro e a pergunta \"O faturamento é bom, mas e teu equity?\" em volta." },
  "adesivo-05": { title: "Bad to Good, Good to Great", description: "Adesivo tipográfico com a frase \"Bad to Good, Good to Great\" em degraus e o símbolo da Vispe no lugar do \"o\"." },
  "adesivo-06": { title: "Growth Equity", description: "Adesivo com o lettering \"Growth Equity\" em letras texturizadas sobre barras de crescimento douradas." },
  "adesivo-07": { title: "Símbolo Vispe", description: "Adesivo do símbolo da Vispe Capital em preto, com borda branca de corte." },
  "adesivo-08": { title: "EGPI — Equity Growth per Investment", description: "Adesivo em losango listrado com seta dourada e a sigla EGPI." },
  "adesivo-09": { title: "Símbolo Vispe (contorno)", description: "Adesivo do símbolo da Vispe Capital vazado, em branco com contorno preto." },
  "adesivo-10": { title: "Honre seus compromissos", description: "Adesivo tipográfico com um dos pontos de cultura da Vispe Capital: \"Honre seus compromissos\"." },
  "adesivo-11": { title: "Vispe Capital", description: "Adesivo da assinatura horizontal da Vispe Capital: símbolo e nome." },
  "adesivo-12": { title: "#VISPE2030", description: "Adesivo com a hashtag #VISPE2030 em branco sobre preto." },
};

function fromCatalog(entry: CatalogEntry, category: PieceCategory, alt: string, group = ""): Piece {
  const d = { ...groupFacts(entry.slug, group), ...DETAILS[entry.slug] };
  const title = d.title ?? entry.title;
  return {
    slug: entry.slug,
    title: { pt: title },
    ...(d.description ? { description: { pt: d.description } } : {}),
    ...(d.year ? { year: d.year } : {}),
    ...(d.client ? { client: d.client } : {}),
    ...(d.tools ? { tools: d.tools } : {}),
    category,
    images: entry.images.map((im, i) => ({
      ...im,
      alt: { pt: entry.images.length > 1 ? `${alt} — ${title} (${i + 1})` : `${alt} — ${title}` },
    })),
  };
}

/** Imagens do quadro grande (setas trocam; a escolhida fica no quadro). */
const quadros: Piece[] = catalog.quadros.map((e) => fromCatalog(e, "poster", "Quadro", "quadros"));

/** Livros na estante: clicar abre a PRÉVIA em PDF (~20% do livro); a capa é a imagem da peça. */
const livros: Piece[] = (catalog.livros as CatalogBook[]).map((e) => ({
  ...fromCatalog(e, "editorial", "Capa do livro", "livros"),
  pdf: e.pdf,
  pdfPages: { preview: e.previewPages, total: e.pages },
  spine: e.spine,
}));

/** Artes presas no mural de cortiça (com adesivos, até 5 aparecem). */
const mural: Piece[] = catalog.mural.map((e) => fromCatalog(e, "social", "Arte", "mural"));

/** Adesivos espalhados pelo mural (cada um clicável, com descrição). */
const adesivos: Piece[] = catalog.adesivos.map((e) => ({ ...fromCatalog(e, "branding", "Adesivo", "adesivos"), sticker: true }));

/**
 * Rascunhos nos papéis presos na lateral da mesa (3 papéis). Vêm de
 * art-source/pecas/rascunhos (import, seção "rascunhos"); enquanto a pasta
 * estiver vazia, PLACEHOLDER.
 */
const rascunhos: Piece[] = catalog.rascunhos.length
  ? catalog.rascunhos.map((e) => fromCatalog(e, "process", "Rascunho", "rascunhos"))
  : [1, 2, 3].map((i) =>
      placeholder({ slug: `rascunho-exemplo-${i}`, title: `Rascunho de exemplo ${i}`, category: "process", count: 1, width: 1000, height: 1400 }),
    );

/**
 * Roupas criadas pelo Eduardo, penduradas no guarda-roupa (cada roupa clicável).
 * Vêm de art-source/pecas/roupas (import, seção "roupas"); enquanto a pasta
 * estiver vazia, PLACEHOLDER.
 */
const roupas: Piece[] = catalog.roupas.length
  ? catalog.roupas.map((e) => fromCatalog(e, "branding", "Peça de roupa", "roupas"))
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
const objetos: Piece[] = catalog.agendas.map((e) => fromCatalog(e, "editorial", "Capa da agenda", "agendas"));

/**
 * Estilos da caneca (setas trocam; o escolhido fica estampado na caneca).
 * `images[0]` = estampa que envolve a caneca (proporção 2,4:1): arte 1 na
 * metade esquerda, arte 2 na direita; a alça fica na emenda (bordas da imagem).
 */
const canecas: Piece[] = catalog.canecas.map((e) => fromCatalog(e, "other", "Estampa da caneca", "canecas"));

/**
 * Designs da caneta (setas trocam; o escolhido envolve a caneta 3D e dá a cor da
 * caneta do porta-canetas). `images[0]` = arte do corpo, 3 : 1, ponta à esquerda.
 */
const canetas: Piece[] = catalog.canetas.map((e) => fromCatalog(e, "other", "Design da caneta", "canetas"));

/**
 * Modelos do copo ECO (copo d'água da mesa; setas trocam, o escolhido fica no
 * copo). `images[0]` = estampa que envolve o copo (2 : 1): arte 1 na metade
 * esquerda (de frente), arte 2 na direita.
 */
const copos: Piece[] = catalog.copos.map((e) => fromCatalog(e, "other", "Estampa do copo", "copos"));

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
  const site = SITES[e.slug];
  if (!site) return [];
  const piece = fromCatalog(e, "ui", "Página do site", "sites");
  return [{ ...piece, client: piece.client ?? e.title, description: piece.description ?? SITE_DESCRIPTION, site }];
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
