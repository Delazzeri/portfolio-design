// Área interna inteira de um quadro (até a moldura escura), para a peça
// preencher o quadro todo, na perspectiva. Gera a máscara e imprime rect e quad.
// Uso: node scripts/measure-frame-fill.mjs art-source/room-empty.png public/scene/masks frame-a-fill 1000 390 835 140 1180 650
//      (nome da saída, semente x y, caixa x0 y0 x1 y1 — em px da arte 4128)
import sharp from "sharp";

const [src, outDir, name, ...nums] = process.argv.slice(2);
const [sx, sy, bx0, by0, bx1, by1] = nums.map(Number);
const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width;
const H = info.height;
const pct = (v, t) => Math.round((v / t) * 100000) / 1000;
// Interior claro (papel e as sombras dele); a moldura é bem escura.
const isInside = (x, y) => {
  const i = (y * W + x) * 3;
  return data[i] + data[i + 1] + data[i + 2] > 330;
};
const m = new Uint8Array(W * H);
const pts = [];
const st = [[sx, sy]];
while (st.length) {
  const [x, y] = st.pop();
  if (x < bx0 || y < by0 || x >= bx1 || y >= by1) continue;
  const i = y * W + x;
  if (m[i] || !isInside(x, y)) continue;
  m[i] = 1;
  pts.push([x, y]);
  st.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
}
let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
for (const [x, y] of pts) {
  x0 = Math.min(x0, x);
  y0 = Math.min(y0, y);
  x1 = Math.max(x1, x);
  y1 = Math.max(y1, y);
}
const w = x1 - x0 + 1;
const h = y1 - y0 + 1;
const rgba = Buffer.alloc(w * h * 4);
for (const [x, y] of pts) {
  const k = ((y - y0) * w + (x - x0)) * 4;
  rgba[k] = rgba[k + 1] = rgba[k + 2] = rgba[k + 3] = 255;
}
await sharp(rgba, { raw: { width: w, height: h, channels: 4 } }).png().toFile(`${outDir}/${name}.png`);
const ext = (f) => pts.reduce((a, b) => (f(b) > f(a) ? b : a));
const r3 = (v) => Math.round(v * 1000) / 1000;
const f = ([x, y]) => [r3((x - x0) / (w - 1)), r3((y - y0) / (h - 1))];
const quad = [ext(([x, y]) => -x - y), ext(([x, y]) => x - y), ext(([x, y]) => x + y), ext(([x, y]) => -x + y)].map(f);
console.log("rect", JSON.stringify({ left: pct(x0, W), top: pct(y0, H), width: pct(w, W), height: pct(h, H) }));
console.log("quad", JSON.stringify(quad));
