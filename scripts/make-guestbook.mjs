// Caderno de RECADOS no assento da poltrona (pedido do Eduardo, 2026-12-10: o
// caderno deitado na mesa ficava pequeno demais para ver o que era). É o livro que
// já está na poltrona da arte, virado caderno, SEM alterar a imagem-base: gera uma
// camada (PNG com alfa) desenhada por cima da cena.
// - capa: os pixels claros da capa do livro recoloridos de mostarda, cada um com o
//   brilho relativo dele (mantém a luz e o contorno da arte; o braço da poltrona,
//   que cobre a ponta do livro, continua por cima)
// - espiral na borda de trás, etiqueta "RECADOS" e marcadores coloridos saindo das
//   folhas, em pixel de 3 px (meio pixel de arte, como as miniaturas)
// Uso: node scripts/make-guestbook.mjs → imprime os rects para src/data.
import sharp from "sharp";

const SRC = "art-source/room-empty.png";
const OUT = "public/scene/guestbook.png";

const base = await sharp(SRC).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const W = base.info.width;
const H = base.info.height;
const data = base.data;
const at = (x, y) => (y * W + x) * 4;

// Área da camada (px da imagem-base).
const X0 = 3588;
const Y0 = 1932;
const X1 = 3834;
const Y1 = 2100;
const LW = X1 - X0;
const LH = Y1 - Y0;
const CELL = 3;

/** Capa (face de cima do livro), medida na arte; o lado direito some atrás do braço da poltrona. */
const COVER = [
  [3615, 1987],
  [3760, 1954],
  [3827, 1953],
  [3827, 2013],
  [3757, 2058],
  [3621, 1998],
];
/** Borda de trás (onde fica a espiral) e borda de baixo da lateral das folhas (marcadores). */
const BACK = [
  [3622, 1985],
  [3818, 1951],
];
const PAGES_BOTTOM = [
  [3606, 2019],
  [3738, 2078],
];

const inPoly = (poly, x, y) => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const C = {
  cover: hex("#d9a03a"),
  label: hex("#f6efdc"),
  labelEdge: hex("#7d5a22"),
  ink: hex("#2a1a0c"),
  ring: hex("#2c2f36"),
  ringLight: hex("#aeb4bf"),
  tabs: [hex("#ec6c95"), hex("#5aa9e6"), hex("#72c662")],
};
const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
const shade = (rgb, k) => rgb.map((v) => clamp(v * k));

const out = Buffer.alloc(LW * LH * 4);
const put = (x, y, rgb) => {
  if (x < 0 || y < 0 || x >= LW || y >= LH) return;
  const o = (y * LW + x) * 4;
  out[o] = rgb[0];
  out[o + 1] = rgb[1];
  out[o + 2] = rgb[2];
  out[o + 3] = 255;
};
/** Célula de 3 px na grade da camada (coordenadas da imagem-base). */
const cellOf = (x, y) => [Math.floor((x - X0) / CELL), Math.floor((y - Y0) / CELL)];
const fillCell = (cx, cy, rgb) => {
  for (let dy = 0; dy < CELL; dy++) for (let dx = 0; dx < CELL; dx++) put(cx * CELL + dx, cy * CELL + dy, rgb);
};
const cellCenter = (cx, cy) => [X0 + cx * CELL + CELL / 2, Y0 + cy * CELL + CELL / 2];

// ---------------------------------------------------------------- 1. capa mostarda
// Brilho médio da capa, para cada pixel manter o seu brilho relativo (suavizado:
// as linhas do título do livro original quase somem).
const lum = (i) => 0.3 * data[i] + 0.59 * data[i + 1] + 0.11 * data[i + 2];
let sum = 0;
let n = 0;
for (let y = Y0; y < Y1; y++)
  for (let x = X0; x < X1; x++) {
    if (!inPoly(COVER, x + 0.5, y + 0.5)) continue;
    const l = lum(at(x, y));
    if (l > 95) {
      sum += l;
      n++;
    }
  }
const mean = sum / n;
for (let y = Y0; y < Y1; y++)
  for (let x = X0; x < X1; x++) {
    if (!inPoly(COVER, x + 0.5, y + 0.5)) continue;
    const i = at(x, y);
    const l = lum(i);
    // Contorno escuro da arte fica; só a capa clara (e a meia-luz dela) muda.
    if (l < 70) continue;
    const k = l > 95 ? 1 + (l / mean - 1) * 0.55 : 0.62 + (l - 70) * 0.008;
    put(x - X0, y - Y0, shade(C.cover, k));
  }

