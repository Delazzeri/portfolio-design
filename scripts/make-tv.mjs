// Troca os quadros da parede (o grande, o do meio e o de trás do monitor) por uma
// televisão de parede maior, centralizada entre o mural e a estante, SEM alterar a imagem-base: gera uma camada PNG com a
// parede refeita, a sombra e a TV em pixel art (1 pixel de arte = 6 px).
// A tela da TV fica escura na camada: o vídeo (iframe do YouTube) vai por cima
// pelo código (zoom/TvScreen.tsx). Também grava a máscara da tela (para a luz).
// Uso: node scripts/make-tv.mjs → imprime os rects para src/data/scene-extras.ts
// e src/data/hotspots.ts.
import sharp from "sharp";

const SRC = "art-source/room-empty.png";
const OUT = "public/scene/tv.png";
const MASK = "public/scene/masks/tv-screen.png";
const AP = 6;

const { data, info } = await sharp(SRC).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width;
const H = info.height;

// Camada (px da imagem-base).
const X0 = 760;
const Y0 = 100;
const X1 = 1590;
const Y1 = 985;
const LW = X1 - X0;
const LH = Y1 - Y0;
const N = LW * LH;

// Quadros a apagar (moldura + sombra), medidos na arte.
const FRAMES = [
  // Quadro grande (com a sombra).
  { x0: 795, y0: 118, x1: 1198, y1: 680 },
  // Os dois quadros (o do meio e o de trás do monitor), com o vão entre eles.
  { x0: 1219, y0: 150, x1: 1568, y1: 982 },
];
// O monitor fica na frente do quadro de baixo: não é apagado (canto chanfrado).
// No preenchimento ele é borda "livre" (não empresta cor), para o branco do
// quadro e o contorno do monitor não vazarem na parede.
const isMonitor = (x, y) => y >= 771 && x >= Math.max(1309, 1327 - (y - 772) * 1.1);
const fill = new Uint8Array(N);
for (let y = 1; y < LH - 1; y++)
  for (let x = 1; x < LW - 1; x++) {
    const gx = x + X0;
    const gy = y + Y0;
    if (isMonitor(gx, gy)) continue;
    if (FRAMES.some((f) => gx >= f.x0 && gx < f.x1 && gy >= f.y0 && gy < f.y1)) fill[y * LW + x] = 1;
  }

// Parede refeita: preenchimento harmônico a partir da parede em volta.
const val = [new Float32Array(N), new Float32Array(N), new Float32Array(N)];
for (let y = 0; y < LH; y++)
  for (let x = 0; x < LW; x++) {
    const i = ((y + Y0) * W + (x + X0)) * 3;
    for (let c = 0; c < 3; c++) val[c][y * LW + x] = data[i + c];
  }
const unknown = [];
const nbs = [];
for (let k = 0; k < N; k++) {
  if (!fill[k]) continue;
  unknown.push(k);
  const x = (k % LW) + X0;
  const y = Math.floor(k / LW) + Y0;
  const cand = [
    [k - 1, x - 1, y],
    [k + 1, x + 1, y],
    [k - LW, x, y - 1],
    [k + LW, x, y + 1],
  ];
  nbs.push(cand.filter(([, cx, cy]) => !isMonitor(cx, cy)).map(([n]) => n));
}
// Começo: interpolação de cada linha (e coluna, onde a linha encosta no monitor).
// Começo: a parede logo à esquerda, na mesma linha (fora do monitor).
for (const k of unknown) {
  let l = k;
  while (fill[l]) l--;
  let r = k;
  while (fill[r] && (r % LW) < LW - 1) r++;
  const t = (k - l) / Math.max(1, r - l);
  for (let c = 0; c < 3; c++) val[c][k] = val[c][l] * (1 - t) + val[c][r] * t;
}
for (let it = 0; it < 5000; it++)
  for (let j = 0; j < unknown.length; j++) {
    const k = unknown[j];
    const q = nbs[j];
    if (q.length === 0) continue;
    for (let c = 0; c < 3; c++) {
      const v = val[c];
      let sum = 0;
      for (const n of q) sum += v[n];
      v[k] += 1.9 * (sum / q.length - v[k]);
    }
  }

const out = Buffer.alloc(N * 4);
for (const k of unknown) {
  const x = k % LW;
  const y = Math.floor(k / LW);
  const d = ((x * 7 + y * 13 + ((x * y) % 7)) % 5) - 2; // ruído leve, como a parede da arte
  for (let c = 0; c < 3; c++) out[k * 4 + c] = Math.max(0, Math.min(255, Math.round(val[c][k] + d)));
  out[k * 4 + 3] = 255;
}

// ---------------------------------------------------------------- TV
// Em pixels de arte: 110 × 65 (borda de 2, "queixo" de 3). Tela 106 × 60 (≈ 16:9).
// Centro horizontal ≈ meio do vão entre o mural (x ≈ 580) e a estante (x ≈ 1630).
// Perspectiva da parede, medida nos quadros que estavam aqui: o topo desce
// 4,8% para a direita, a base é reta e os lados são verticais.
const AW = 110;
const AH = 65;
const TV = { x: 774, y: 162, w: AW * AP, h: AH * AP };
const TOP_SLOPE = 0.048;
const topAt = (x) => TV.y + TOP_SLOPE * (x - TV.x);
const BOTTOM = TV.y + TV.h;
/** Ponto da TV desenhada reta (em pixels de arte) → px na parede. */
const warp = (ax, ay) => {
  const x = TV.x + ax * AP;
  const t = topAt(x);
  return [x, t + (ay / AH) * (BOTTOM - t)];
};
/** px na parede → pixel de arte da TV reta (ou null fora dela). */
const unwarp = (x, y) => {
  if (x < TV.x || x >= TV.x + TV.w) return null;
  const t = topAt(x);
  if (y < t || y >= BOTTOM) return null;
  return [Math.floor((x - TV.x) / AP), Math.min(AH - 1, Math.floor(((y - t) / (BOTTOM - t)) * AH))];
};

