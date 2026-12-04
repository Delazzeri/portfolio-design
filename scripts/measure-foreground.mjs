// Máscara da pessoa na frente do monitor direito (cabeça, pescoço, camiseta),
// usada para desenhá-la desfocada em primeiro plano no zoom da tela.
// Uso: node scripts/measure-foreground.mjs art-source/room-empty.png public/scene/masks
// Imprime o rect (%) para colar em src/data/hotspots.ts (art.foreground).
//
// Alfa: ~45% sobre a tela (o projeto aparece através da cabeça desfocada) e
// 100% abaixo dela (a camiseta cobre a moldura). Bordas suavizadas.
import sharp from "sharp";

const [src, outDir] = process.argv.slice(2);
const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width;
const H = info.height;
const px = (x, y) => {
  const i = (y * W + x) * 3;
  return [data[i], data[i + 1], data[i + 2]];
};
const dist = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
const pct = (v, t) => Math.round((v / t) * 100000) / 1000;

const BOX = [2200, 740, 3050, 1340];
const TOL = 35;
const SEEDS = [[2500, 1180], [2470, 1190], [2500, 1300], [2700, 1300]];
const SCREEN = { left: 54.58, top: 33.81, width: 18.02, height: 18.92 }; // art.rect da tela direita
const sr = {
  x: Math.round((SCREEN.left / 100) * W),
  y: Math.round((SCREEN.top / 100) * H),
  w: Math.round((SCREEN.width / 100) * W),
  h: Math.round((SCREEN.height / 100) * H),
};

// 1) Cabeça dentro da tela: o buraco da screen-r que a screen-r-zoom preenche.
const load = (f) => sharp(f).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const a = await load(`${outDir}/screen-r.png`);
const z = await load(`${outDir}/screen-r-zoom.png`);
const m = new Uint8Array(W * H);
for (let y = sr.y; y < sr.y + sr.h; y++)
  for (let x = sr.x; x < sr.x + sr.w; x++) {
    const mx = Math.min(a.info.width - 1, Math.floor(((x - sr.x) / sr.w) * a.info.width));
    const my = Math.min(a.info.height - 1, Math.floor(((y - sr.y) / sr.h) * a.info.height));
    const k = (my * a.info.width + mx) * 4 + 3;
    if (a.data[k] < 128 && z.data[k] >= 128) m[y * W + x] = 1;
  }

// 2) Pescoço e camiseta: flood fill por cor a partir das sementes.
for (const [sx, sy] of SEEDS) {
  const ref = px(sx, sy);
  const st = [[sx, sy]];
  while (st.length) {
    const [x, y] = st.pop();
    if (x < BOX[0] || y < BOX[1] || x >= BOX[2] || y >= BOX[3]) continue;
    const i = y * W + x;
    if (m[i] === 2) continue;
    if (y < sr.y + sr.h - 4 && m[i] !== 1) continue; // dentro da tela, só segue a cabeça
    if (dist(px(x, y), ref) > TOL) continue;
    m[i] = 2;
    st.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
}

// 3) Fecha buracos e contorno (dilatação), recorta no bounding box.
const R = 8;
let bb = [Infinity, Infinity, -Infinity, -Infinity];
const grown = new Uint8Array(W * H);
for (let y = BOX[1]; y < BOX[3]; y++)
  for (let x = BOX[0]; x < BOX[2]; x++) {
    if (!m[y * W + x]) continue;
    for (let dy = -R; dy <= R; dy++)
      for (let dx = -R; dx <= R; dx++) {
        const X = x + dx;
        const Y = y + dy;
        if (X < BOX[0] || Y < BOX[1] || X >= BOX[2] || Y >= BOX[3]) continue;
        grown[Y * W + X] = 1;
        bb = [Math.min(bb[0], X), Math.min(bb[1], Y), Math.max(bb[2], X), Math.max(bb[3], Y)];
      }
  }
const [x0, y0] = bb;
const w = bb[2] - bb[0] + 1;
const h = bb[3] - bb[1] + 1;
const screenBottom = sr.y + sr.h;
const FADE = 16;
const rgba = Buffer.alloc(w * h * 4);
for (let y = 0; y < h; y++)
  for (let x = 0; x < w; x++) {
    const k = (y * w + x) * 4;
    rgba[k] = rgba[k + 1] = rgba[k + 2] = 255;
    if (!grown[(y + y0) * W + x + x0]) continue;
    const t = Math.min(1, Math.max(0, (y + y0 - (screenBottom - FADE)) / FADE));
    rgba[k + 3] = Math.round(255 * (0.45 + 0.55 * t));
  }
await sharp(rgba, { raw: { width: w, height: h, channels: 4 } })
  .blur(8)
  .png()
  .toFile(`${outDir}/screen-r-foreground.png`);
console.log(JSON.stringify({ left: pct(x0, W), top: pct(y0, H), width: pct(w, W), height: pct(h, H) }));
