/**
 * Sobre o Eduardo: a base que a assistente (caixa de som da mesa) usa para
 * responder. Ela responde SÓ com o que estiver aqui e em `contact.ts`; o que
 * ficar vazio (null ou lista vazia), ela diz que não sabe e indica o contato.
 *
 * PREENCHER: tudo abaixo está vazio de propósito (não inventar).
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
  location: null,
  summary: null,
  experience: [],
  education: [],
  services: [],
  extraTools: [],
  availableForWork: true,
  availability: null,
  languages: [],
  interests: [],
  faq: [],
};
