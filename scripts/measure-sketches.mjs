// Papéis presos na lateral da mesa (rascunhos): máscara de cada papel e os 4
// cantos (em perspectiva), para desenhar os rascunhos do Eduardo neles.
// A fita que prende os papéis (laranja) fica fora da máscara: continua por cima.
// Uso: node scripts/measure-sketches.mjs art-source/room-empty.png public/scene/masks
// Imprime art.rect e os papéis (quad em fração do rect) para src/data/hotspots.ts.
import sharp from "sharp";

const [src, outDir] = process.argv.slice(2);
const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width;
const H = info.height;

// Região dos papéis (px da imagem-base), medida na arte.
const X0 = 940;
const Y0 = 1575;
const X1 = 1430;
const Y1 = 2010;
const LW = X1 - X0;
const LH = Y1 - Y0;

// Papel: cinza-azulado (r ≈ g, b um pouco maior); a madeira é avermelhada (o desenho no papel é mais escuro, mas
// fica dentro: os buracos são preenchidos depois).
const paper = new Uint8Array(LW * LH);
for (let y = 0; y < LH; y++)
  for (let x = 0; x < LW; x++) {
    const i = ((y + Y0) * W + (x + X0)) * 3;
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    if (lum > 72 && r - g < 11 && b >= r) paper[y * LW + x] = 1;
  }

// Componentes (cada papel), ignorando pedaços pequenos.
// Buracos (traços do desenho dentro do papel) viram papel: o que não é
// alcançável da borda da região sem atravessar papel.
{
  const outside = new Uint8Array(LW * LH);
  const stack = [];
  for (let x = 0; x < LW; x++) stack.push(x, (LH - 1) * LW + x);
  for (let y = 0; y < LH; y++) stack.push(y * LW, y * LW + LW - 1);
  while (stack.length) {
    const q = stack.pop();
    if (outside[q] || paper[q]) continue;
    outside[q] = 1;
    const x = q % LW;
    if (x > 0) stack.push(q - 1);
    if (x < LW - 1) stack.push(q + 1);
    if (q >= LW) stack.push(q - LW);
    if (q < LW * (LH - 1)) stack.push(q + LW);
  }
  // Só buracos pequenos (traços): um vão grande entre papéis continua fora.
  const seen = new Uint8Array(LW * LH);
  for (let k = 0; k < LW * LH; k++) {
    if (outside[k] || paper[k] || seen[k]) continue;
    const hole = [k];
    seen[k] = 1;
    for (let i = 0; i < hole.length; i++) {
      const q = hole[i];
      const x = q % LW;
      for (const n of [x > 0 ? q - 1 : -1, x < LW - 1 ? q + 1 : -1, q - LW, q + LW])
        if (n >= 0 && n < LW * LH && !outside[n] && !paper[n] && !seen[n]) {
          seen[n] = 1;
          hole.push(n);
        }
    }
    if (hole.length < 1500) for (const q of hole) paper[q] = 1;
  }
}

// Componentes (cada papel).
const lab = new Int32Array(LW * LH);
let count = 0;
for (let k = 0; k < LW * LH; k++) {
  if (!paper[k] || lab[k]) continue;
  const id = ++count;
  const stack = [k];
  lab[k] = id;
  while (stack.length) {
    const q = stack.pop();
    const x = q % LW;
    for (const n of [x > 0 ? q - 1 : -1, x < LW - 1 ? q + 1 : -1, q - LW, q + LW])
      if (n >= 0 && n < LW * LH && paper[n] && !lab[n]) {
        lab[n] = id;
        stack.push(n);
      }
  }
}
const parts = Array.from({ length: count }, (_, i) => ({ id: i + 1, px: [] }));
for (let k = 0; k < LW * LH; k++) if (lab[k]) parts[lab[k] - 1].px.push(k);
// Os dois papéis da esquerda se tocam embaixo da fita: o de baixo começa em
// x ≥ 1020 e y ≥ 1794 (px da imagem-base, medido na arte).
const SPLIT = { x: 1020, y: 1794, maxX: 1150 };
for (const p of [...parts]) {
  const lower = p.px.filter((q) => {
    const gx = (q % LW) + X0;
    const gy = ((q / LW) | 0) + Y0;
    return gx >= SPLIT.x && gx < SPLIT.maxX && gy >= SPLIT.y;
  });
  if (lower.length > 2000 && lower.length < p.px.length - 2000) {
    const set = new Set(lower);
    p.px = p.px.filter((q) => !set.has(q));
    parts.push({ id: parts.length + 1, px: lower });
  }
}
const papers = parts.filter((p) => p.px.length > 2000);

