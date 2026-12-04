// Tatuagem no braço do personagem (o Eduardo tem o braço fechado, com uma
// tatuagem que ele mesmo montou). SEM alterar a imagem-base: gera uma camada
// PNG só com a tinta, por cima da pele do antebraço (o resto do braço, até o
// ombro, fica embaixo da camiseta na arte).
//
// O desenho vem de art-source/pecas/tatuagem/ (seção "tatuagem" do import):
// o arquivo com "braco"/"braço"/"manga" no nome, ou o primeiro. Deve ser a
// manga planificada, EM PÉ: ombro em cima, pulso embaixo. A parte de baixo
// (antebraço) é a que aparece, enrolada no braço como num cilindro.
// Sem arte, usa um desenho PROVISÓRIO (geométrico) e grava o placeholder da peça.
//
// Pixel de 3 px (como as miniaturas), para o traço aparecer.
// Uso: node scripts/make-tattoo.mjs (o import roda sozinho depois da tatuagem)
import fs from "node:fs";
import sharp from "sharp";

const SRC = "art-source/room-empty.png";
const OUT = "public/scene/tattoo.png";
const DIR = "art-source/pecas/tatuagem/";
const SP = 3;

const { data, info } = await sharp(SRC).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width;
const H = info.height;
const C = info.channels;

// ---------------------------------------------------------------- 1. pele do antebraço
// Flood fill a partir do meio do antebraço, parando no contorno escuro (teclado,
// camiseta, linha do braço). À esquerda de WRIST começa a mão (sem tinta).
const BOX = { x0: 1940, y0: 1420, x1: 2320, y1: 1740 };
const WRIST = 1985;
const SEED = [2085, 1578];
const bw = BOX.x1 - BOX.x0;
const bh = BOX.y1 - BOX.y0;
const dark = (x, y) => {
  const o = (y * W + x) * C;
  return Math.max(data[o], data[o + 1], data[o + 2]) < 110;
};
const skin = new Uint8Array(bw * bh);
const stack = [SEED];
while (stack.length) {
  const [x, y] = stack.pop();
  if (x < WRIST || x >= BOX.x1 || y < BOX.y0 || y >= BOX.y1) continue;
  const i = (y - BOX.y0) * bw + (x - BOX.x0);
  if (skin[i] || dark(x, y)) continue;
  skin[i] = 1;
  stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
}
// Junta a franja entre a pele e o contorno (pixels de transição), senão sobra
// uma linha clara em volta da tinta; o contorno preto mesmo fica de fora.
{
  const grown = skin.slice();
  for (let y = BOX.y0 + 3; y < BOX.y1 - 3; y++)
    for (let x = Math.max(WRIST, BOX.x0 + 3); x < BOX.x1 - 3; x++) {
      const i = (y - BOX.y0) * bw + (x - BOX.x0);
      if (skin[i]) continue;
      const o = (y * W + x) * C;
      if (Math.max(data[o], data[o + 1], data[o + 2]) < 70) continue;
      let near = false;
      for (let d = -3; d <= 3 && !near; d++) near = skin[i + d] === 1 || skin[i + d * bw] === 1;
      if (near) grown[i] = 1;
    }
  skin.set(grown);
}
const isSkin = (x, y) => x >= BOX.x0 && x < BOX.x1 && y >= BOX.y0 && y < BOX.y1 && skin[(y - BOX.y0) * bw + (x - BOX.x0)] === 1;

// Eixo do antebraço (pulso → cotovelo, medido na arte) e, para cada posição
// ao longo dele, as bordas de cima e de baixo da pele.
const A = [1985, 1537];
const B = [2262, 1652];
const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
const ax = [(B[0] - A[0]) / len, (B[1] - A[1]) / len];
const along = (x, y) => ((x - A[0]) * ax[0] + (y - A[1]) * ax[1]) / len;
const across = (x, y) => -(x - A[0]) * ax[1] + (y - A[1]) * ax[0];
const BINS = 60;
const lo = new Array(BINS).fill(Infinity);
const hi = new Array(BINS).fill(-Infinity);
const bin = (u) => Math.max(0, Math.min(BINS - 1, Math.floor(u * BINS)));
for (let y = BOX.y0; y < BOX.y1; y++)
  for (let x = BOX.x0; x < BOX.x1; x++) {
    if (!isSkin(x, y)) continue;
    const b = bin(along(x, y));
    const v = across(x, y);
    lo[b] = Math.min(lo[b], v);
    hi[b] = Math.max(hi[b], v);
  }
