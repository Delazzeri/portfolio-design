// Cantos de uma área da cena (máscara PNG com alfa), para encaixar uma imagem
// na perspectiva (ex.: a peça preenchendo o quadro inteiro).
// Uso: node scripts/measure-quad.mjs public/scene/masks/frame-a.png
// Imprime [cima-esq, cima-dir, baixo-dir, baixo-esq] em fração da máscara,
// para colar em src/data/hotspots.ts (art.quad).
import sharp from "sharp";

const [maskPath] = process.argv.slice(2);
const { data, info } = await sharp(maskPath).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width;
const H = info.height;
const pts = [];
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (data[(y * W + x) * 4 + 3] > 127) pts.push([x, y]);
// Para um quadrilátero quase retangular, cada canto é o extremo de x±y.
const ext = (f) => pts.reduce((a, b) => (f(b) > f(a) ? b : a));
const tl = ext(([x, y]) => -x - y);
const tr = ext(([x, y]) => x - y);
const br = ext(([x, y]) => x + y);
const bl = ext(([x, y]) => -x + y);
const r3 = (v) => Math.round(v * 1000) / 1000;
const f = ([x, y]) => [r3(x / (W - 1)), r3(y / (H - 1))];
console.log(`${W}×${H}`, JSON.stringify([tl, tr, br, bl].map(f)));
