/**
 * Cor principal de uma imagem: a cor mais frequente (agrupada em faixas), que
 * costuma ser o fundo do design. Usada para pintar a caneca e a agenda da
 * cena com o design escolhido.
 */

const cache = new Map<string, string>();
const SIZE = 48;

/** `key` identifica a imagem no cache (o endereço; numa ImageBitmap, que não tem, é obrigatório). */
export function dominantColor(img: HTMLImageElement | ImageBitmap, key = img instanceof HTMLImageElement ? img.currentSrc || img.src : ""): string {
  const hit = key ? cache.get(key) : undefined;
  if (hit) return hit;

  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return "#888888";
  ctx.drawImage(img, 0, 0, SIZE, SIZE);

  let data: Uint8ClampedArray;
  try {
    data = ctx.getImageData(0, 0, SIZE, SIZE).data;
  } catch {
    return "#888888"; // imagem de outra origem sem CORS
  }

  // Faixas de 16 níveis por canal; guarda soma para tirar a média da faixa vencedora.
  const buckets = new Map<number, { n: number; r: number; g: number; b: number }>();
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const k = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const bucket = buckets.get(k) ?? { n: 0, r: 0, g: 0, b: 0 };
    bucket.n++;
    bucket.r += r;
    bucket.g += g;
    bucket.b += b;
    buckets.set(k, bucket);
  }
  let best: { n: number; r: number; g: number; b: number } | null = null;
  for (const bucket of buckets.values()) if (!best || bucket.n > best.n) best = bucket;
  const hex = best
    ? `#${[best.r, best.g, best.b].map((v) => Math.round(v / best.n).toString(16).padStart(2, "0")).join("")}`
    : "#888888";
  if (key) cache.set(key, hex);
  return hex;
}