// Preenche os buracos (desenho escuro dentro do papel): o que não é alcançável
// de fora da caixa do papel, sem atravessar o papel, é papel.
function solidMask(p) {
  let x0 = LW, y0 = LH, x1 = 0, y1 = 0;
  for (const q of p.px) {
    const x = q % LW;
    const y = (q / LW) | 0;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x);
    y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  x0 -= 1; y0 -= 1; x1 += 1; y1 += 1;
  const bw = x1 - x0 + 1;
  const bh = y1 - y0 + 1;
  const own = new Uint8Array(bw * bh);
  for (const q of p.px) own[(((q / LW) | 0) - y0) * bw + ((q % LW) - x0)] = 1;
  const out = new Uint8Array(bw * bh);
  const stack = [0];
  while (stack.length) {
    const q = stack.pop();
    if (out[q] || own[q]) continue;
    out[q] = 1;
    const x = q % bw;
    if (x > 0) stack.push(q - 1);
    if (x < bw - 1) stack.push(q + 1);
    if (q >= bw) stack.push(q - bw);
    if (q < bw * (bh - 1)) stack.push(q + bw);
  }
  const pts = [];
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) if (!out[y * bw + x]) pts.push([x + x0, y + y0]);
  return pts;
}

const all = papers.map(solidMask);
let ax0 = LW, ay0 = LH, ax1 = 0, ay1 = 0;
for (const pts of all)
  for (const [x, y] of pts) {
    ax0 = Math.min(ax0, x); ax1 = Math.max(ax1, x);
    ay0 = Math.min(ay0, y); ay1 = Math.max(ay1, y);
  }
const RW = ax1 - ax0 + 1;
const RH = ay1 - ay0 + 1;
const mask = Buffer.alloc(RW * RH * 4);
for (const pts of all)
  for (const [x, y] of pts) {
    const o = ((y - ay0) * RW + (x - ax0)) * 4;
    mask[o] = mask[o + 1] = mask[o + 2] = mask[o + 3] = 255;
  }
await sharp(mask, { raw: { width: RW, height: RH, channels: 4 } }).png().toFile(`${outDir}/sketches.png`);

const r3 = (v) => Math.round(v * 1000) / 1000;
const pct = (v, t) => Math.round((v / t) * 100000) / 1000;
console.log(
  "art.rect",
  JSON.stringify({ left: pct(ax0 + X0, W), top: pct(ay0 + Y0, H), width: pct(RW, W), height: pct(RH, H) }),
);
// Cantos de cada papel: extremos de x±y (quase paralelogramo), em fração do rect.
const papersOut = all
  .map((pts) => {
    const ext = (f) => pts.reduce((a, b) => (f(b) > f(a) ? b : a));
    const c = [ext(([x, y]) => -x - y), ext(([x, y]) => x - y), ext(([x, y]) => x + y), ext(([x, y]) => -x + y)];
    return c.map(([x, y]) => [r3((x - ax0) / RW), r3((y - ay0) / RH)]);
  })
  .sort((a, b) => a[0][0] - b[0][0] || a[0][1] - b[0][1]);
console.log("papers", JSON.stringify(papersOut));
