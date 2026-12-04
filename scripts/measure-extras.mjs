// Máscaras dos detalhes interativos: vidro da janela (sem a luminária na
// frente) e luzes dos prédios à noite.
// Uso: node scripts/measure-extras.mjs art-source/room-empty.png public/scene/masks [preview-dir]
// Imprime os rects (%) para colar em src/data/scene-extras.ts.
import sharp from "sharp";

const [src, outDir, previewDir] = process.argv.slice(2);
const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width;
const H = info.height;
const px = (x, y) => {
  const i = (y * W + x) * 3;
  return [data[i], data[i + 1], data[i + 2]];
};
const dist = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
const pct = (v, t) => Math.round((v / t) * 10000) / 100;
const rectPct = ([x0, y0, x1, y1]) => ({ left: pct(x0, W), top: pct(y0, H), width: pct(x1 - x0, W), height: pct(y1 - y0, H) });

async function saveMask(name, box, test) {
  const [x0, y0, x1, y1] = box;
  const w = x1 - x0;
  const h = y1 - y0;
  const rgba = Buffer.alloc(w * h * 4);
  let on = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const k = (y * w + x) * 4;
      rgba[k] = rgba[k + 1] = rgba[k + 2] = 255;
      if (test(x + x0, y + y0)) { rgba[k + 3] = 255; on++; }
    }
  await sharp(rgba, { raw: { width: w, height: h, channels: 4 } }).png({ palette: true, colours: 2, compressionLevel: 9 }).toFile(`${outDir}/${name}.png`);
  if (previewDir) {
    const base = await sharp(src).extract({ left: x0, top: y0, width: w, height: h }).removeAlpha().raw().toBuffer();
    const out = Buffer.alloc(w * h * 3);
    for (let i = 0; i < w * h; i++) for (let c = 0; c < 3; c++) out[i * 3 + c] = rgba[i * 4 + 3] ? base[i * 3 + c] : Math.round(base[i * 3 + c] * 0.25);
    await sharp(out, { raw: { width: w, height: h, channels: 3 } }).png().toFile(`${previewDir}/m-${name}.png`);
  }
  return on;
}

// ── Luminária: flood fill a partir da cúpula, do braço e da base ──────────
const LAMP_BOX = [3080, 840, 3390, 1400];
const lamp = new Uint8Array(W * H);
for (const seed of [[3230, 905], [3170, 1000], [3330, 1150], [3300, 1300], [3330, 1370]]) {
  const stack = [seed];
  const seedC = px(seed[0], seed[1]);
  while (stack.length) {
    const [x, y] = stack.pop();
    if (x < LAMP_BOX[0] || x > LAMP_BOX[2] || y < LAMP_BOX[1] || y > LAMP_BOX[3]) continue;
    const i = y * W + x;
    if (lamp[i]) continue;
    const c = px(x, y);
    if (dist(c, seedC) > 150) continue;
    lamp[i] = 1;
    for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]])
      if (dist(px(nx, ny), c) < 45) stack.push([nx, ny]);
  }
}
// Dilata 4px (contorno escuro) — e fecha buracos pequenos.
const lampGrown = new Uint8Array(lamp);
for (let y = LAMP_BOX[1]; y <= LAMP_BOX[3]; y++)
  for (let x = LAMP_BOX[0]; x <= LAMP_BOX[2]; x++) {
    if (!lamp[y * W + x]) continue;
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) lampGrown[(y + dy) * W + x + dx] = 1;
  }

// ── Vidro da janela: dois painéis, menos a luminária ─────────────────────
const PANES = [
  [3186, 236, 3540, 1058],
  [3602, 206, 3912, 1064],
];
const WINDOW_BOX = [3186, 206, 3912, 1064];
const inPane = (x, y) => PANES.some(([a, b, c, d]) => x >= a && x < c && y >= b && y < d);
await saveMask("window", WINDOW_BOX, (x, y) => inPane(x, y) && !lampGrown[y * W + x]);

// ── Luzes dos prédios: janelinhas = pontos mais claros que a fachada ─────
// em volta (contraste local), abaixo do horizonte. Só ~2/3 acendem.
const LUM = new Float32Array(W * H);
for (let y = WINDOW_BOX[1] - 20; y < WINDOW_BOX[3] + 20; y++)
  for (let x = WINDOW_BOX[0] - 20; x < WINDOW_BOX[2] + 20; x++) {
    const [r, g, b] = px(x, y);
    LUM[y * W + x] = (r + g + b) / 3;
  }
const R = 14;
const localMean = (x, y) => {
  let s = 0, n = 0;
  for (let dy = -R; dy <= R; dy += 2) for (let dx = -R; dx <= R; dx += 2) { s += LUM[(y + dy) * W + x + dx]; n++; }
  return s / n;
};
const isWinPx = (x, y) => {
  const [r, g, b] = px(x, y);
  return r >= b - 4 && r >= g - 4 && LUM[y * W + x] - localMean(x, y) > 9;
};
const lit = (x, y) => {
  const cell = Math.floor(x / 26) * 7 + Math.floor(y / 30) * 13;
  return cell % 3 !== 0;
};
// Mantém só blocos do tamanho de uma janelinha (descarta fachadas claras).
const cand = (x, y) => y > 560 && y < 950 && inPane(x, y) && !lampGrown[y * W + x] && isWinPx(x, y);
const lights = new Uint8Array(W * H);
{
  const seenL = new Uint8Array(W * H);
  for (let y = WINDOW_BOX[1]; y < WINDOW_BOX[3]; y++)
    for (let x = WINDOW_BOX[0]; x < WINDOW_BOX[2]; x++) {
      const i0 = y * W + x;
      if (seenL[i0] || !cand(x, y)) continue;
      const pixels = [];
      let minX = x, maxX = x, minY = y, maxY = y;
      const st = [[x, y]];
      seenL[i0] = 1;
      while (st.length) {
        const [cx, cy] = st.pop();
        pixels.push(cy * W + cx);
        minX = Math.min(minX, cx); maxX = Math.max(maxX, cx); minY = Math.min(minY, cy); maxY = Math.max(maxY, cy);
        for (const [nx, ny] of [[cx - 1, cy], [cx + 1, cy], [cx, cy - 1], [cx, cy + 1]]) {
          const j = ny * W + nx;
          if (!seenL[j] && cand(nx, ny)) { seenL[j] = 1; st.push([nx, ny]); }
        }
      }
      const bw = maxX - minX + 1, bh = maxY - minY + 1;
      if (pixels.length >= 25 && bw <= 30 && bh <= 36 && bw >= 5 && bh >= 6 && lit(minX, minY))
        // Janela = retângulo: acende o bloco inteiro (não só o contorno detectado).
        for (let yy = minY; yy <= maxY; yy++) for (let xx = minX; xx <= maxX; xx++) if (inPane(xx, yy) && !lampGrown[yy * W + xx]) lights[yy * W + xx] = 1;
    }
}
await saveMask("city-lights", WINDOW_BOX, (x, y) => Boolean(lights[y * W + x]));

console.log(JSON.stringify({
  window: rectPct(WINDOW_BOX),
}, null, 1));

