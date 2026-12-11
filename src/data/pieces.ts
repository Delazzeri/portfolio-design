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

type Details = {
  title?: string;
  description?: string;
  year?: number;
  client?: string;
  tools?: string[];
  link?: Piece["link"];
};

const VISPE = "Vispe Capital";
const UNO = "Vem Pra Uno";
const G2P = "G2P Tech";
const PS_AI = ["Photoshop", "Illustrator"];

/** Linguagens e plataformas de cada site (monitor direito). */
const NEXT_STACK = ["TypeScript", "Next.js", "React", "Tailwind CSS"];
const SITE_STACK: Record<string, string[]> = {
  "site-tecnomola": [...NEXT_STACK, "Supabase"],
  "site-vispe-capital": [...NEXT_STACK, "Supabase"],
  "site-judice": NEXT_STACK,
  "site-unidifranco": ["WordPress", "Elementor"],
};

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
      return { client: byNumber[n] ?? VISPE, tools: ["Photoshop"] };
    }
    case "canecas":
      return { client: n <= 3 ? VISPE : G2P, tools: PS_AI };
    case "canetas":
      return { client: n <= 2 ? VISPE : G2P, tools: PS_AI };
    case "copos":
      return { client: n <= 2 ? G2P : VISPE, tools: PS_AI };
    case "agendas":
      return { client: [VISPE, UNO, G2P][n - 1], tools: ["Illustrator"] };
    case "sites":
      // Stack de cada site: repositórios do GitHub do Eduardo; UniDiFranco, ele informou.
      return { year: 2026, tools: ["Figma", "Photoshop", ...(SITE_STACK[slug] ?? [])] };
    case "tatuagem":
      // Mitologias (no braço) tatuada em 2025; Oriental sendo tatuada em 2026.
      return { year: slug === "tatuagem" ? 2025 : 2026 };
    default:
      return {};
  }
}