// ---------------------------------------------------------------- 2. espiral
// Argolas cruzando a borda de trás (um pouco para fora da capa, por cima da almofada).
{
  const [a, b] = BACK;
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const STEP = 15;
  for (let s = 6; s < len - 4; s += STEP) {
    const px = a[0] + ((b[0] - a[0]) * s) / len;
    const py = a[1] + ((b[1] - a[1]) * s) / len;
    const [cx, cy] = cellOf(px, py);
    // 2 células de largura, de 2 acima a 2 abaixo da borda; a de cima, com brilho.
    for (let j = -2; j <= 2; j++)
      for (let i = 0; i < 2; i++) fillCell(cx + i, cy + j, j === -2 ? C.ringLight : j === -1 && i === 0 ? C.ringLight : C.ring);
  }
}

// ---------------------------------------------------------------- 3. marcadores
// Saindo das folhas, na borda de baixo da lateral (por cima do assento).
{
  const [a, b] = PAGES_BOTTOM;
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const d = [(b[0] - a[0]) / len, (b[1] - a[1]) / len];
  const nrm = [-d[1], d[0]]; // para fora (para baixo e à esquerda)
  const TAB_W = 14;
  const IN = 10;
  const OUT_PX = 14;
  [0.24, 0.5, 0.76].forEach((f, t) => {
    const p = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
    const [c0x, c0y] = cellOf(p[0] - 30, p[1] - 30);
    for (let cy = c0y; cy < c0y + 22; cy++)
      for (let cx = c0x; cx < c0x + 22; cx++) {
        const [x, y] = cellCenter(cx, cy);
        const rx = x - p[0];
        const ry = y - p[1];
        const along = rx * d[0] + ry * d[1];
        const out = rx * nrm[0] + ry * nrm[1];
        if (Math.abs(along) > TAB_W / 2 || out < -IN || out > OUT_PX) continue;
        const edge = Math.abs(along) > TAB_W / 2 - 3 || out > OUT_PX - 3;
        fillCell(cx, cy, edge ? shade(C.tabs[t], 0.6) : C.tabs[t]);
      }
  });
}

// ---------------------------------------------------------------- 4. etiqueta "RECADOS"
// Fonte 3×5 (cada pixel da fonte = 1 célula de 3 px). Reta: em degraus as letras
// ficavam tortas.
const FONT = {
  R: ["110", "101", "110", "101", "101"],
  E: ["111", "100", "110", "100", "111"],
  C: ["011", "100", "100", "100", "011"],
  A: ["010", "101", "111", "101", "101"],
  D: ["110", "101", "101", "101", "110"],
  O: ["010", "101", "101", "101", "010"],
  S: ["011", "100", "010", "001", "110"],
};
const TEXT = "RECADOS";
const textW = TEXT.length * 4 - 1;
const LABEL_CENTER = [3738, 1996];
const [lcx, lcy] = cellOf(LABEL_CENTER[0], LABEL_CENTER[1]);
const startCx = lcx - Math.floor(textW / 2);
const baseCy = lcy - 2;
const PAD = 2;
for (let i = -PAD - 1; i < textW + PAD + 1; i++)
  for (let j = -PAD - 1; j < 5 + PAD + 1; j++) {
    const edge = i === -PAD - 1 || i === textW + PAD || j === -PAD - 1 || j === 5 + PAD;
    fillCell(startCx + i, baseCy + j, edge ? C.labelEdge : C.label);
  }
TEXT.split("").forEach((ch, li) => {
  FONT[ch].forEach((row, gy) =>
    row.split("").forEach((bit, gx) => {
      if (bit === "1") fillCell(startCx + li * 4 + gx, baseCy + gy, C.ink);
    }),
  );
});

await sharp(out, { raw: { width: LW, height: LH, channels: 4 } }).png().toFile(OUT);

// Caixa do que foi desenhado (para o hotspot).
let bx0 = Infinity;
let by0 = Infinity;
let bx1 = -Infinity;
let by1 = -Infinity;
for (let y = 0; y < LH; y++)
  for (let x = 0; x < LW; x++)
    if (out[(y * LW + x) * 4 + 3]) {
      bx0 = Math.min(bx0, x);
      by0 = Math.min(by0, y);
      bx1 = Math.max(bx1, x + 1);
      by1 = Math.max(by1, y + 1);
    }
const r3 = (v) => Math.round(v * 1000) / 1000;
const pct = (x, y, w, h) => ({ left: r3((x / W) * 100), top: r3((y / H) * 100), width: r3((w / W) * 100), height: r3((h / H) * 100) });
console.log("camada", JSON.stringify(pct(X0, Y0, LW, LH)));
console.log("caderno (hotspot)", JSON.stringify(pct(X0 + bx0 - 6, Y0 + by0 - 6, bx1 - bx0 + 12, by1 - by0 + 12)));
