/**
 * Contato do Eduardo (monitor secundário).
 *
 * E-mail e WhatsApp ficam em pedaços e só são montados no navegador, quando a
 * tela de contato abre: não aparecem inteiros no HTML (reduz spam de robôs
 * que leem a página; não é infalível).
 */

export const contactProfile = {
  name: "Eduardo Delazeri",
  role: "Designer gráfico e desenvolvedor web",
  /** Resumo do LinkedIn (copiado do PDF do perfil, 2026-12-11). */
  linkedinBio:
    "Desenvolvedor Front-End com atuação freelancer em sites institucionais, aplicações web e interfaces de produto. Desenvolvo com React, TypeScript e Tailwind CSS, integro back-end com Supabase e APIs e levo o design criado no Figma e no pacote Adobe para o código com fidelidade e responsividade.",
  /** Texto do Instagram (perfil de projetos). */
  /** Ferramentas (as da bio do LinkedIn): pôster "Ferramentas" na parede e assistente. */
  tools: ["Figma", "Photoshop", "Illustrator", "InDesign", "Premiere Pro", "After Effects"],
  instagramBio: "Meus projetos de design, web e programação, do conceito ao resultado final.",
  /** Fotos de perfil (quadradas). */
  photos: {
    linkedin: "/contact/linkedin.webp",
    instagram: "/contact/instagram.webp",
  },
};

const EMAIL_PARTS = ["dudu.delazeri", "hotmail.com"] as const;
/** País + DDD + número. */
const PHONE_PARTS = ["55", "51", "98201", "8358"] as const;

/** Aberta de propósito: serve para propor um projeto ou uma vaga. */
export const WHATSAPP_MESSAGE = "Oi, Eduardo! Vi seu portfólio e gostaria de conversar.";
export const EMAIL_SUBJECT = "Contato pelo portfólio";

export function contactEmail(): string {
  return EMAIL_PARTS.join("@");
}

export function contactPhoneDisplay(): string {
  const [, ddd, a, b] = PHONE_PARTS;
  return `(${ddd}) ${a}-${b}`;
}

export function whatsappHref(): string {
  return `https://wa.me/${PHONE_PARTS.join("")}?text=${encodeURIComponent(WHATSAPP_MESSAGE)}`;
}

export function emailHref(): string {
  return `mailto:${contactEmail()}?subject=${encodeURIComponent(EMAIL_SUBJECT)}`;
}

export const LINKEDIN_URL = "https://www.linkedin.com/in/eduardodelazeri/";
/** Instagram de projetos. */
export const INSTAGRAM_URL: string | null = "https://www.instagram.com/delazeri.io/";
