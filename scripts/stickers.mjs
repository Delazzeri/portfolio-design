// Adesivos: recorta uma folha de adesivos (fundo branco) em adesivos soltos,
// cada um com a borda branca de corte (die-cut) e fundo transparente.
// Usado por scripts/import-pieces.mjs.
import sharp from "sharp";

/** Ink = pixel que não é (quase) branco nem transparente. */
function inkMask(data, W, H) {
  const ink = new Uint8Array(W * H);
  for (let k = 0; k < W * H; k++) {
    const i = k * 4;
    if (data[i + 3] > 20 && Math.min(data[i], data[i + 1], data[i + 2]) < 225) ink[k] = 1;
  }
  return ink;
}

/** Dilatação por caixa (separável), raio R. */
function dilate(m, W, H, R) {
  const t = new Uint8Array(W * H);
  const o = new Uint8Array(W * H);
  for (let y = 0; y < H; y++) {
    let c = 0;
    for (let x = -R; x < W; x++) {
      if (x + R < W && m[y * W + x + R]) c++;
      if (x - R - 1 >= 0 && m[y * W + x - R - 1]) c--;
      if (x >= 0) t[y * W + x] = c > 0 ? 1 : 0;
    }
  }
  for (let x = 0; x < W; x++) {
    let c = 0;
    for (let y = -R; y < H; y++) {
      if (y + R < H && t[(y + R) * W + x]) c++;
      if (y - R - 1 >= 0 && t[(y - R - 1) * W + x]) c--;
      if (y >= 0) o[y * W + x] = c > 0 ? 1 : 0;
    }
  }
  return o;
}

/** Distância (chanfro 3-4, em px) até o pixel marcado mais próximo. */
function distance(m, W, H) {
  const INF = 1e9;
  const d = new Float32Array(W * H);
  for (let k = 0; k < W * H; k++) d[k] = m[k] ? 0 : INF;
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const k = y * W + x;
      if (x > 0) d[k] = Math.min(d[k], d[k - 1] + 3);
      if (y > 0) {
        d[k] = Math.min(d[k], d[k - W] + 3);
        if (x > 0) d[k] = Math.min(d[k], d[k - W - 1] + 4);
        if (x < W - 1) d[k] = Math.min(d[k], d[k - W + 1] + 4);
      }
    }
  for (let y = H - 1; y >= 0; y--)
    for (let x = W - 1; x >= 0; x--) {
      const k = y * W + x;
      if (x < W - 1) d[k] = Math.min(d[k], d[k + 1] + 3);
      if (y < H - 1) {
        d[k] = Math.min(d[k], d[k + W] + 3);
        if (x < W - 1) d[k] = Math.min(d[k], d[k + W + 1] + 4);
        if (x > 0) d[k] = Math.min(d[k], d[k + W - 1] + 4);
      }
    }
  for (let k = 0; k < W * H; k++) d[k] /= 3;
  return d;
}

/**
 * Separa os adesivos da folha (PNG/buffer, fundo branco).
 * @param {Buffer|string} input imagem da folha
 * @param {number} unit px por "unidade" (≈ largura da folha / 1178): ajusta os limiares à resolução
 * @returns {Promise<Buffer[]>} um PNG com alfa por adesivo, em ordem de leitura
 */
