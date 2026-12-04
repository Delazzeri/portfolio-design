// Troca a mesa digitalizadora da arte por um celular deitado na mesa, SEM alterar a
// imagem-base: gera uma camada (PNG com alfa) desenhada por cima da cena.
// 1. Apaga a mesa digitalizadora: cada pixel dela recebe a madeira da mesa,
//    copiada ao longo do veio (paralelo à borda da mesa), vinda da direita.
// 2. Desenha o celular deitado, na perspectiva do tampo (pixel de arte = 6 px),
//    com a tela acesa para cima.
// Também gera a máscara da tela do celular (onde a peça mobile é desenhada).
// Uso: node scripts/make-phone.mjs → imprime os rects para src/data.
import sharp from "sharp";

const SRC = "art-source/room-empty.png";
const OUT = "public/scene/phone-desk.png";
const OUT_MASK = "public/scene/masks/phone-desk-screen.png";

const { data, info } = await sharp(SRC).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width;
const H = info.height;
const at = (x, y) => (y * W + x) * 4;

// Área da camada (px da imagem-base).
const X0 = 2836;
const Y0 = 1326;
const X1 = 3372;
const Y1 = 1552;
const LW = X1 - X0;
const LH = Y1 - Y0;

// ---------------------------------------------------------------- 1. máscara da mesa digitalizadora
const lum = (i) => 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
/** Madeira da mesa: laranja saturado (a mesa digitalizadora, a sombra dela e o contorno não são). */
const woodAt = (x, y) => {
  const i = at(x, y);
  return data[i] - data[i + 2] >= 0.45 * data[i] && data[i + 1] - data[i + 2] >= 25 && lum(i) >= 60;
};
/** Contorno da cadeira (na frente, à esquerda): x da borda por y, medido na arte. */
const CHAIR = [[1398, 2840], [1414, 2856], [1432, 2866], [1450, 2873], [1468, 2879], [1490, 2884], [1560, 2885]];
const chairX = (y) => {
  if (y < CHAIR[0][0]) return -1;
  for (let j = 1; j < CHAIR.length; j++) {
    const [y0, x0] = CHAIR[j - 1];
    const [y1, x1] = CHAIR[j];
    if (y <= y1) return x0 + ((y - y0) / (y1 - y0)) * (x1 - x0);
  }
  return CHAIR[CHAIR.length - 1][1];
};
/** O que fica: cadeira, fio do mouse, base da luminária e a borda da frente da mesa. */
function isProtected(x, y) {
  return (
    x < chairX(y) ||
    (x < 2886 && y < 1404) ||
    y < 1376 ||
    ((x - 3270) / 86) ** 2 + ((y - 1368) / 31) ** 2 < 1 ||
    y > 1552 - (x - 2885) * 0.103
  );
}
// Mesa digitalizadora = tudo que não é madeira, ligado ao miolo dela.
const mask = new Uint8Array(LW * LH);
{
  const stack = [[3100 - X0, 1440 - Y0]];
  while (stack.length) {
    const [x, y] = stack.pop();
    if (x < 0 || y < 0 || x >= LW || y >= LH) continue;
    const k = y * LW + x;
    if (mask[k] || isProtected(x + X0, y + Y0) || woodAt(x + X0, y + Y0)) continue;
    mask[k] = 1;
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
}
// Dilata 2 px (antisserrilhado da borda).
const grown = new Uint8Array(LW * LH);
const R = 2;
for (let y = 0; y < LH; y++)
  for (let x = 0; x < LW; x++) {
    if (!mask[y * LW + x]) continue;
    for (let dy = -R; dy <= R; dy++)
      for (let dx = -R; dx <= R; dx++) {
        const gx = x + dx;
        const gy = y + dy;
        if (gx < 0 || gy < 0 || gx >= LW || gy >= LH) continue;
        if (!isProtected(gx + X0, gy + Y0)) grown[gy * LW + gx] = 1;
      }
  }

// ---------------------------------------------------------------- 2. madeira
// Preenchimento "harmônico" a partir da madeira em volta (a luz da mesa
// continua sem emenda) + veio sutil copiado de uma faixa limpa da mesa,
// depois reduzido às cores da madeira em volta (visual de pixel art).
const out = Buffer.alloc(LW * LH * 4);
const AP = 6; // pixel de arte (px da imagem-base)
const SLOPE = -0.103; // o veio sobe 0,103 px por px para a direita (borda da mesa)
const N = LW * LH;
/** Pixel conhecido que vale como madeira (não a cadeira, o fio ou a luminária). */
const isWood = (x, y) => !isProtected(x + X0, y + Y0) && woodAt(x + X0, y + Y0);
const val = [new Float32Array(N), new Float32Array(N), new Float32Array(N)];
const guide = new Float32Array(N); // veio (variação de brilho), somado ao preenchimento
for (let y = 0; y < LH; y++)
  for (let x = 0; x < LW; x++) {
    const k = y * LW + x;
    const i = at(x + X0, y + Y0);
    for (let c = 0; c < 3; c++) val[c][k] = data[i + c];
  }
// Laplace: cada pixel apagado vira a média dos vizinhos (só madeira conhecida
// ou outros apagados). Começa com a interpolação vertical de cada coluna.
{
  const ok = new Uint8Array(N);
  for (let y = 0; y < LH; y++) for (let x = 0; x < LW; x++) ok[y * LW + x] = grown[y * LW + x] || isWood(x, y) ? 1 : 0;
  const unknown = [];
  for (let y = 1; y < LH - 1; y++) for (let x = 1; x < LW - 1; x++) if (grown[y * LW + x]) unknown.push(y * LW + x);
  const nb = unknown.map((k) => [k + 1, k - 1, k + LW, k - LW].filter((q) => ok[q]));
  for (let x = 0; x < LW; x++) {
    let y = 0;
    while (y < LH) {
      if (!grown[y * LW + x]) { y++; continue; }
      const top = y - 1;
      let end = y;
      while (end < LH && grown[end * LW + x]) end++;
      for (let c = 0; c < 3; c++) {
        const a0 = top >= 0 && isWood(x, top) ? val[c][top * LW + x] : null;
        const b0 = end < LH && isWood(x, end) ? val[c][end * LW + x] : null;
        for (let yy = y; yy < end; yy++) {
          const f = (yy - top) / (end - top);
          val[c][yy * LW + x] = a0 !== null && b0 !== null ? a0 + (b0 - a0) * f : (a0 ?? b0 ?? 170);
        }
      }
      y = end;
    }
  }
  const OMEGA = 1.9;
  for (let it = 0; it < 900; it++)
    for (let j = 0; j < unknown.length; j++) {
      const k = unknown[j];
      const q = nb[j];
      if (!q.length) continue;
      for (let c = 0; c < 3; c++) {
        const v = val[c];
        let sum = 0;
        for (const p of q) sum += v[p];
        v[k] += OMEGA * (sum / q.length - v[k]);
      }
    }
}
// Paleta: cores da madeira em volta da mesa digitalizadora.
const palette = [];
{
  const seen = new Map();
  for (let y = 0; y < LH; y++)
    for (let x = 0; x < LW; x++) {
      const k = y * LW + x;
      if (grown[k] || !isWood(x, y)) continue;
      const i = at(x + X0, y + Y0);
      const key = (data[i] >> 3) * 1024 + (data[i + 1] >> 3) * 32 + (data[i + 2] >> 3);
      seen.set(key, [data[i], data[i + 1], data[i + 2]]);
    }
  palette.push(...seen.values());
}
// Veio: traços compridos ao longo da mesa (linhas de 6 px, trechos de 40–160 px),
// alguns mais escuros, poucos mais claros — como a madeira do resto da mesa.
const hash = (a, b) => {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
for (let y = 0; y < LH; y++)
  for (let x = 0; x < LW; x++) {
    const k = y * LW + x;
    if (!grown[k]) continue;
    const line = Math.floor((y + Y0 + (x + X0) * -SLOPE) / AP);
    const len = 40 + hash(line, 1) * 120;
    const seg = Math.floor((x + X0 + hash(line, 2) * 300) / len);
    const roll = hash(line, seg + 7);
    guide[k] = roll < 0.2 ? -18 - hash(line, seg + 99) * 10 : roll > 0.9 ? 12 : 0;
  }
for (let k = 0; k < N; k++) {
  if (!grown[k]) continue;
  // A média dos vizinhos desbota um pouco a cor: devolve a saturação.
  const l = (val[0][k] + val[1][k] + val[2][k]) / 3;
  const sat = (v) => l + (v - l) * 1.15;
  const r = sat(val[0][k]) + guide[k] * 1.0;
  const g = sat(val[1][k]) + guide[k] * 0.75;
  const b = sat(val[2][k]) + guide[k] * 0.5;
  let best = palette[0];
  let bd = Infinity;
  for (const p of palette) {
    const d = (p[0] - r) ** 2 + (p[1] - g) ** 2 + (p[2] - b) ** 2;
    if (d < bd) {
      bd = d;
      best = p;
    }
  }
  out[k * 4] = best[0];
  out[k * 4 + 1] = best[1];
  out[k * 4 + 2] = best[2];
  out[k * 4 + 3] = 255;
}

// ---------------------------------------------------------------- 3. celular deitado na mesa
// Coordenadas do celular: U atravessa a largura (0–13), V vai da ponta de trás
// (0) à da frente (26), em "pixels de arte" do objeto real. Na cena, a largura
// segue a borda da mesa e o comprimento fica encurtado pela perspectiva.
const PW = 13;
const PL = 26;
const CENTER = [3050, 1445]; // centro do celular (px da imagem-base)
// Plano da mesa na imagem, medido nas bordas da mesa digitalizadora da arte: E1 = 1 unidade ao longo da mesa; E2 = 1
// unidade em direção à câmera (encurtada pela perspectiva).
const E1 = [1, -0.07];
const E2 = [0.26, 0.45];
const plane = (a, b) => [a * E1[0] + b * E2[0], a * E1[1] + b * E2[1]];
// Celular alinhado com a mesa (bordas paralelas às da antiga mesa digitalizadora).
const ROT = (0 * Math.PI) / 180;
const REAL_W = 95;
const REAL_L = 195;
const AX = plane(REAL_W * Math.cos(ROT), REAL_W * Math.sin(ROT)); // largura inteira
const BX = plane(-REAL_L * Math.sin(ROT), REAL_L * Math.cos(ROT)); // comprimento, de trás para a frente
const P0 = [CENTER[0] - AX[0] / 2 - BX[0] / 2, CENTER[1] - AX[1] / 2 - BX[1] / 2];
const DET = AX[0] * BX[1] - AX[1] * BX[0];
/** px da imagem-base → (U, V) do celular. */
const toLocal = (x, y) => {
  const dx = x - P0[0];
  const dy = y - P0[1];
  return [((dx * BX[1] - dy * BX[0]) / DET) * PW, ((AX[0] * dy - AX[1] * dx) / DET) * PL];
};
/** (U, V) do celular → px da imagem-base. */
const toScene = (U, V) => [P0[0] + (U / PW) * AX[0] + (V / PL) * BX[0], P0[1] + (U / PW) * AX[1] + (V / PL) * BX[1]];
const THICK = AP; // espessura: a lateral da frente aparece logo abaixo

const SCREEN = { u0: 1.6, u1: 11.4, v0: 3.4, v1: 22.6 };
const inPhone = (U, V) => {
  if (U < 0 || U > PW || V < 0 || V > PL) return false;
  const cu = U < 1 || U > PW - 1;
  const cv = V < 2 || V > PL - 2;
  return !(cu && cv); // cantos arredondados
};
const inScreen = (U, V) => U >= SCREEN.u0 && U <= SCREEN.u1 && V >= SCREEN.v0 && V <= SCREEN.v1;

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const C = {
  outline: hex("#0e1015"),
  body: hex("#2a2e38"),
  bodyLight: hex("#4a5162"),
  side: hex("#1a1d24"),
  sideLight: hex("#3b414e"),
  screen: hex("#a9c8ea"), // acesa (a peça é desenhada por cima)
};
const put = (x, y, rgb) => {
  if (x < 0 || y < 0 || x >= LW || y >= LH) return;
  const o = (y * LW + x) * 4;
  out[o] = rgb[0];
  out[o + 1] = rgb[1];
  out[o + 2] = rgb[2];
  out[o + 3] = 255;
};
/** Cor atual (camada ou imagem-base). */
const get = (x, y) => {
  const o = (y * LW + x) * 4;
  if (out[o + 3]) return [out[o], out[o + 1], out[o + 2]];
  const i = at(x + X0, y + Y0);
  return [data[i], data[i + 1], data[i + 2]];
};
/** Pinta a célula (pixel de arte) que contém (x, y) da camada. */
const fillCell = (cx, cy, fn) => {
  for (let dy = 0; dy < AP; dy++)
    for (let dx = 0; dx < AP; dx++) {
      const x = cx * AP + dx;
      const y = cy * AP + dy;
      if (x >= LW || y >= LH) continue;
      put(x, y, fn(get(x, y)));
    }
};
const screenCells = [];
const LIGHT = [215, 235, 255]; // luz da tela
for (let cy = 0; cy < Math.ceil(LH / AP); cy++)
  for (let cx = 0; cx < Math.ceil(LW / AP); cx++) {
    const x = X0 + cx * AP + AP / 2;
    const y = Y0 + cy * AP + AP / 2;
    const [U, V] = toLocal(x, y);
    if (inPhone(U, V)) {
      const edge = U < 1 || U > PW - 1 || V < 1.8 || V > PL - 1.8;
      if (inScreen(U, V)) {
        screenCells.push([cx, cy]);
        fillCell(cx, cy, () => C.screen);
      } else if (edge) fillCell(cx, cy, () => C.outline);
      else if (U > PW - 2.2) fillCell(cx, cy, () => C.bodyLight); // borda direita pega a luz da luminária
      else fillCell(cx, cy, () => C.body);
      continue;
    }
    // Lateral da frente (espessura).
    const [Us, Vs] = toLocal(x, y - THICK);
    if (inPhone(Us, Vs)) {
      fillCell(cx, cy, () => (Us > PW - 3 ? C.sideLight : C.side));
      continue;
    }
    // Sombra no tampo (luz da luminária à direita): à esquerda e embaixo.
    const [Ush, Vsh] = toLocal(x + AP, y - THICK - AP);
    if (inPhone(Ush, Vsh)) {
      fillCell(cx, cy, ([r, g, b]) => [r * 0.62, g * 0.62, b * 0.62].map(Math.round));
      continue;
    }
    // Luz da tela no tampo em volta (fraca, azulada).
    const [Ug, Vg] = toLocal(x, y);
    const du = Math.max(0, -Ug, Ug - PW);
    const dv = Math.max(0, -Vg, Vg - PL) * 0.45;
    const d = Math.hypot(du, dv);
    if (d < 3.2) {
      const k = 0.24 * (1 - d / 3.2);
      fillCell(cx, cy, (c) => c.map((v, j) => Math.round(v + (LIGHT[j] - v) * k)));
    }
  }

await sharp(out, { raw: { width: LW, height: LH, channels: 4 } }).png().toFile(OUT);

// ---------------------------------------------------------------- 4. máscara e cantos da tela
let mx0 = Infinity;
let my0 = Infinity;
let mx1 = -Infinity;
let my1 = -Infinity;
for (const [cx, cy] of screenCells) {
  mx0 = Math.min(mx0, cx);
  my0 = Math.min(my0, cy);
  mx1 = Math.max(mx1, cx);
  my1 = Math.max(my1, cy);
}
const sw = (mx1 - mx0 + 1) * AP;
const sh = (my1 - my0 + 1) * AP;
const m = Buffer.alloc(sw * sh * 4);
for (const [cx, cy] of screenCells)
  for (let dy = 0; dy < AP; dy++)
    for (let dx = 0; dx < AP; dx++) {
      const o = (((cy - my0) * AP + dy) * sw + (cx - mx0) * AP + dx) * 4;
      m[o] = m[o + 1] = m[o + 2] = m[o + 3] = 255;
    }
await sharp(m, { raw: { width: sw, height: sh, channels: 4 } }).png().toFile(OUT_MASK);
const sx0 = X0 + mx0 * AP;
const sy0 = Y0 + my0 * AP;
const r3 = (v) => Math.round(v * 1000) / 1000;
const quad = [
  toScene(SCREEN.u0, SCREEN.v0),
  toScene(SCREEN.u1, SCREEN.v0),
  toScene(SCREEN.u1, SCREEN.v1),
  toScene(SCREEN.u0, SCREEN.v1),
].map(([x, y]) => [r3((x - sx0) / sw), r3((y - sy0) / sh)]);
const pct = (x, y, w, h) => ({ left: r3((x / W) * 100), top: r3((y / H) * 100), width: r3((w / W) * 100), height: r3((h / H) * 100) });
const corners = [toScene(0, 0), toScene(PW, 0), toScene(PW, PL), toScene(0, PL)];
const bx0 = Math.min(...corners.map((c) => c[0])) - AP;
const by0 = Math.min(...corners.map((c) => c[1])) - AP;
const bx1 = Math.max(...corners.map((c) => c[0])) + AP;
const by1 = Math.max(...corners.map((c) => c[1])) + 2 * AP;
console.log("camada", JSON.stringify(pct(X0, Y0, LW, LH)));
console.log("tela", JSON.stringify(pct(sx0, sy0, sw, sh)), "quad", JSON.stringify(quad));
console.log("celular (hotspot)", JSON.stringify(pct(bx0, by0, bx1 - bx0, by1 - by0)));
console.log("brilho (centro %)", r3((CENTER[0] / W) * 100), r3((CENTER[1] / H) * 100));
