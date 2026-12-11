import type { LocalizedText } from "@/types";

/**
 * Televisão da parede: um vídeo do YouTube passando sem som, em loop.
 * Clicar na TV dá zoom e mostra o título, a descrição e o botão "Ver no YouTube".
 *
 * Para trocar o vídeo, cole o link em `url` (aceita youtube.com/watch?v=…,
 * youtu.be/…, /shorts/…, /embed/… ou só o código do vídeo). Vazio = a TV mostra
 * "Vídeo em breve".
 */
export const tv: { url: string; title: LocalizedText; description?: LocalizedText } = {
  url: "https://www.youtube.com/watch?v=C3egR831630",
  // Título do próprio vídeo no YouTube (canal Vispe).
  title: { pt: "Como escalar no modelo de franquias sem quebrar a operação, com Max Satiro | EquityTalks 030" },
  description: { pt: "EquityTalks, o podcast da Vispe Capital." },
};

/** Código do vídeo a partir do link (ou null se não reconhecer). */
export function youtubeId(url: string): string | null {
  const s = url.trim();
  if (/^[\w-]{11}$/.test(s)) return s;
  const m = s.match(/(?:youtu\.be\/|[?&]v=|\/(?:shorts|embed|live)\/)([\w-]{11})/);
  return m ? m[1] : null;
}

export const tvVideoId = youtubeId(tv.url);
export const tvWatchUrl = tvVideoId ? `https://www.youtube.com/watch?v=${tvVideoId}` : null;