export async function splitStickerSheet(input, unit = 1) {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width;
  const H = info.height;
  const ink = inkMask(data, W, H);
  // Agrupa partes próximas (letras de uma palavra) num adesivo.
  const near = dilate(ink, W, H, Math.round(12 * unit));
  const lab = new Int32Array(W * H);
  const boxes = [];
  for (let k = 0; k < W * H; k++) {
    if (!near[k] || lab[k]) continue;
    const id = boxes.length + 1;
    const stack = [k];
    lab[k] = id;
    const b = { ids: [id], x0: W, y0: H, x1: 0, y1: 0 };
    while (stack.length) {
      const q = stack.pop();
      const x = q % W;
      const y = (q / W) | 0;
      if (x < b.x0) b.x0 = x;
      if (x > b.x1) b.x1 = x;
      if (y < b.y0) b.y0 = y;
      if (y > b.y1) b.y1 = y;
      for (const n of [q - 1, q + 1, q - W, q + W])
        if (n >= 0 && n < W * H && near[n] && !lab[n]) {
          lab[n] = id;
          stack.push(n);
        }
    }
    boxes.push(b);
  }
  // Junta grupos lado a lado na mesma linha (logotipo com letras espaçadas).
  for (let changed = true; changed; ) {
    changed = false;
    outer: for (const a of boxes)
      for (const b of boxes) {
        if (a === b) continue;
        const gap = b.x0 - a.x1;
        const overlap = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
        const minH = Math.min(a.y1 - a.y0, b.y1 - b.y0);
        // Ou caixas que se cobrem em mais da metade (símbolo cortado por um traço branco largo).
        const ox = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
        const area = (r) => (r.x1 - r.x0) * (r.y1 - r.y0);
        const covered = ox > 0 && overlap > 0 && ox * overlap >= 0.5 * Math.min(area(a), area(b));
        if (covered || (gap >= -6 * unit && gap < 16 * unit && overlap >= 0.8 * minH)) {
          a.ids.push(...b.ids);
          a.x0 = Math.min(a.x0, b.x0);
          a.y0 = Math.min(a.y0, b.y0);
          a.x1 = Math.max(a.x1, b.x1);
          a.y1 = Math.max(a.y1, b.y1);
          boxes.splice(boxes.indexOf(b), 1);
          changed = true;
          break outer;
        }
      }
  }
  // Ordem de leitura: por faixas de cima para baixo, da esquerda para a direita.
  const band = 120 * unit;
  boxes.sort((a, b) => Math.floor(a.y0 / band) - Math.floor(b.y0 / band) || a.x0 - b.x0);

  const border = Math.round(9 * unit);
  const out = [];
  for (const b of boxes) {
    const ids = new Set(b.ids);
    const pad = border + 2;
    const x0 = Math.max(0, b.x0 - pad);
    const y0 = Math.max(0, b.y0 - pad);
    const cw = Math.min(W, b.x1 + pad + 1) - x0;
    const chh = Math.min(H, b.y1 + pad + 1) - y0;
    const own = new Uint8Array(cw * chh);
    for (let y = 0; y < chh; y++)
      for (let x = 0; x < cw; x++) {
        const k = (y + y0) * W + (x + x0);
        if (ink[k] && ids.has(lab[k])) own[y * cw + x] = 1;
      }
    const dist = distance(own, cw, chh);
    // Fora = alcançável da borda sem passar pelo adesivo (buracos internos ficam opacos).
    const solid = new Uint8Array(cw * chh);
    for (let k = 0; k < cw * chh; k++) solid[k] = dist[k] <= border ? 1 : 0;
    const outside = new Uint8Array(cw * chh);
    const stack = [];
    for (let x = 0; x < cw; x++) stack.push(x, (chh - 1) * cw + x);
    for (let y = 0; y < chh; y++) stack.push(y * cw, y * cw + cw - 1);
    while (stack.length) {
      const q = stack.pop();
      if (outside[q] || solid[q]) continue;
      outside[q] = 1;
      const x = q % cw;
      if (x > 0) stack.push(q - 1);
      if (x < cw - 1) stack.push(q + 1);
      if (q >= cw) stack.push(q - cw);
      if (q < cw * (chh - 1)) stack.push(q + cw);
    }
    const px = Buffer.alloc(cw * chh * 4);
    for (let y = 0; y < chh; y++)
      for (let x = 0; x < cw; x++) {
        const k = y * cw + x;
        const i = ((y + y0) * W + (x + x0)) * 4;
        const o = k * 4;
        // Pixels de outro adesivo dentro da caixa viram branco (borda do corte).
        const foreign = ink[(y + y0) * W + (x + x0)] && !own[k];
        px[o] = foreign ? 255 : data[i];
        px[o + 1] = foreign ? 255 : data[i + 1];
        px[o + 2] = foreign ? 255 : data[i + 2];
        // Borda suave de 1 px.
        const a = outside[k] ? Math.max(0, Math.min(1, border + 1 - dist[k])) : 1;
        px[o + 3] = Math.round(a * 255);
      }
    out.push(await sharp(px, { raw: { width: cw, height: chh, channels: 4 } }).trim({ threshold: 0 }).png().toBuffer());
  }
  return out;
}