// Bordas suavizadas (o teclado corta a borda de cima: usa a média dos vizinhos).
const smooth = (arr) => arr.map((_, i) => {
  const vals = arr.slice(Math.max(0, i - 3), i + 4).filter(Number.isFinite);
  return vals.reduce((a, b) => a + b, 0) / vals.length;
});
const loS = smooth(lo);
const hiS = smooth(hi);

// ---------------------------------------------------------------- 2. desenho
const PLACEHOLDER_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="900" viewBox="0 0 300 900">
<rect width="300" height="900" fill="#fff"/>
<rect x="0" y="0" width="300" height="880" fill="#7a7a7a"/>
<g fill="none" stroke="#111" stroke-width="12">
  <path d="M0 40 Q75 0 150 40 T300 40"/><path d="M0 100 Q75 60 150 100 T300 100"/>
  <circle cx="150" cy="270" r="115"/>
</g>
<g fill="#111">
  <circle cx="150" cy="270" r="70"/>
  <rect x="0" y="440" width="300" height="26"/>
  <path d="M0 470 L37 540 L75 470 L112 540 L150 470 L187 540 L225 470 L262 540 L300 470 Z"/>
  <circle cx="150" cy="690" r="105"/>
  <rect x="0" y="815" width="300" height="20"/><rect x="0" y="850" width="300" height="30"/>
</g>
<g fill="#fff">
  <circle cx="150" cy="270" r="22"/>
  <path d="M150 600 L170 660 L150 680 L130 660 Z"/><path d="M150 780 L170 720 L150 700 L130 720 Z"/>
  <path d="M60 690 L120 670 L140 690 L120 710 Z"/><path d="M240 690 L180 670 L160 690 L180 710 Z"/>
  <circle cx="150" cy="690" r="14"/>
  <circle cx="35" cy="600" r="10"/><circle cx="265" cy="600" r="10"/><circle cx="30" cy="780" r="10"/><circle cx="270" cy="780" r="10"/>
