// Troca o vaso com gravetos da mesa (à esquerda do monitor) por uma caixa de
// som inteligente esférica (estilo Echo Dot 5ª geração, sem logo), SEM alterar
// a imagem-base: gera uma camada PNG com alfa desenhada por cima da cena.
// 1. Apaga o vaso e os gravetos (preenchimento suave a partir do fundo em volta).
// 2. Desenha a esfera em pixel art (1 pixel de arte = 6 px da imagem-base),
//    com o anel de luz na base iluminando a mesa.
// Uso: node scripts/make-echo.mjs → imprime o rect para src/data/scene-extras.ts.
import sharp from "sharp";

const SRC = "art-source/room-empty.png";
const OUT = "public/scene/echo-dot.png";

const { data, info } = await sharp(SRC).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width;
const H = info.height;
const at = (x, y) => (y * W + x) * 4;

// Área da camada (px da imagem-base).
const X0 = 1030;
const Y0 = 1280;
const X1 = 1212;
const Y1 = 1520;
const LW = X1 - X0;
const LH = Y1 - Y0;
const out = Buffer.alloc(LW * LH * 4);
const AP = 6;

// ---------------------------------------------------------------- 1. apaga o vaso
// Vaso (pera) e gravetos, medidos na arte.
const inVase = (x, y) =>
  ((x - 1120) / 82) ** 2 + ((y - 1430) / 72) ** 2 <= 1 ||
  (x >= 1056 && x <= 1184 && y >= 1356 && y <= 1402) ||
  (x >= 1080 && x <= 1153 && y >= 1286 && y <= 1372);
// Preenchimento harmônico: cada pixel apagado vira a média dos vizinhos, a
// partir do fundo em volta (interior da estante, livros, madeira da mesa).
{
  const N = LW * LH;
  const m = new Uint8Array(N);
  for (let y = 1; y < LH - 1; y++) for (let x = 1; x < LW - 1; x++) if (inVase(x + X0, y + Y0)) m[y * LW + x] = 1;
  const val = [new Float32Array(N), new Float32Array(N), new Float32Array(N)];
  for (let y = 0; y < LH; y++)
    for (let x = 0; x < LW; x++) {
      const i = at(x + X0, y + Y0);
      for (let c = 0; c < 3; c++) val[c][y * LW + x] = data[i + c];
    }
  const unknown = [];
  for (let k = 0; k < N; k++) if (m[k]) unknown.push(k);
  // Começa com a interpolação de cada linha (converge mais rápido).
  for (const k of unknown) {
    let l = k;
    while (m[l]) l--;
    let r = k;
    while (m[r]) r++;
    const f = (k - l) / (r - l);
    for (let c = 0; c < 3; c++) val[c][k] = val[c][l] * (1 - f) + val[c][r] * f;
  }
  for (let it = 0; it < 1500; it++)
    for (const k of unknown)
      for (let c = 0; c < 3; c++) {
        const v = val[c];
        v[k] += 1.9 * ((v[k - 1] + v[k + 1] + v[k - LW] + v[k + LW]) / 4 - v[k]);
      }
  // Reduz às cores do fundo logo em volta (contorno de 4 px): visual de pixel art.
  const palette = [];
  for (let y = 4; y < LH - 4; y++)
    for (let x = 4; x < LW - 4; x++) {
      const k = y * LW + x;
      if (m[k]) continue;
      let near = false;
      for (let d = 1; d <= 4 && !near; d++) near = m[k - d] || m[k + d] || m[k - d * LW] || m[k + d * LW];
      if (near) palette.push([val[0][k], val[1][k], val[2][k]]);
    }
  for (const k of unknown) {
    let best = palette[0];
    let bd = Infinity;
    for (const p of palette) {
      const d = (p[0] - val[0][k]) ** 2 + (p[1] - val[1][k]) ** 2 + (p[2] - val[2][k]) ** 2;
      if (d < bd) {
        bd = d;
        best = p;
      }
    }
    for (let c = 0; c < 3; c++) out[k * 4 + c] = Math.round(best[c]);
    out[k * 4 + 3] = 255;
  }
}