const get = (gx, gy) => {
  const lx = gx - X0;
  const ly = gy - Y0;
  const o = (ly * LW + lx) * 4;
  if (out[o + 3]) return [out[o], out[o + 1], out[o + 2]];
  const i = (gy * W + gx) * 3;
  return [data[i], data[i + 1], data[i + 2]];
};
const put = (gx, gy, [r, g, b]) => {
  const o = ((gy - Y0) * LW + (gx - X0)) * 4;
  out[o] = r;
  out[o + 1] = g;
  out[o + 2] = b;
  out[o + 3] = 255;
};

// A TV reta, em pixels de arte.
const flat = Array.from({ length: AH }, () => Array(AW).fill(null));
const block = (ax, ay, aw, ah, color) => {
  for (let y = ay; y < ay + ah; y++) for (let x = ax; x < ax + aw; x++) flat[y][x] = color;
};
const OUTLINE = [14, 14, 18];
const BODY = [28, 29, 34];
const EDGE_LIT = [58, 61, 70]; // lado direito, iluminado pela janela
const EDGE_TOP = [44, 46, 54];
const SCREEN_OFF = [9, 10, 14];
block(0, 0, AW, AH, OUTLINE);
block(1, 1, AW - 2, AH - 2, BODY);
block(1, 1, AW - 2, 1, EDGE_TOP);
block(AW - 2, 1, 1, AH - 2, EDGE_LIT);
// "Queixo": faixa um pouco mais clara e o LED de ligada.
block(1, AH - 3, AW - 2, 2, [34, 35, 41]);
block(AW - 6, AH - 2, 1, 1, [230, 70, 64]);
// Tela (fica atrás do vídeo; aparece enquanto ele carrega).
block(2, 2, AW - 4, AH - 5, SCREEN_OFF);
for (let i = 0; i < 16; i++) block(8 + i, 3 + Math.floor(i * 0.9), 1, 1, [22, 24, 30]);

// Sombra na parede (a luz vem da janela, à direita): para a esquerda e para baixo.
for (let y = TV.y - 2 * AP; y < BOTTOM + 3 * AP; y++)
  for (let x = TV.x - 3 * AP; x < TV.x + TV.w; x++) {
    if (unwarp(x, y)) continue;
    const core = unwarp(x + AP, y - AP);
    const soft = core || unwarp(x + 2 * AP, y - 2 * AP);
    if (!soft) continue;
    const [r, g, b] = get(x, y);
    const k = core ? 0.68 : 0.82;
    put(x, y, [r * k, g * k, b * k].map(Math.round));
  }
// TV entortada na perspectiva da parede.
for (let y = Math.floor(TV.y); y < BOTTOM; y++)
  for (let x = TV.x; x < TV.x + TV.w; x++) {
    const p = unwarp(x, y);
    if (p) put(x, y, flat[p[1]][p[0]]);
  }

await sharp(out, { raw: { width: LW, height: LH, channels: 4 } }).png().toFile(OUT);

// Tela: os 4 cantos na parede; máscara = o quadrilátero, dentro da caixa dele.
const corners = [warp(2, 2), warp(AW - 2, 2), warp(AW - 2, AH - 3), warp(2, AH - 3)];
const bx0 = Math.floor(Math.min(...corners.map((c) => c[0])));
const by0 = Math.floor(Math.min(...corners.map((c) => c[1])));
const bx1 = Math.ceil(Math.max(...corners.map((c) => c[0])));
const by1 = Math.ceil(Math.max(...corners.map((c) => c[1])));
const BW = bx1 - bx0;
const BH = by1 - by0;
const mask = Buffer.alloc(BW * BH * 4);
for (let y = 0; y < BH; y++)
  for (let x = 0; x < BW; x++) {
    const gx = x + bx0;
    const gy = y + by0;
    if (gy >= topAt(gx) + 2 * ((BOTTOM - topAt(gx)) / AH) && gy < corners[2][1]) mask.fill(255, (y * BW + x) * 4, (y * BW + x) * 4 + 4);
  }
await sharp(mask, { raw: { width: BW, height: BH, channels: 4 } }).png().toFile(MASK);

const r3 = (v) => Math.round(v * 1000) / 1000;
const pct = (r) => ({ left: r3((r.x / W) * 100), top: r3((r.y / H) * 100), width: r3((r.w / W) * 100), height: r3((r.h / H) * 100) });
console.log("camada", JSON.stringify(pct({ x: X0, y: Y0, w: LW, h: LH })));
console.log("tv", JSON.stringify(pct({ x: TV.x, y: TV.y, w: TV.w, h: TV.h })));
console.log("tela", JSON.stringify(pct({ x: bx0, y: by0, w: BW, h: BH })));
console.log("cantos da tela (0–1 na caixa)", JSON.stringify(corners.map(([x, y]) => [r3((x - bx0) / BW), r3((y - by0) / BH)])));
