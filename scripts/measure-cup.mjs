// Copo d'água da mesa (ao lado da luminária): máscara e pixels originais,
// recoloridos na cena com a cor principal do modelo escolhido (como a caneca).
// Fica de fora só o contorno escuro do desenho.
// Uso: node scripts/measure-cup.mjs art-source/room-empty.png public/scene/masks
// Imprime o rect (%) para colar em src/data/hotspots.ts (copo → art.rect).
import sharp from "sharp";

const [src, outDir] = process.argv.slice(2);
const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width;
const H = info.height;
const px = (x, y) => {
  const i = (y * W + x) * 3;
  return [data[i], data[i + 1], data[i + 2]];
};
const pct = (v, t) => Math.round((v / t) * 100000) / 1000;

// Caixa do copo, medida na arte (do aro à base).
const [X0, Y0, X1, Y1] = [3406, 1270, 3526, 1452];
// Plástico e água: claros e pouco saturados (a parede é mais escura, a mesa é laranja).
const isGlass = (x, y) => {
  const [r, g, b] = px(x, y);
  return r + g + b >= 335 && Math.max(r, g, b) - Math.min(r, g, b) < 60;
};

// O copo é convexo em cada linha: do primeiro ao último pixel de plástico,
// incluindo as linhas escuras de dentro do desenho (reflexos, nível da água).
const m = new Uint8Array(W * H);
let bb = [Infinity, Infinity, -Infinity, -Infinity];
/** Primeiro e último pixel do copo em cada linha. */
const rows = new Map();
for (let y = Y0; y < Y1; y++) {
  // Começo e fim: 3 pixels de plástico seguidos (um pixel claro solto da
  // parede ou da mesa não conta).
  const run3 = (x) => isGlass(x, y) && isGlass(x + 1, y) && isGlass(x + 2, y);
  let first = -1;
  let last = -1;
  let count = 0;
  for (let x = X0; x < X1 - 2; x++) {
    if (isGlass(x, y)) count++;
    if (!run3(x)) continue;
    if (first < 0) first = x;
    last = x + 2;
  }
  // Linhas com pouco plástico são o contorno de cima/baixo: ficam de fora.
  if (first < 0 || last - first < 20 || count < (last - first) / 2) continue;
  rows.set(y, [first, last]);
}
// Bordas suavizadas pela mediana das 5 linhas medidas mais próximas: some com tracinhos de uma linha
// só (contorno puxado por um pixel claro de fora) e preenche linhas que ficaram
// de fora (a linha escura dentro do aro), mantendo o degrau do aro.
const ys = [...rows.keys()];
const median = (v) => v.sort((p, q) => p - q)[v.length >> 1];
for (let y = Math.min(...ys); y <= Math.max(...ys); y++) {
  const near = [...ys].sort((p, q) => Math.abs(p - y) - Math.abs(q - y)).slice(0, 5).map((k) => rows.get(k));
  const first = median(near.map((r) => r[0]));
  const last = median(near.map((r) => r[1]));
  for (let x = first; x <= last; x++) m[y * W + x] = 1;
  bb = [Math.min(bb[0], first), Math.min(bb[1], y), Math.max(bb[2], last), Math.max(bb[3], y)];
}

const [x0, y0] = [bb[0], bb[1]];
const w = bb[2] - x0 + 1;
const h = bb[3] - y0 + 1;
const mask = Buffer.alloc(w * h * 4);
const base = Buffer.alloc(w * h * 4);
let on = 0;
for (let y = 0; y < h; y++)
  for (let x = 0; x < w; x++) {
    const k = (y * w + x) * 4;
    mask[k] = mask[k + 1] = mask[k + 2] = 255;
    if (!m[(y + y0) * W + x + x0]) continue;
    mask[k + 3] = 255;
    const [r, g, b] = px(x + x0, y + y0);
    base[k] = r;
    base[k + 1] = g;
    base[k + 2] = b;
    base[k + 3] = 255;
    on++;
  }
await sharp(mask, { raw: { width: w, height: h, channels: 4 } }).png().toFile(`${outDir}/cup.png`);
await sharp(base, { raw: { width: w, height: h, channels: 4 } }).png().toFile(`${outDir}/cup-base.png`);
console.log(`cup: ${on} px`, JSON.stringify({ left: pct(x0, W), top: pct(y0, H), width: pct(w, W), height: pct(h, H) }));
