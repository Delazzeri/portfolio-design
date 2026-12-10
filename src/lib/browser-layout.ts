import type { Piece } from "@/types";

/**
 * Navegador fictício: sites do monitor direito (`SitesView` e a miniatura no
 * `SlotArt`, que dividem esta geometria, em FRAÇÕES da tela 0–1) e projetos em
 * andamento (`WipViews`).
 */
export const BROWSER_COLORS = {
  tabStrip: "#15171c",
  tab: "#22262e",
  tabActive: "#2f343e",
  toolbar: "#2f343e",
  address: "#181a20",
  page: "#ffffff",
  /** Fundo atrás de livros e galerias. */
  workspace: "#1b1e24",
} as const;

/** Altura da faixa de abas e da barra de endereço. */
export const TAB_H = 0.075;
export const BAR_H = 0.075;

/** Cor do "ícone" de cada aba. */
export const FAVICON_COLORS = ["#e8b54a", "#c8433f", "#4fb3a9", "#6d8fe8", "#b46ad6"] as const;

/** Como um projeto em andamento aparece na aba (ver `PieceWip.view`). */
export function wipView(piece: Piece): "page" | "book" | "gallery" {
  if (piece.wip?.view) return piece.wip.view;
  const first = piece.images[0];
  if (first && first.height > first.width * 1.8) return "page";
  return piece.category === "editorial" ? "book" : "gallery";
}
