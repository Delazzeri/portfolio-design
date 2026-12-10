/**
 * Sites que o Eduardo desenhou e desenvolveu (monitor direito, navegador com
 * uma aba por site). As capturas vêm de art-source/pecas/sites ("01 Nome.png",
 * página inteira na largura de computador; import, seção "sites"); aqui ficam
 * o link e o que ele fez, por slug ("site-" + nome do arquivo).
 */

/** O que o Eduardo fez em cada site (pedido dele: destacar design, UI/UX e fotos). */
export const SITE_ROLES = ["Design", "UI/UX", "Fotos", "Desenvolvimento"] as const;

export const SITE_DESCRIPTION = {
  pt: "Site criado do zero: design, UI/UX e fotos, além do desenvolvimento.",
  en: "Website built from scratch: design, UI/UX and photography, plus development.",
};

export const SITE_LINKS: Record<string, string> = {
  "site-tecnomola": "https://tecnomola.vercel.app/",
  "site-vispe-capital": "https://vispe.vercel.app/",
  "site-judice": "https://judice.vercel.app/",
  "site-unidifranco": "https://unidifranco.com.br/",
};

/** Endereço curto, como na barra do navegador ("tecnomola.vercel.app"). */
export function siteAddress(url: string): string {
  return url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
}
