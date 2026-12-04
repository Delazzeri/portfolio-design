// Máscara da capa da agenda (face de cima, em perspectiva) e os cantos dela,
// onde a capa escolhida é desenhada na cena.
// Uso: node scripts/measure-agenda.mjs art-source/room-empty.png public/scene/masks
// Imprime rect e quad (frações do rect) para colar em src/data/hotspots.ts.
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
const r3 = (v) => Math.round(v * 1000) / 1000;

const BOX = [1390, 1560, 1760, 1700];
const SEED = [1590, 1617];
const ref = px(...SEED);
// Capa cinza-escura: perto da cor da semente; o contorno é bem mais escuro e as páginas, claras.
const isCover = (x, y) => {
  const c = px(x, y);
  return Math.abs(c[0] - ref[0]) + Math.abs(c[1] - ref[1]) + Math.abs(c[2] - ref[2]) < 45;
};

const m = new Uint8Array(W * H);
const st = [SEED];
const pts = [];
while (st.length) {
  const [x, y] = st.pop();
  if (x < BOX[0] || y < BOX[1] || x >= BOX[2] || y >= BOX[3]) continue;
  const i = y * W + x;
  if (m[i] || !isCover(x, y)) continue;
  m[i] = 1;
  pts.push([x, y]);
  st.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
}
// Abertura morfológica (erode + dilata): remove pontas finas que vazam pelo contorno.
const R = 3;
const morph = (src, keep) => {
  const out = new Uint8Array(W * H);
  for (let y = BOX[1]; y < BOX[3]; y++)
    for (let x = BOX[0]; x < BOX[2]; x++) {
      let all = true;
      let any = false;
      for (let dy = -R; dy <= R; dy++)
        for (let dx = -R; dx <= R; dx++) {
          const v = src[(y + dy) * W + x + dx];
          all &&= v === 1;
          any ||= v === 1;
        }
      out[y * W + x] = (keep === "erode" ? all : any) ? 1 : 0;
    }
  return out;
};
const opened = morph(morph(m, "erode"), "dilate");
pts.length = 0;
for (let y = BOX[1]; y < BOX[3]; y++) for (let x = BOX[0]; x < BOX[2]; x++) if (opened[y * W + x] && m[y * W + x]) pts.push([x, y]);
// Retângulo girado: os cantos são os pontos extremos em cada direção.
const ext = (f) => pts.reduce((a, b) => (f(b) > f(a) ? b : a));
const left = ext((p) => -p[0] + p[1] * 0.001);
const top = ext((p) => -p[1] - p[0] * 0.001);
const right = ext((p) => p[0] - p[1] * 0.001);
const bottom = ext((p) => p[1] + p[0] * 0.001);
const xs = pts.map((p) => p[0]);
const ys = pts.map((p) => p[1]);
const x0 = Math.min(...xs);
const y0 = Math.min(...ys);
const w = Math.max(...xs) - x0 + 1;
const h = Math.max(...ys) - y0 + 1;
const rgba = Buffer.alloc(w * h * 4);
for (const [x, y] of pts) {
  const k = ((y - y0) * w + (x - x0)) * 4;
  rgba[k] = rgba[k + 1] = rgba[k + 2] = rgba[k + 3] = 255;
}
await sharp(rgba, { raw: { width: w, height: h, channels: 4 } }).png().toFile(`${outDir}/agenda.png`);
const f = ([x, y]) => [r3((x - x0) / w), r3((y - y0) / h)];
console.log(`agenda: ${pts.length} px`);
console.log("rect", JSON.stringify({ left: pct(x0, W), top: pct(y0, H), width: pct(w, W), height: pct(h, H) }));
// Ordem: canto de trás-esquerda (A), trás-direita (B), frente-esquerda (D, lado da espiral).
console.log("quad", JSON.stringify([f(left), f(top), f(right), f(bottom)]));
