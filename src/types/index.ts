export type LocalizedText = { pt: string; en?: string };

export type PieceImage = {
  src: string; // /pieces/<slug>/01.webp (full, carregada só no visualizador)
  thumb?: string; // /pieces/<slug>/01-thumb.webp (lista); cai para `src` se ausente
  alt: LocalizedText;
  width: number;
  height: number;
};

export type PieceCategory =
  | "poster"
  | "editorial"
  | "branding"
  | "ui"
  | "social"
  | "process"
  | "print" // impressos: mural, adesivos
  | "merch" // brindes: canecas, canetas, copos, agendas
  | "apparel" // roupas
  | "tattoo"
  | "web" // sites (monitor direito)
  | "other";

export type Piece = {
  slug: string; // único, kebab-case
  title: LocalizedText;
  description?: LocalizedText;
  category: PieceCategory;
  year?: number;
  /** Empresa para quem a peça foi feita (só o que o Eduardo informar). */
  client?: string;
  /** Link externo no visualizador (ex.: Reels). `url: null` = botão bloqueado, "em breve". */
  link?: { url: string | null; label: LocalizedText };
  tools?: string[]; // ex.: ["Photoshop", "Illustrator"]
  images: PieceImage[]; // 1 = peça única; várias = galeria
  /** Lombada, para livros na estante. Sem imagem, é desenhada com cor + título. */
  spine?: PieceSpine;
  /** PDF do livro (estante): abre no lugar da galeria de imagens. */
  pdf?: string;
  /** O PDF é uma prévia: páginas mostradas e total do livro. */
  pdfPages?: { preview: number; total: number };
  /** Projeto em andamento (pasta "Em andamento" na área de trabalho). */
  wip?: PieceWip;
  /** Adesivo (recortado, com fundo transparente): espalhado pelo mural, sem papel. */
  sticker?: boolean;
  /** Site publicado (monitor direito): `images` = a página inteira em blocos, de cima para baixo. */
  site?: { url: string; platform?: LocalizedText; note?: LocalizedText };
};

/**
 * Projeto em andamento, mostrado dentro da tela (sem abrir o visualizador):
 * - page: página longa rolando sozinha (landing page; `images[0]` = captura inteira)
 * - book: livro folheando (`images` = capa + páginas)
 * - gallery: uma imagem por vez com setas (identidade, quadro…)
 */
export type PieceWip = {
  /** Etapa atual (ex.: "Rascunho", "Em produção", "Em revisão"). */
  stage: LocalizedText;
  /** Caminho mostrado na barra de endereço. Sem ele, usa o slug. */
  url?: string;
  /** Como mostrar. Sem ele: página longa → page; editorial → book; resto → gallery. */
  view?: "page" | "book" | "gallery";
};

export type PieceSpine = {
  color: string; // cor de fundo da lombada
  textColor?: string;
  /** Imagem da lombada real (vertical), se houver. */
  image?: string;
  /** Espessura relativa do livro (1 = normal; 0.6 = fino; 1.6 = grosso). */
  thickness?: number;
  /** Altura relativa (0.7–1). */
  height?: number;
};

/** Retângulo em PORCENTAGEM da imagem-base (0–100). */
export type HotspotRect = {
  left: number;
  top: number;
  width: number;
  height: number;
};

/**
 * Área da cena onde a peça é desenhada pelo código (miniatura pixelada).
 * - frame: quadro na parede (passe-partout claro)
 * - screen: tela de monitor
 * - board: mural de cortiça (imagens viram papéis presos)
 * - phone: tela do celular (peça mobile, alinhada pelo topo)
 * - papers: papéis presos (rascunhos), cada um nos seus 4 cantos (`papers`)
 * - tv: tela da televisão (o vídeo é um iframe por cima; a arte só marca a tela para a luz)
 */
