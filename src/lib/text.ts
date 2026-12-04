import type { LocalizedText, PieceCategory } from "@/types";

export type Locale = "pt" | "en";

/** Resolve um texto localizado, caindo para pt quando a tradução não existe. */
export function t(text: LocalizedText, locale: Locale = "pt"): string {
  return text[locale] ?? text.pt;
}

export const categoryLabels: Record<PieceCategory, LocalizedText> = {
  poster: { pt: "Cartaz", en: "Poster" },
  editorial: { pt: "Editorial", en: "Editorial" },
  branding: { pt: "Identidade visual", en: "Branding" },
  ui: { pt: "Interface", en: "UI" },
  social: { pt: "Redes sociais", en: "Social media" },
  process: { pt: "Processo", en: "Process" },
  other: { pt: "Outros", en: "Other" },
};