/** Informações das peças, por slug (preencher com o que o Eduardo mandar). */
const DETAILS: Record<string, Details> = {
  // Tatuagens (Eduardo, 2026-12-11). Link = carrossel no Instagram (não é Reels).
  tatuagem: {
    title: "Tatuagem Mitologias",
    link: { url: "https://www.instagram.com/p/DUExV0fkZ38/", label: { pt: "Ver no Instagram", en: "See on Instagram" } },
    description: "Braço fechado que o Eduardo montou e tatuou em si mesmo, em 2025. Reúne deuses e criaturas de cinco mitologias:\n\nGanesha (hindu): o deus com cabeça de elefante, filho de Shiva e Parvati. É o removedor de obstáculos e o senhor dos novos começos, da sabedoria e do intelecto, lembrado no início de qualquer empreitada.\n\nKitsune (japonesa): a raposa espiritual do folclore japonês, mensageira de Inari. Ganha caudas, até nove, à medida que envelhece e fica mais sábia e poderosa.\n\nHórus (egípcia): o deus do céu com cabeça de falcão, filho de Ísis e Osíris. Vingou o pai contra Set e virou símbolo da realeza; seu olho, o Udjat, é um amuleto de proteção.\n\nOdin (nórdica): o pai de todos, rei de Asgard. Trocou um olho por um gole do poço de Mímir e ficou pendurado na árvore Yggdrasil para aprender as runas; é o deus da sabedoria, da guerra e da poesia.\n\nHera (grega): a rainha do Olimpo, esposa de Zeus, deusa do casamento, das mulheres e da família." },
  "tatuagem-1": {
    title: "Tatuagem Oriental",
    description: "Desenho que o Eduardo montou para o braço de Lucas Martins, sendo tatuado em 2026 (ainda não finalizado). Reúne elementos da cultura oriental:\n\nSamurai: o guerreiro do Japão feudal, guiado pelo bushido, o código de honra, lealdade e disciplina.\n\nMáscara hannya: vem do teatro nô e representa uma mulher que virou demônio, tomada pelo ciúme e pela fúria. Nas tatuagens, é usada para afastar o mal.\n\nPagode: o templo de vários andares, ligado ao budismo e à espiritualidade.\n\nDragão: na cultura oriental, uma criatura sábia da água e do céu, símbolo de força, sabedoria e boa sorte.\n\nLua, nuvens e raios: costuram as cenas e dão o clima de noite e tempestade.",
    link: { url: null, label: { pt: "Ver no Instagram", en: "See on Instagram" } },
  },
  // Lote 2 (livros, roupas, canecas, canetas, copos, agendas, rascunhos): revisado
  // pelo Eduardo em 2026-12-11 (art-source/revisao/lote-2.csv). Livros: ele fez
  // capa, diagramação, artes e imagens; o texto não é dele. Rascunhos: só a adesivação.
  "50-alavancas-de-lucro": { title: "Playbook 50 Alavancas de Lucro", description: "Playbook de controladoria financeira da Vispe com 50 alavancas de lucro. Capa com uma onda de luz dourada sobre o preto, padrão visual dos materiais técnicos da Vispe. Eduardo fez a capa, a diagramação, as artes e as imagens; o texto não é dele." },
  "a-arquitetura-do-lucro-real": { title: "A Arquitetura do Lucro Real", description: "Livro sobre como construir um DRE gerencial de alta performance, eliminar gargalos ocultos e guiar o ciclo do CFO estratégico. Capa em papel claro com linhas de planta baixa, como num projeto de arquitetura. Eduardo fez a capa, a diagramação, as artes e as imagens; o texto não é dele." },
  "a-chave-mestra-para-captacao-de-recursos": { title: "A Chave Mestra para Captação de Recursos", description: "Livro de Sérgio William Reis com estratégias avançadas para captação corporativa, social e governamental. Na capa, um edifício de governo visto pelo buraco de uma fechadura. Eduardo fez a capa, a diagramação, as artes e as imagens; o texto não é dele." },
  "a-conta-apertada-ao-credito-aprovado": { title: "Da Conta Apertada ao Crédito Aprovado", description: "Livro de Rafael Cocolichio: um roteiro de preparação para PMEs captarem recursos. Capa com um saco de dinheiro e tipografia condensada em branco e verde. Eduardo fez a capa, a diagramação, as artes e as imagens; o texto não é dele." },
  "a-mascara-corporativa": { title: "A Máscara Corporativa", description: "Livro 2 da trilogia iniciada em \"Empresa Nua\": como empresas constroem fachadas e a auditoria como leitura das aparências. Capa com uma máscara dourada num rosto na sombra. Eduardo fez a capa, a diagramação, as artes e as imagens; o texto não é dele." },
  "checklist-m-a": { title: "Checklist de Preparação para M&A", description: "Checklist de Rafael Cocolichio, advisor de M&A da Vispe Capital, para preparar a empresa para uma fusão ou aquisição. Capa com uma faixa branca dobrada sobre o fundo escuro. Eduardo fez a capa, a diagramação, as artes e as imagens; o texto não é dele." },
  "checklist-reforma-tributaria": { title: "Checklist de Transição para a Reforma Tributária", description: "Checklist de planejamento tributário da Vispe para a transição para a reforma tributária, no padrão visual dos materiais técnicos (onda dourada sobre o preto). Eduardo fez a capa, a diagramação, as artes e as imagens; o texto não é dele." },
  "checklist-valuation-propositivo": { title: "Checklist de Valuation Propositivo", description: "Checklist de valuation da Vispe, no padrão visual dos materiais técnicos (onda dourada sobre o preto). Eduardo fez a capa, a diagramação, as artes e as imagens; o texto não é dele." },
  "codigos-do-equity": { title: "Códigos do Equity", description: "Livro de Pablo Constantino sobre como construir empresas que crescem e geram riqueza. Capa com o retrato do autor em preto e branco e o título em dourado. Eduardo fez a capa, a diagramação, as artes e as imagens; o texto não é dele." },
  "como-aumentar-o-valor-da-sua-empresa": { title: "Como Aumentar o Valor da Sua Empresa", description: "Guia prático da Vispe Capital para PMEs brasileiras que querem destravar valuation, acelerar o crescimento e se preparar para um M&A. Capa com um gráfico de barras dourado subindo. Eduardo fez a capa, a diagramação, as artes e as imagens; o texto não é dele." },
  "como-investidores-avaliam-empresas": { title: "Como Investidores Avaliam Empresas", description: "Livro de Gabriel Fernandes. Capa tipográfica em preto e dourado com uma faixa de papel rasgado. Eduardo fez a capa, a diagramação, as artes e as imagens; o texto não é dele." },
  "direto-e-aspiracional": { title: "Direto e Aspiracional", description: "Livro de Joseph Andrade. Capa tipográfica em fundo claro com um botão \"ON\" amarelo. Eduardo fez a capa, a diagramação, as artes e as imagens; o texto não é dele." },
  "dre-gerencial": { title: "DRE Gerencial", description: "Livro de Mauricio Martins: \"O raio-X que separa empresa de hobby caro\". Capa com três executivos caminhando no horizonte e o título em letras grandes. Eduardo fez a capa, a diagramação, as artes e as imagens; o texto não é dele." },
  "empresa-nua": { title: "Empresa Nua", description: "Livro de Carlos Eduardo Bampi da Silva sobre a auditoria como ferramenta de lucidez, proteção e poder empresarial. Primeiro da trilogia; capa com o título numa placa de vidro diante de prédios. Eduardo fez a capa, a diagramação, as artes e as imagens; o texto não é dele." },
  "ignorado": { title: "Ignorado", description: "Livro com capa tipográfica: a palavra \"Ignorado\" repetida em cinza e uma vez em vermelho. Eduardo fez a capa, a diagramação, as artes e as imagens; o texto não é dele." },
  "jogo-de-gente-grande": { title: "Jogo de Gente Grande", description: "Livro de Rafael Cocolichio. Capa em preto e branco com a silhueta de um executivo. Eduardo fez a capa, a diagramação, as artes e as imagens; o texto não é dele." },
  "mapa-das-fontes-de-capital-para-pme-no-brasil": { title: "Mapa das Fontes de Capital para PME no Brasil", description: "Livro de Sérgio William Reis sobre o que cada fonte de capital constrói, e o que destrói, no equity da empresa. Capa com o título escondido numa grade de letras, como um caça-palavras. Eduardo fez a capa, a diagramação, as artes e as imagens; o texto não é dele." },
  "margem-de-contribuicao": { title: "Margem de Contribuição e Alavancagem Operacional", description: "Material da Vispe Capital sobre margem de contribuição e alavancagem operacional. Capa com abas de pastas de arquivo, uma por mês. Eduardo fez a capa, a diagramação, as artes e as imagens; o texto não é dele." },
  "multiplique-seu-sucesso": { title: "Multiplique Seu Sucesso", description: "Livro de Rafael Cocolichio. Capa com um cifrão formado por uma multidão de pessoas. Eduardo fez a capa, a diagramação, as artes e as imagens; o texto não é dele." },
  "o-cemiterio-de-empresas": { title: "O Cemitério de Empresas", description: "\"Leia se você não quer que sua empresa esteja aqui.\" Capa escura com letras riscadas à mão e uma cruz fina. Eduardo fez a capa, a diagramação, as artes e as imagens; o texto não é dele." },
  "o-codigo-do-franchising": { title: "O Código do Franchising", description: "Livro de Rafael Cocolichio e Vitor Rosa: ciência, lei e lucro na escalabilidade de negócios no Brasil. Capa com barquinhos de papel feitos de páginas impressas. Eduardo fez a capa, a diagramação, as artes e as imagens; o texto não é dele." },
  "o-jogo-do-equity": { title: "O Jogo do Equity", description: "Livro de Mauricio Martins: \"Porque lucro é gorjeta e valuation é o prêmio real\". Capa com quatro ases com caveiras douradas. Eduardo fez a capa, a diagramação, as artes e as imagens; o texto não é dele." },
  "o-manifesto-do-arquiteto-do-equity": { title: "O Manifesto do Arquiteto do Equity", description: "Livro de Mauricio Martins. Capa tipográfica em preto e branco com uma gravata dourada formada pelos recortes das letras. Eduardo fez a capa, a diagramação, as artes e as imagens; o texto não é dele." },
  "o-ponto-cego": { title: "O Ponto Cego", description: "Livro 3 da trilogia iniciada em \"Empresa Nua\", de Carlos Eduardo Bampi: os riscos que ninguém esconde e ninguém vê, como auditoria, vieses e os limites da própria visão. Capa com uma pessoa de costas numa rua à noite. Eduardo fez a capa, a diagramação, as artes e as imagens; o texto não é dele." },
  "planejamento-tributario-o-mapa-basico-para-pmes": { title: "Planejamento Tributário: o mapa básico para PMEs", description: "Livro sobre planejamento tributário para PMEs. Capa com uma rosa dos ventos sobre um mapa-múndi em linhas brancas. Eduardo fez a capa, a diagramação, as artes e as imagens; o texto não é dele." },
  "revista-das-criancas": { title: "Revista das Crianças", description: "Revista infantil da Vem Pra Uno com o robô mascote da marca. Capa ilustrada com raios de sol, nuvens e pipas. Eduardo fez a capa, a diagramação, as artes e as imagens; o texto não é dele." },
  "revista-vem-pra-uno": { title: "Revista Vem Pra Uno", description: "4ª edição da revista da Vem Pra Uno. Capa com a foto de um carro da empresa com o mascote na janela. Eduardo fez a capa, a diagramação, as artes e as imagens; o texto não é dele." },
  "sangue-nas-veias": { title: "Sangue nas Veias", description: "Livro de Mauricio Martins de Souza Vas: o guia do CFO estratégico para fluxo de caixa. Capa com o título em vermelho e branco e uma pessoa caminhando num corredor de luz. Eduardo fez a capa, a diagramação, as artes e as imagens; o texto não é dele." },
  "valuation-como-ferramenta-de-gestao": { title: "Valuation como Ferramenta de Gestão", description: "Livro de Gabriel Fernandes Vieira: como ler o valor de uma empresa antes de vendê-la. Um manual prático para empresários, sócios e gestores de PMEs. Capa com uma chave de boca dourada. Eduardo fez a capa, a diagramação, as artes e as imagens; o texto não é dele." },
  "roupa-01": { title: "Camiseta G2P Tech branca", description: "Camiseta branca com o logo da G2P Tech no peito e as mangas com textura." },
  "roupa-02": { title: "Camiseta \"Programando o futuro\"", description: "Camiseta preta com a frase \"Programando o futuro\" na frente e o símbolo da G2P Tech grande nas costas." },
  "roupa-03": { title: "Camiseta Vispe amarela (serviços)", description: "Camiseta amarela com o logo da Vispe Capital em branco na frente e, nas costas, as palavras do dia a dia da empresa (equity, valuation, M&A, captação, growth…)." },
  "roupa-04": { title: "Camiseta Vispe amarela \"Together\"", description: "Camiseta amarela com o logo da Vispe Capital em branco na frente e, nas costas, a frase \"Alone we are good. Together we are unstoppable.\"" },
  "roupa-05": { title: "Camiseta Vispe amarela (serviços), logo preto", description: "Versão da camiseta amarela com o logo e as palavras das costas em preto." },
  "roupa-06": { title: "Camiseta Vispe amarela \"Together\", logo preto", description: "Versão da camiseta amarela com o logo e a frase \"Alone we are good. Together we are unstoppable.\" em preto." },
  "roupa-07": { title: "Moletom Vispe preto (serviços)", description: "Moletom preto com o logo da Vispe Capital no peito e as palavras do dia a dia da empresa nas costas." },
  "roupa-08": { title: "Moletom Vispe preto \"Together\"", description: "Moletom preto com o logo da Vispe Capital no peito e a frase \"Alone we are good. Together we are unstoppable.\" nas costas." },
  "roupa-09": { title: "Moletom Terceirão lilás", description: "Moletom canguru lilás de formatura do Terceirão, com o lettering na frente e detalhes nas mangas." },
  "roupa-10": { title: "Moletom Terceirão 2023 vinho", description: "Moletom canguru vinho de formatura do Terceirão 2023, com o número da turma na frente e o lettering nas costas." },
  "roupa-11": { title: "Moletom Vispe branco", description: "Moletom branco com o logo da Vispe Capital e uma colagem de imagens dentro do símbolo da marca, na frente." },
  "roupa-12": { title: "Moletom Vispe preto (símbolo em linha)", description: "Moletom preto com o logo da Vispe Capital no peito e o símbolo da marca desenhado em linha fina na frente e nas costas." },
  "roupa-13": { title: "Moletom \"Maior aceleradora de equity do país\"", description: "Moletom canguru preto com a assinatura Vispe na frente e a frase \"Maior aceleradora de equity do país\" nas costas." },
  "roupa-14": { title: "Camiseta Terceirão 2022 lilás", description: "Camiseta lilás de formatura do Terceirão 2022, com o nome da turma no peito e o lettering repetido nas costas." },
  "roupa-15": { title: "Camiseta Terceirão 2023 bege", description: "Camiseta bege de formatura do Terceirão 2023, com o número da turma na frente e o lettering vinho nas costas, combinando com o moletom." },
  "caneca-01": { title: "Caneca EquityTalks", description: "Caneca preta com o logo da Vispe Capital de um lado e o do EquityTalks, o podcast da empresa, do outro." },
  "caneca-02": { title: "Caneca Vispe Capital", description: "Caneca preta com o logo da Vispe Capital em branco." },
  "caneca-03": { title: "Caneca Golden Run", description: "Caneca do Golden Run, campanha de aceleração comercial da Vispe Capital: o nome repetido ao fundo, o logo da empresa e a frase \"A corrida continua\"." },
  "caneca-04": { title: "Caneca G2P Tech personalizada", description: "Caneca azul-marinho com o símbolo da G2P Tech e um nome personalizado." },
  "caneta-01": { title: "Caneta Vispe Capital preta", description: "Caneta preta com o logo da Vispe Capital em branco." },
  "caneta-02": { title: "Caneta Vispe Capital dourada", description: "Caneta dourada em degradê com o logo da Vispe Capital em preto." },
  "caneta-03": { title: "Caneta G2P Tech", description: "Caneta azul-marinho com o site da G2P Tech." },
  "copo-01": { title: "Copo G2P Tech branco", description: "Copo branco com o símbolo da G2P Tech dos dois lados." },
  "copo-02": { title: "Copo G2P Tech azul", description: "Copo azul com a assinatura da G2P Tech: símbolo e nome." },
  "copo-03": { title: "Copo Vispe Capital", description: "Copo preto com o logo da Vispe Capital, o símbolo grande em linha dourada e uma textura de símbolos embaixo." },
  "agenda-01": { title: "Agenda Vispe Capital", description: "Agenda preta com o logo da Vispe Capital sobre uma textura de símbolos da marca, e o site na contracapa." },
  "agenda-02": { title: "Agenda Vem Pra Uno", description: "Agenda com a foto da fachada da loja recortada em diagonal na capa, e o mascote, as redes e o endereço na contracapa." },
  "agenda-03": { title: "Agenda G2P Tech", description: "Agenda preta com a assinatura da G2P Tech na capa." },
  "rascunho-01": { title: "Fliperama Código Kid: medidas da frente", description: "Esboço da frente do fliperama, com as medidas de cada parte (letreiro, tela, painel de controles e base), usadas como base para a adesivação. O móvel não é do Eduardo; a adesivação, sim." },
  "rascunho-02": { title: "Fliperama Código Kid: medidas da lateral", description: "Esboço da lateral do fliperama, com as medidas usadas para a adesivação." },
  "rascunho-03": { title: "Fliperama Código Kid: montado", description: "O fliperama montado, antes da adesivação." },
  "rascunho-04": { title: "Fliperama Código Kid: adesivação", description: "O fliperama pronto, com a adesivação lilás e amarela da Código Kid: foguete, planetas e a frase \"Eu sou a revolução\"." },
  // Lote 1 (quadros, mural, adesivos): rascunho do Claude pela arte, revisado e
  // confirmado pelo Eduardo em 2026-12-11 (art-source/revisao/lote-1.csv).
  "quadro-01": { title: "Honre seus compromissos", description: "Quadro da série de pontos de cultura da Vispe Capital: um urso rugindo em tons dourados e a frase \"Se você ver alguém da Vispe lutando com um urso, reze pelo urso!\". Ponto de cultura: honre seus compromissos." },
  "quadro-02": { title: "Mais ação, menos glamour", description: "Quadro da série de pontos de cultura da Vispe Capital: retrato em colagem dourada de Robert Downey Jr. como Tony Stark, o Homem de Ferro (ator norte-americano que viveu o personagem nos filmes da Marvel), com a frase \"Você é um mecânico, não é? Devia construir alguma coisa\". Ponto de cultura: mais ação, menos glamour." },
  "quadro-03": { title: "Se for agregar, comunique-se livremente", description: "Quadro da série de pontos de cultura da Vispe Capital: retrato em colagem dourada de Silvio Santos (apresentador e empresário, fundador do SBT e do Grupo Silvio Santos), com a frase \"Se amanhã eu não tiver mais nada, ainda vou ter a minha voz\". Ponto de cultura: se for agregar, comunique-se livremente." },
  "quadro-04": { title: "A culpa é minha e a solução também", description: "Quadro da série de pontos de cultura da Vispe Capital: retrato em colagem dourada de Leonardo DiCaprio como Jordan Belfort em \"O Lobo de Wall Street\" (o ator interpreta o ex-corretor da bolsa cuja história inspirou o filme), com a frase \"O único obstáculo entre você e seu sucesso é a história que você conta pra não fazer o que precisa ser feito\". Ponto de cultura: a culpa é minha e a solução também." },
  "quadro-05": { title: "Sem intrigas e sem mi-mi-mi", description: "Quadro da série de pontos de cultura da Vispe Capital: retrato em colagem dourada de Mark Zuckerberg (cofundador e CEO da Meta, dona do Facebook, do Instagram e do WhatsApp), com a frase \"Eu estou aqui para criar algo para o longo prazo. Qualquer outra coisa é distração\". Ponto de cultura: sem intrigas e sem mi-mi-mi." },
  "quadro-06": { title: "Busque suas próprias oportunidades de melhoria", description: "Quadro da série de pontos de cultura da Vispe Capital: retrato em colagem dourada de Elon Musk (empresário à frente da Tesla e da SpaceX), com a frase \"Pense constantemente sobre como você pode fazer as coisas melhor e questione a si mesmo\". Ponto de cultura: busque suas próprias oportunidades de melhoria." },
  "quadro-07": { title: "Intraempreendedorismo", description: "Quadro da série de pontos de cultura da Vispe Capital: retrato em colagem dourada de Steve Jobs (cofundador e ex-CEO da Apple), com a frase \"Inovação é o que distingue um líder de um seguidor\". Ponto de cultura: intraempreendedorismo." },
  "quadro-08": { title: "Encare a verdade nua e crua", description: "Quadro da série de pontos de cultura da Vispe Capital: retrato em colagem dourada de Jeff Bezos (fundador da Amazon e da Blue Origin), com a frase \"Se você não quiser ser criticado, nunca faça nada\". Ponto de cultura: encare a verdade nua e crua." },
  "quadro-09": { title: "Sem fofocas", description: "Quadro da série de pontos de cultura da Vispe Capital: retrato em colagem dourada de Ben Horowitz (cofundador do fundo de venture capital Andreessen Horowitz, a16z, e autor de \"O Lado Difícil das Situações Difíceis\"), com a frase \"A cultura morre onde a fofoca nasce. Proteja a cultura\". Ponto de cultura: sem fofocas." },
  "quadro-10": { title: "Se for reclamar, já venha com a solução", description: "Quadro da série de pontos de cultura da Vispe Capital: retrato em colagem dourada de Sheryl Sandberg (ex-COO do Facebook, hoje Meta, e autora de \"Faça Acontecer\"), com a frase \"Reclamar me diz que existe um problema. Trazer a solução me diz que posso contar com você\". Ponto de cultura: se for reclamar, já venha com a solução." },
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
    ...(d.link ? { link: d.link } : {}),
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
  ? catalog.tatuagem.map((e) => fromCatalog(e, "other", "Tatuagem", "tatuagem"))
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
