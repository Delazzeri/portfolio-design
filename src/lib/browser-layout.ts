import type { Piece } from "@/types";

/** Cores do navegador fictício (projetos em andamento, `WipViews`). */
export const BROWSER_COLORS = {
  page: "#ffffff",
  /** Fundo atrás de livros e galerias. */
  workspace: "#1b1e24",
} as const;

/** Como um projeto em andamento aparece na aba (ver `PieceWip.view`). */
export function wipView(piece: Piece): "page" | "book" | "gallery" {
  if (piece.wip?.view) return piece.wip.view;
  const first = piece.images[0];
  if (first && first.height > first.width * 1.8) return "page";
  return piece.category === "editorial" ? "book" : "gallery";
}