// Onde ficavam os gravetos (acima do vaso): a borda da prateleira atrás é
// inclinada; cada pixel vem das colunas dos dois lados seguindo essa inclinação.
{
  const XL = 1079;
  const XR = 1154;
  const SLOPE = -0.16; // a borda sobe para a direita
  for (let y = 1286; y < 1356; y++)
    for (let x = XL + 1; x < XR; x++) {
      const f = (x - XL) / (XR - XL);
      const a = at(XL, Math.round(y + SLOPE * (x - XL)));
      const b = at(XR, Math.round(y - SLOPE * (XR - x)));
      const o = ((y - Y0) * LW + (x - X0)) * 4;
      for (let c = 0; c < 3; c++) out[o + c] = Math.round(data[a + c] * (1 - f) + data[b + c] * f);
      out[o + 3] = 255;
    }
}

// ---------------------------------------------------------------- 2. a esfera
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
// Tecido cinza-chumbo escuro, do escuro ao claro (a luz da janela/luminária vem da direita).
const FABRIC = ["#131418", "#1a1c21", "#22252b", "#2b2e35", "#363a42", "#454a53"].map(hex);
const OUTLINE = hex("#0b0c0f");
const RING = hex("#3fc4ff");
const RING_HOT = hex("#b3ecff");
const CAP = hex("#30333a");
const BUTTON = hex("#16181c");

const CX = 1120;
const CY = 1428;
const R = 70;
// Perspectiva do tampo: aqui a borda da mesa desce para a direita, então a base
// (um círculo deitado) vira uma elipse inclinada, e o topo achatado também.
const TILT = (12 * Math.PI) / 180;
const BASE_RX = 54;
const BASE_RY = 17;
const BASE = [CX, CY + Math.sqrt(R * R - BASE_RX * BASE_RX)]; // centro da base
const TOP = [CX - 4, CY - R * 0.8];
const TOP_RX = R * 0.42;
const TOP_RY = R * 0.13;

/** Coordenadas na elipse inclinada (a ao longo, b para a frente). */
const local = ([ex, ey], x, y) => {
  const dx = x - ex;
  const dy = y - ey;
  return [dx * Math.cos(TILT) + dy * Math.sin(TILT), -dx * Math.sin(TILT) + dy * Math.cos(TILT)];
};
/** Abaixo da borda da frente da base (já fora do objeto, na mesa). */
const belowBase = (x, y) => {
  const [a, b] = local(BASE, x, y);
  return b > 0 && (a / BASE_RX) ** 2 + (b / BASE_RY) ** 2 > 1;
};
const inCircle = (x, y) => (x - CX) ** 2 + (y - CY) ** 2 <= R * R;
const inSphere = (x, y) => inCircle(x, y) && !belowBase(x, y);
const inCap = (x, y) => {
  const [a, b] = local(TOP, x, y);
  return (a / TOP_RX) ** 2 + (b / TOP_RY) ** 2 <= 1;
};

const put = (x, y, rgb) => {
  const lx = x - X0;
  const ly = y - Y0;
  if (lx < 0 || ly < 0 || lx >= LW || ly >= LH) return;
  const o = (ly * LW + lx) * 4;
  out[o] = rgb[0];
  out[o + 1] = rgb[1];
  out[o + 2] = rgb[2];
  out[o + 3] = 255;
};
const get = (x, y) => {
  const o = ((y - Y0) * LW + (x - X0)) * 4;
  if (out[o + 3]) return [out[o], out[o + 1], out[o + 2]];
  const i = at(x, y);
  return [data[i], data[i + 1], data[i + 2]];
};
const cellAt = (cx, cy, fn) => {
  for (let dy = 0; dy < AP; dy++) for (let dx = 0; dx < AP; dx++) put(cx + dx, cy + dy, fn(get(cx + dx, cy + dy)));
};
const L = (() => {
  const v = [0.55, -0.45, 0.7];
  const n = Math.hypot(...v);
  return v.map((c) => c / n);
})();
const mix = (c, to, k) => c.map((v, j) => Math.round(v + (to[j] - v) * k));

