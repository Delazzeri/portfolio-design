// Parede da direita (abaixo da cortina): tira o quadro pequeno de baixo
// e estica o quadro de cima (o editável) até onde ficava o de baixo, SEM alterar
// a imagem-base: gera uma camada PNG com a parede refeita e o quadro redesenhado.
// Uso: node scripts/make-tools-frame.mjs → imprime o deslocamento em %.
import sharp from "sharp";

const SRC = "art-source/room-empty.png";
const OUT = "public/scene/tools-frame.png";
const SHIFT = 80; // px da imagem-base

const { data, info } = await sharp(SRC).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width;
const H = info.height;
const lum = (x, y) => {
  const i = (y * W + x) * 3;
  return 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
};

// Camada (px da imagem-base).
const X0 = 2625;
const Y0 = 140;
const X1 = 2920;
const Y1 = 751; // a faixa escura de baixo começa aqui
const LW = X1 - X0;
const LH = Y1 - Y0;
const N = LW * LH;

// Quadro de cima: em cada linha, do primeiro ao último pixel escuro da moldura
// (a parede é média; a moldura, bem escura). Só até y 565 (abaixo vem o quadro pequeno).
const frame = new Uint8Array(N);
for (let y = 0; y < LH; y++) {
  const gy = y + Y0;
  if (gy < 150 || gy >= 565) continue;
  let a = -1;
  let b = -1;
  for (let x = 2632 - X0; x < 2916 - X0; x++)
    if (lum(x + X0, gy) < 45) {
      if (a < 0) a = x;
      b = x;
    }
  if (a >= 0 && b - a > 20) for (let x = a; x <= b; x++) frame[y * LW + x] = 1;
}
const frameWide = new Uint8Array(N);
for (let y = 0; y < LH; y++)
  for (let x = 0; x < LW; x++) {
    if (!frame[y * LW + x]) continue;
    for (let dy = -2; dy <= 2; dy++)
      for (let dx = -2; dx <= 2; dx++) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx >= 0 && ny >= 0 && nx < LW && ny < LH) frameWide[ny * LW + nx] = 1;
      }
  }

// Parede a refazer: quadro de cima (onde estava) + quadro de baixo inteiro.
const BOTTOM = { x0: 2636, y0: 581, x1: 2902, y1: 751 };
const fill = new Uint8Array(N);
for (let y = 1; y < LH; y++)
  for (let x = 1; x < LW - 1; x++) {
    const gx = x + X0;
    const gy = y + Y0;
    if (frameWide[y * LW + x] || (gx >= BOTTOM.x0 && gx < BOTTOM.x1 && gy >= BOTTOM.y0 && gy < BOTTOM.y1)) fill[y * LW + x] = 1;
  }

const val = [new Float32Array(N), new Float32Array(N), new Float32Array(N)];
for (let y = 0; y < LH; y++)
  for (let x = 0; x < LW; x++) {
    const i = ((y + Y0) * W + (x + X0)) * 3;
    for (let c = 0; c < 3; c++) val[c][y * LW + x] = data[i + c];
  }
const unknown = [];
const nb = [];
for (let k = 0; k < N; k++) {
  if (!fill[k]) continue;
  unknown.push(k);
  const y = Math.floor(k / LW);
  // Sem vizinho de baixo na última linha (a faixa escura não entra).
  nb.push([k - 1, k + 1, k - LW, ...(y + 1 < LH ? [k + LW] : [])]);
}
// Começo: interpolação de cada linha entre a parede à esquerda e à direita.
for (const k of unknown) {
  const y = Math.floor(k / LW);
  let l = k;
  while (fill[l]) l--;
  let r = k;
  while (fill[r]) r++;
  const f = (k - l) / (r - l);
  for (let c = 0; c < 3; c++) val[c][k] = val[c][l] * (1 - f) + val[c][r] * f;
  void y;
}
for (let it = 0; it < 2500; it++)
  for (let j = 0; j < unknown.length; j++) {
    const k = unknown[j];
    const q = nb[j];
    for (let c = 0; c < 3; c++) {
      const v = val[c];
      let s = 0;
      for (const p of q) s += v[p];
      v[k] += 1.9 * (s / q.length - v[k]);
    }
  }

const out = Buffer.alloc(N * 4);
for (const k of unknown) {
  const x = k % LW;
  const y = Math.floor(k / LW);
  const d = ((x * 7 + y * 13) % 5) - 2; // pontilhado leve, como a parede da arte
  for (let c = 0; c < 3; c++) out[k * 4 + c] = Math.max(0, Math.min(255, Math.round(val[c][k] + d * 0.6)));
  out[k * 4 + 3] = 255;
}
// Quadro de cima redesenhado ESTICADO: o topo fica onde estava e a base desce
// SHIFT px (pedido do Eduardo: quadro maior, sem a marca do lugar antigo).
// As linhas do meio repetem a linha SPLIT (os lados do quadro são verticais).
const SPLIT = 360; // px da imagem-base, no meio do quadro
for (let y = 0; y < LH; y++) {
  const gy = y + Y0;
  const sy = gy < SPLIT ? gy : gy >= SPLIT + SHIFT ? gy - SHIFT : SPLIT;
  const ry = sy - Y0;
  if (ry < 0 || ry >= LH) continue;
  for (let x = 0; x < LW; x++) {
    if (!frame[ry * LW + x]) continue;
    const i = (sy * W + (x + X0)) * 3;
    const o = (y * LW + x) * 4;
    out[o] = data[i];
    out[o + 1] = data[i + 1];
    out[o + 2] = data[i + 2];
    out[o + 3] = 255;
  }
}

await sharp(out, { raw: { width: LW, height: LH, channels: 4 } }).png().toFile(OUT);
const r3 = (v) => Math.round(v * 1000) / 1000;
console.log("camada", JSON.stringify({ left: r3((X0 / W) * 100), top: r3((Y0 / H) * 100), width: r3((LW / W) * 100), height: r3((LH / H) * 100) }));
console.log("deslocamento (% da altura)", r3((SHIFT / H) * 100));
