/**
 * Sobre o Eduardo: a base que a assistente (caixa de som da mesa) usa para
 * responder. Ela responde SÓ com o que estiver aqui e em `contact.ts`; o que
 * ficar vazio (null ou lista vazia), ela diz que não sabe e indica o contato.
 *
 * Preenchido em 2026-12-11 com o PDF do LinkedIn do Eduardo (idiomas: ele informou).
 * O que estiver vazio continua vazio de propósito (não inventar).
 * Escreva em frases curtas, em pt-BR.
 */
export type AboutInfo = {
  /** Cidade / estado onde mora (ex.: "Porto Alegre, RS"). */
  location: string | null;
  /** Resumo em 2–3 frases: quem é, o que faz, o que gosta de fazer. */
  summary: string | null;
  /** Experiência: um item por trabalho (ex.: "2022–hoje: designer na Agência X — identidade e social"). */
  experience: string[];
  /** Formação e cursos (ex.: "Design Gráfico — Universidade X, 2021"). */
  education: string[];
  /** O que oferece (ex.: "identidade visual", "sites e landing pages", "diagramação"). */
  services: string[];
  /** Ferramentas além das da bio do LinkedIn (ex.: "Blender", "After Effects"). */
  extraTools: string[];
  /** Placa na parede: true = "Disponível para projetos e vagas"; false = "Agenda cheia". */
  availableForWork: boolean;
  /** Disponibilidade em detalhe (ex.: "Aberto a vagas CLT/PJ e freelas", "Remoto ou híbrido em POA"). */
  availability: string | null;
  /** Idiomas (ex.: "Português nativo", "Inglês intermediário"). */
  languages: string[];
  /** Interesses e curiosidades que pode contar (ex.: "programação", "pixel art"). */
  interests: string[];
  /** Perguntas e respostas prontas (o que costumam perguntar). */
  faq: { question: string; answer: string }[];
};

export const about: AboutInfo = {
  location: "Porto Alegre, RS",
  summary:
    "Designer gráfico e desenvolvedor web. Desde 2025 cuido do marketing, da identidade visual e do site da Vispe Capital, e faço projetos freelance de marca e de sites institucionais. Levo o design criado no Figma e no pacote Adobe para o código, com React, TypeScript e Tailwind CSS.",
  experience: [
    "2025–hoje: designer gráfico na Vispe Capital (Gravataí/RS). Responsável pelo marketing, por toda a identidade visual e pela comunicação digital: conteúdo para Instagram, Facebook e LinkedIn, edição de vídeos para YouTube e podcasts, materiais institucionais e peças de campanha.",
    "2025–hoje: desenvolvedor web na Vispe Capital. O novo site institucional, da concepção à implementação, com foco em design, performance e SEO; conteúdo atualizado por planilhas e um painel administrativo para a equipe (React, TypeScript, Tailwind CSS, Supabase e Node.js).",
    "2026 (mai–nov): designer de marca freelance na Spot U. Identidade visual, logotipo, tom de voz e presença da marca nas redes sociais.",
    "2026 (jul–set): desenvolvedor web freelance na Tecnomola Indústria de Molas. Redesenho do site institucional (UI/UX), blog com Supabase e a API do Gemini para otimizar o SEO, e painel de administração das publicações.",
    "2026 (jun–set): desenvolvedor front-end freelance na Judice. Repaginação do front-end de um site integrado ao sistema da empresa (React, TypeScript e Tailwind CSS).",
    "2026 (mai–ago): desenvolvedor web freelance na UniDiFranco. Site institucional em WordPress e Elementor, com layouts responsivos.",
  ],
  education: ["Ciência da Computação (bacharelado), Centro Universitário Cesuca, 2024–2028 (em andamento)."],
  services: [
    "Identidade visual e construção de marca",
    "Conteúdo e peças para redes sociais",
    "Livros, revistas e materiais institucionais",
    "Edição de vídeo para YouTube e podcasts",
    "Sites institucionais, do design no Figma ao código",
  ],
  extraTools: ["React", "TypeScript", "Tailwind CSS", "Node.js", "Supabase", "WordPress", "Elementor"],
  availableForWork: true,
  availability: null,
  languages: ["Português (nativo)", "Inglês (intermediário)"],
  interests: [],
  faq: [],
};
