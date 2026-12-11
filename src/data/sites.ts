import type { LocalizedText } from "@/types";

/**
 * Sites que o Eduardo desenhou e desenvolveu (monitor direito, navegador com
 * uma aba por site). As capturas vêm de art-source/pecas/sites ("01 Nome.png",
 * página inteira na largura de computador; import, seção "sites"); aqui ficam
 * o link, a plataforma e a situação de cada um, por slug ("site-" + nome do arquivo).
 * Só o que o Eduardo informou (2026-12-10).
 */

/** O que o Eduardo fez em cada site (pedido dele: destacar design, UI/UX e fotos). */
export const SITE_ROLES = ["Design", "UI/UX", "Fotos", "Desenvolvimento"] as const;

export const SITE_DESCRIPTION: LocalizedText = {
  pt: "Design, UI/UX, fotos e desenvolvimento do site.",
  en: "Website design, UI/UX, photography and development.",
};

export type SiteDetails = {
  url: string;
  /** Plataforma em que foi desenvolvido. */
  platform: LocalizedText;
  /** Situação da versão publicada (por que o link é o da Vercel, por exemplo). */
  note?: LocalizedText;
};

const NEXT: LocalizedText = { pt: "Next.js, React, TypeScript e Tailwind CSS", en: "Next.js, React, TypeScript and Tailwind CSS" };
const NEXT_DB: LocalizedText = { pt: "Next.js, React, TypeScript, Tailwind CSS e Supabase", en: "Next.js, React, TypeScript, Tailwind CSS and Supabase" };
const IN_REVIEW: LocalizedText = {
  pt: "Em fase de aprovação pelo cliente: o link é o da versão de homologação.",
  en: "Awaiting client approval: the link points to the staging version.",
};

export const SITES: Record<string, SiteDetails> = {
  "site-tecnomola": { url: "https://tecnomola.vercel.app/", platform: NEXT_DB, note: IN_REVIEW },
  "site-vispe-capital": {
    url: "https://vispe.vercel.app/",
    platform: NEXT_DB,
    note: {
      pt: "Versão entregue por mim. O site oficial recebeu ajustes posteriores da equipe interna da empresa.",
      en: "The version I delivered. The official site was later updated by the company's in-house team.",
    },
  },
  "site-judice": { url: "https://judice.vercel.app/", platform: NEXT, note: IN_REVIEW },
  "site-unidifranco": { url: "https://unidifranco.com.br/", platform: { pt: "WordPress e Elementor", en: "WordPress and Elementor" } },
};

/** Endereço curto, como na barra do navegador ("tecnomola.vercel.app"). */
export function siteAddress(url: string): string {
  return url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
}