// Grade de pixels de arte alinhada à esfera.
const GX0 = CX - R - AP * 4;
const GY0 = CY - R - AP;
for (let gy = GY0; gy < CY + R + AP * 5; gy += AP)
  for (let gx = GX0; gx < CX + R + AP * 4; gx += AP) {
    const x = gx + AP / 2;
    const y = gy + AP / 2;
    if (inSphere(x, y)) {
      const edge = !inSphere(x - AP, y) || !inSphere(x + AP, y) || !inSphere(x, y - AP) || !inSphere(x, y + AP);
      if (edge && !(belowBase(x, y + AP) && inCircle(x, y + AP))) {
        cellAt(gx, gy, () => OUTLINE);
        continue;
      }
      // Anel de luz: faixa logo acima da borda da base, seguindo a elipse.
      if (belowBase(x, y + AP) || belowBase(x, y + 2 * AP)) {
        const [a] = local(BASE, x, y);
        cellAt(gx, gy, () => (Math.abs(a) < BASE_RX * 0.45 ? RING_HOT : RING));
        continue;
      }
      // Topo achatado (elipse inclinada) com os botões.
      if (inCap(x, y)) {
        const [a, b] = local(TOP, x, y);
        const btn = Math.abs(b) < AP * 0.8 && (Math.abs(a + TOP_RX * 0.45) < AP * 0.8 || Math.abs(a - TOP_RX * 0.45) < AP * 0.8);
        cellAt(gx, gy, () => (btn ? BUTTON : CAP));
        continue;
      }
      const nx = (x - CX) / R;
      const ny = (y - CY) / R;
      const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
      const lit = 0.18 + 0.82 * Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
      // Pontilhado leve do tecido.
      const dither = (gx / AP + gy / AP) % 2 === 0 ? 0.04 : -0.04;
      const level = Math.max(0, Math.min(FABRIC.length - 1, Math.round((lit + dither) * (FABRIC.length - 1))));
      cellAt(gx, gy, () => FABRIC[level]);
      continue;
    }
    if (!belowBase(x, y)) continue;
    // Pé: contorno logo abaixo da borda da base (dentro da elipse aumentada).
    {
      const [a, b] = local(BASE, x, y);
      if ((a / (BASE_RX - AP)) ** 2 + (b / (BASE_RY + AP)) ** 2 <= 1) {
        cellAt(gx, gy, () => OUTLINE);
        continue;
      }
      // Sombra no tampo (luz da direita): elipse deslocada para a esquerda.
      const [sa, sb] = local([BASE[0] - AP * 2, BASE[1] + AP * 0.5], x, y);
      const inShadow = (sa / (BASE_RX + AP * 2)) ** 2 + (sb / (BASE_RY + AP * 2)) ** 2 <= 1;
      // Luz azul do anel na mesa, em volta da frente da base.
      const d = Math.sqrt((a / (BASE_RX + AP * 4)) ** 2 + (b / (BASE_RY + AP * 3)) ** 2);
      const glow = d < 1 ? 0.32 * (1 - d) : 0;
      if (!inShadow && glow === 0) continue;
      cellAt(gx, gy, (c) => mix(inShadow ? c.map((v) => Math.round(v * 0.72)) : c, RING, glow));
    }
  }

await sharp(out, { raw: { width: LW, height: LH, channels: 4 } }).png().toFile(OUT);
const r3 = (v) => Math.round(v * 1000) / 1000;
console.log("camada", JSON.stringify({ left: r3((X0 / W) * 100), top: r3((Y0 / H) * 100), width: r3((LW / W) * 100), height: r3((LH / H) * 100) }));
console.log("anel (centro %)", r3((BASE[0] / W) * 100), r3((BASE[1] / H) * 100));