export type HotspotArt = {
  kind: "frame" | "screen" | "board" | "mug" | "cup" | "cover" | "phone" | "papers" | "tv";
  /** Bounding box da área visível, em % da imagem-base. */
  rect: HotspotRect;
  /** PNG com alfa recortando a área visível (ex.: a cabeça na frente do monitor). */
  mask: string;
  /** Máscara usada com zoom no objeto (ex.: tela inteira, escondendo a cabeça). */
  zoomMask?: string;
  /**
   * Cantos da área em perspectiva, em fração do rect — [cima-esq, cima-dir,
   * baixo-dir, baixo-esq]. Com ele, o quadro é preenchido inteiro pela peça,
   * encaixada na perspectiva (scripts/measure-quad.mjs).
   */
  quad?: [number, number][];
  /** `mug`: pixels originais do objeto (PNG com alfa), recoloridos com a cor do design; `cup`: só o formato do copo. */
  base?: string;
  /** Desenhado nítido (não pixelado), para ler de longe: quadros com informações. */
  sharp?: boolean;
  /** Acende sozinho (letreiro): não escurece à noite, como as telas. */
  glow?: boolean;
  /** O que fica na frente da tela (a pessoa): desenhado desfocado no zoom. */
  foreground?: { rect: HotspotRect; mask: string };
  /** Só `papers`: cantos de cada papel ([cima-esq, cima-dir, baixo-dir, baixo-esq], fração do rect). */
  papers?: [number, number][][];
};

/**
 * Objeto que guarda várias peças. Ao clicar, a câmera dá zoom no objeto e as
 * peças aparecem nele:
 * - shelf: lombadas de livros nas prateleiras (`rows`)
 * - board: papéis presos no mural
 * - screen: tela do computador, um projeto por vez em tela cheia
 * - desktop: área de trabalho com pastas, imagens e janelas
 * - about: o personagem (o Eduardo): painel "Sobre mim" com o contato; sem peças
 * - guestbook: caderno de recados (visitantes escrevem, o Eduardo aprova); sem peças
 * - frame: quadro com setas para trocar a imagem (a escolhida fica no quadro)
 * - mug: caneca com setas para trocar o estilo (o escolhido fica na caneca)
 * - cup: copo ECO (copo d'água da mesa), como a caneca; setas só com modelos importados
 * - cover: agenda com setas para trocar a capa (a escolhida fica na agenda)
 * - pen: caneta 3D (three.js) ao dar zoom no porta-canetas, com os designs importados
 * - phone: celular com peças mobile; a tela rola (imagens empilhadas) e setas trocam a peça
 * - assistant: caixa de som com IA; o visitante pergunta sobre o Eduardo; sem peças
 * - papers: papéis presos na lateral da mesa (rascunhos), um por papel
 * - tv: televisão com um vídeo do YouTube (src/data/tv.ts); sem peças
 * - browser: navegador com uma aba por site (peças com `site`); a página rola sozinha
 */
export type HotspotCollection = {
  layout: "shelf" | "board" | "screen" | "desktop" | "about" | "guestbook" | "frame" | "mug" | "cup" | "cover" | "pen" | "phone" | "assistant" | "papers" | "tv" | "wardrobe" | "browser";
  /** Nome do grupo (ex.: "Identidade visual"), mostrado na tela e na lista. */
  title?: LocalizedText;
  /** Todas as peças do objeto (no desktop: das pastas e soltas). */
  pieceSlugs: string[];
  /** Só para `shelf`: interior de cada prateleira, em %. */
  rows?: HotspotRect[];
  /** Só para `desktop`: pastas. Peças fora de pastas viram imagens soltas. */
  folders?: DesktopFolder[];
};

export type DesktopFolder = {
  id: string;
  title: LocalizedText;
  pieceSlugs: string[];
  /** Subpasta: id da pasta onde ela fica (aparece dentro da janela dela, não na área de trabalho). */
  parent?: string;
};

export type Hotspot = {
  id: string;
  /** Peça única: clicar dá zoom no objeto e abre a peça. */
  pieceSlug: string | null; // null = hotspot decorativo/ainda sem peça
  /**
   * Peça única com irmãs: no visualizador, setas/← →/swipe trocam entre estas
   * (como a galeria do quadro). Ex.: tatuagem = Mitologias e Oriental.
   */
  pieceSet?: string[];
  /** Várias peças: clicar dá zoom e mostra as peças no objeto. */
  collection?: HotspotCollection;
  /** Objeto interativo sem peça (ex.: acender/apagar a luminária). */
  action?: "lamp";
  label: LocalizedText; // texto do tooltip
  rect: HotspotRect; // área clicável
  art?: HotspotArt; // onde a peça aparece na cena (opcional)
  /** Só para ver (quadro com informações): a peça aparece, mas não é clicável. */
  displayOnly?: boolean;
};

/** Recado publicado no caderno (src/data/recados.ts; chega por e-mail pela rota /api/recados). */
export type GuestbookEntry = {
  id: string;
  name: string;
  message: string;
  /** Peça sobre a qual é o recado (null = o portfólio em geral). */
  pieceSlug: string | null;
  /** Dia do recado, "AAAA-MM-DD". */
  createdAt: string;
};
