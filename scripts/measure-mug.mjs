// Caneca inteira (corpo, boca, base e alça): máscara e pixels originais,
// recoloridos na cena com a cor principal do estilo escolhido. Ficam de fora
// só o contorno escuro, o café e a mesa que aparece no vão da alça.
// Uso: node scripts/measure-mug.mjs art-source/room-empty.png public/scene/masks
// Imprime o rect (%) para colar em src/data/hotspots.ts (caneca → art.rect).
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

// Silhueta da caneca (medida na arte): corpo com a boca e a base, e a alça.
const BOXES = [
  [1372, 1396, 1510, 1590], // corpo, boca e base
  [1506, 1444, 1556, 1545], // alça
];
// Cerâmica: clara e pouco saturada (exclui contorno, café, sombras e a madeira da mesa).
const isCeramic = (x, y) => {
  const [r, g, b] = px(x, y);
  return r + g + b > 330 && Math.max(r, g, b) - Math.min(r, g, b) < 85;
};
const inBoxes = (x, y) => BOXES.some(([a, b, c, d]) => x >= a && y >= b && x < c && y < d);

// Preenche a partir de sementes em cada parte (as partes são separadas por
// linhas escuras do desenho, então cada uma precisa da sua semente).
const SEEDS = [
  [1440, 1500], // corpo
  [1440, 1432], // boca (frente)
  [1440, 1406], // boca (trás)
  [1440, 1578], // base
  [1522, 1455], // alça (cima)
  [1539, 1490], // alça (lado)
  [1522, 1525], // alça (baixo)
];
const m = new Uint8Array(W * H);
let bb = [Infinity, Infinity, -Infinity, -Infinity];
for (const seed of SEEDS) {
  const st = [seed];
  while (st.length) {
    const [x, y] = st.pop();
    if (!inBoxes(x, y)) continue;
    const i = y * W + x;
    if (m[i] || !isCeramic(x, y)) continue;
    m[i] = 1;
    bb = [Math.min(bb[0], x), Math.min(bb[1], y), Math.max(bb[2], x), Math.max(bb[3], y)];
    st.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
}
// Corpo é convexo: preenche cada linha dele de ponta a ponta (fecha falhas no
// brilho creme). Só nas linhas do corpo — na boca isso pintaria o café.
const BODY_Y = [1446, 1572];
const BODY_X = [1372, 1508];
for (let y = BODY_Y[0]; y < BODY_Y[1]; y++) {
  let first = -1;
  let last = -1;
  for (let x = BODY_X[0]; x < BODY_X[1]; x++)
    if (m[y * W + x]) {
      if (first < 0) first = x;
      last = x;
    }
  for (let x = first; first >= 0 && x <= last; x++) m[y * W + x] = 1;
}

// Saídas: máscara (mug.png) e pixels originais (mug-base.png), que a cena
// recolore mantendo o brilho de cada pixel.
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
await sharp(mask, { raw: { width: w, height: h, channels: 4 } }).png().toFile(`${outDir}/mug.png`);
await sharp(base, { raw: { width: w, height: h, channels: 4 } }).png().toFile(`${outDir}/mug-base.png`);
console.log(`mug: ${on} px`, JSON.stringify({ left: pct(x0, W), top: pct(y0, H), width: pct(w, W), height: pct(h, H) }));