</g>
</svg>`;

const isArt = (f) => /\.(png|jpe?g|webp|pdf)$/i.test(f);
const files = fs.existsSync(DIR) ? fs.readdirSync(DIR).filter(isArt).sort() : [];
const designFile = files.find((f) => /bra[cç]o|manga/i.test(f)) ?? files[0];
let design;
if (designFile && /\.pdf$/i.test(designFile)) {
  const { pdf } = await import("pdf-to-img");
  for await (const page of await pdf(DIR + designFile, { scale: 2 })) {
    design = page;
    break;
  }
} else if (designFile) design = DIR + designFile;
else design = Buffer.from(PLACEHOLDER_SVG);

// Reduzido (média) até perto do tamanho dos pixels no braço: traço legível, sem chuvisco.
const DW = 44;
const DH = 190;
// Corta o fundo branco em volta da manga antes de enrolar no braço.
const flat = await sharp(design).flatten({ background: "#ffffff" }).png().toBuffer();
const trimmed = designFile ? await sharp(flat).trim({ background: "#ffffff", threshold: 30 }).png().toBuffer() : flat;
const img = await sharp(trimmed).resize(DW, DH, { fit: "fill", kernel: "mitchell" }).blur(0.6).removeAlpha().raw().toBuffer();
const sample = (sx, sy) => {
  const x = Math.max(0, Math.min(DW - 1, Math.round(sx * (DW - 1))));
  const y = Math.max(0, Math.min(DH - 1, Math.round(sy * (DH - 1))));
  const o = (y * DW + x) * 3;
  return [img[o], img[o + 1], img[o + 2]];
};

// Antebraço = parte de baixo do desenho (pulso embaixo); a face visível do
// braço é metade da volta, comprimida nas bordas (cilindro).
const FOREARM = 0.45;
const INK = [44, 50, 64]; // preto de tatuagem (azulado na pele)

// ---------------------------------------------------------------- 3. camada
let minX = Infinity;
let minY = Infinity;
let maxX = -Infinity;
let maxY = -Infinity;
const ink = new Map(); // "cx,cy" → [força, cor]
for (let cy = Math.floor(BOX.y0 / SP); cy < Math.ceil(BOX.y1 / SP); cy++)
  for (let cx = Math.floor(BOX.x0 / SP); cx < Math.ceil(BOX.x1 / SP); cx++) {
    const x = cx * SP + 1;
    const y = cy * SP + 1;
    if (!isSkin(x, y)) continue;
    const u = along(x, y);
    if (u < 0.02) continue;
    const b = bin(u);
    const v = (across(x, y) - loS[b]) / Math.max(1, hiS[b] - loS[b]);
    const vv = Math.max(-1, Math.min(1, 2 * v - 1));
    const sx = 0.5 + Math.asin(vv) / Math.PI / 2;
    const sy = 1 - Math.min(1, u) * FOREARM;
    const [r, g, bl] = sample(sx, sy);
    const lum = (0.299 * r + 0.587 * g + 0.114 * bl) / 255;
    const darkness = 1 - lum;
    // Poucos tons, como pixel art: sem tinta, sombreado ou cheio.
    const a = darkness < 0.28 ? 0 : darkness < 0.62 ? 0.5 : 1;
    if (!a) continue;
    const sat = Math.max(r, g, bl) - Math.min(r, g, bl);
    ink.set(`${cx},${cy}`, [a, sat > 60 ? [r, g, bl] : INK]);
    minX = Math.min(minX, cx * SP);
    minY = Math.min(minY, cy * SP);
    maxX = Math.max(maxX, cx * SP + SP);
    maxY = Math.max(maxY, cy * SP + SP);
  }

const LW = maxX - minX;
const LH = maxY - minY;
const out = Buffer.alloc(LW * LH * 4);
for (const [key, [a, color]] of ink) {
  const [cx, cy] = key.split(",").map(Number);
  for (let dy = 0; dy < SP; dy++)
    for (let dx = 0; dx < SP; dx++) {
      const x = cx * SP + dx;
      const y = cy * SP + dy;
      if (!isSkin(x, y)) continue;
      const o = (y * W + x) * C;
      const q = ((y - minY) * LW + (x - minX)) * 4;
      // A tinta escurece a pele mantendo a luz da arte (multiplicação).
      for (let k = 0; k < 3; k++) {
        const base = data[o + k];
        const target = base * (color[k] / 255) * 1.15;
        out[q + k] = Math.round(base + (target - base) * a * 0.88);
      }
      out[q + 3] = 255;
    }
}
await sharp(out, { raw: { width: LW, height: LH, channels: 4 } }).png().toFile(OUT);

// Placeholder da peça (enquanto não há arte): o desenho provisório, marcado.
if (!designFile) {
  fs.mkdirSync("public/pieces/tatuagem", { recursive: true });
  const inner = PLACEHOLDER_SVG.replace(/^<svg[^>]*>/, "").replace(/<\/svg>$/, "");
  fs.writeFileSync(
    "public/pieces/tatuagem/01.svg",
    `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200" viewBox="0 0 900 1200">
<rect width="100%" height="100%" fill="#e9e7e1"/>
<g transform="translate(330 60) scale(0.8 1.08)">${inner}</g>
<text x="450" y="1120" text-anchor="middle" font-family="monospace" font-size="48" fill="#1c1f26">Tatuagem de exemplo</text>
<text x="450" y="1170" text-anchor="middle" font-family="monospace" font-size="30" fill="#5a5f6b">Peça de exemplo</text>
</svg>
`,
  );
}

const r3 = (v) => Math.round(v * 1000) / 1000;
console.log("desenho", designFile ?? "(provisório)");
console.log("camada", JSON.stringify({ left: r3((minX / W) * 100), top: r3((minY / H) * 100), width: r3((LW / W) * 100), height: r3((LH / H) * 100) }));
