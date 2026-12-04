// Prateleira da esquerda (abaixo do mural): tira o vaso de planta e o notebook
// fechado e põe miniaturas "geek" das ferramentas (as mesmas do pôster
// "Ferramentas": Figma, Photoshop, Illustrator, InDesign, Premiere, After
// Effects), SEM alterar a imagem-base: gera uma camada PNG com a parede e o
// tampo refeitos e as miniaturas em pixel art (pixel de 3 px, metade do pixel de
// arte, para as letras ficarem legíveis). Cada miniatura é o ícone do app em 3D,
// em pé num pedestal, na perspectiva da prateleira.
// Uso: node scripts/make-figurines.mjs → imprime o rect para src/data/scene-extras.ts.
import sharp from "sharp";

const SRC = "art-source/room-empty.png";
const OUT = "public/scene/figurines.png";
const AP = 6;

const { data, info } = await sharp(SRC).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width;
const H = info.height;

// Camada (px da imagem-base).
const X0 = 0;
const Y0 = 1040;
const X1 = 640;
const Y1 = 1340;
const LW = X1 - X0;
const LH = Y1 - Y0;
const N = LW * LH;

// ---------------------------------------------------------------- 1. apaga
// Vaso com a planta e notebook, medidos na arte (px da imagem-base).
const SHELF_BACK = 1251; // onde a parede encontra o tampo
const holes = [
  { x0: 0, y0: 1052, x1: 136, y1: 1296 }, // planta e vaso
  { x0: 128, y0: 1200, x1: 532, y1: 1292 }, // notebook
];
const fill = new Uint8Array(N);
for (let y = 0; y < LH; y++)
  for (let x = 0; x < LW; x++) {
    const gx = x + X0;
    const gy = y + Y0;
    if (holes.some((h) => gx >= h.x0 && gx < h.x1 && gy >= h.y0 && gy < h.y1)) fill[y * LW + x] = 1;
  }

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
  const x = k % LW;
  const y = Math.floor(k / LW);
  const gy = y + Y0;
  // Parede e tampo não se misturam: cada um só olha vizinhos do mesmo lado da
  // linha do fundo da prateleira. Na borda da imagem (x = 0), sem vizinho à esquerda.
  const same = (ny) => (ny + Y0 < SHELF_BACK) === (gy < SHELF_BACK);
  const q = [];
  if (x > 0) q.push(k - 1);
  if (x < LW - 1) q.push(k + 1);
  if (y > 0 && same(y - 1)) q.push(k - LW);
  if (y < LH - 1 && same(y + 1)) q.push(k + LW);
  nbs.push(q);
}
// Começo: a cor à direita do buraco, na mesma linha (à esquerda é a borda da imagem).
for (const k of unknown) {
  let r = k;
  while (fill[r] && (r % LW) < LW - 1) r++;
  for (let c = 0; c < 3; c++) val[c][k] = val[c][r];
}
for (let it = 0; it < 2500; it++)
  for (let j = 0; j < unknown.length; j++) {
    const k = unknown[j];
    const q = nbs[j];
    for (let c = 0; c < 3; c++) {
      const v = val[c];
      let s = 0;
      for (const n of q) s += v[n];
      v[k] += 1.9 * (s / q.length - v[k]);
    }
  }

const out = Buffer.alloc(N * 4);
for (const k of unknown) {
  const x = k % LW;
  const y = Math.floor(k / LW);
  const gy = y + Y0;
  let d = ((x * 7 + y * 13 + ((x * y) % 7)) % 5) - 2;
  // Veios da madeira no tampo: faixas horizontais claras, em pixels de arte.
  if (gy >= SHELF_BACK + AP) {
    const ay = Math.floor((gy - SHELF_BACK) / AP);
    const ax = Math.floor(x / AP);
    const streak = (ax * 3 + ay * 11) % 17 < 5 && ay % 3 === 1;
    if (streak) d += 14;
  }
  for (let c = 0; c < 3; c++) out[k * 4 + c] = Math.max(0, Math.min(255, Math.round(val[c][k] + d)));
  out[k * 4 + 3] = 255;
}

// ---------------------------------------------------------------- 2. miniaturas
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const shade = (c, k) => c.map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
const put = (gx, gy, color) => {
  const lx = gx - X0;
  const ly = gy - Y0;
  if (lx < 0 || ly < 0 || lx >= LW || ly >= LH) return;
  const o = (ly * LW + lx) * 4;
  out[o] = color[0];
  out[o + 1] = color[1];
  out[o + 2] = color[2];
  out[o + 3] = 255;
};
const read = (gx, gy) => {
  const o = ((gy - Y0) * LW + (gx - X0)) * 4;
  if (out[o + 3]) return [out[o], out[o + 1], out[o + 2]];
  const i = (gy * W + gx) * 3;
  return [data[i], data[i + 1], data[i + 2]];
};
// Letras 3×5 (as minúsculas ocupam as 4 linhas de baixo).
const GLYPHS = {
  P: ["###", "#.#", "###", "#..", "#.."],
  A: [".#.", "#.#", "###", "#.#", "#.#"],
  I: ["###", ".#.", ".#.", ".#.", "###"],
  s: [".##", "#..", ".#.", "..#", "##."],
  i: ["#", ".", "#", "#", "#"],
  d: ["..#", "..#", "###", "#.#", "###"],
  r: ["...", "#.#", "##.", "#..", "#.."],
  e: ["...", ".#.", "###", "#..", ".##"],
};

// As miniaturas usam um pixel menor (SP = 3 px, metade do pixel de arte), para as
// letras dos ícones ficarem legíveis na cena.
const SP = 3;
/** Pinta uma célula de SP×SP px (coordenadas em células, globais). */
const cell = (cx, cy, color) => {
  for (let y = 0; y < SP; y++) for (let x = 0; x < SP; x++) put(cx * SP + x, cy * SP + y, color);
};
const darkenCell = (cx, cy, k) => {
  for (let y = 0; y < SP; y++)
    for (let x = 0; x < SP; x++) {
      const gx = cx * SP + x;
      const gy = cy * SP + y;
      if (gx - X0 < 0 || gy - Y0 < 0 || gx - X0 >= LW || gy - Y0 >= LH) continue;
      put(gx, gy, shade(read(gx, gy), k));
    }
};
const inPoly = (x, y, pts) => {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i];
    const [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};
/** Células cujo centro cai no polígono (coordenadas em células). */
const polyCells = (pts) => {
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const res = [];
  for (let cy = Math.floor(Math.min(...ys)); cy <= Math.ceil(Math.max(...ys)); cy++)
    for (let cx = Math.floor(Math.min(...xs)); cx <= Math.ceil(Math.max(...xs)); cx++)
      if (inPoly(cx + 0.5, cy + 0.5, pts)) res.push([cx, cy]);
  return res;
};

// Perspectiva da prateleira, medida na arte: o comprimento sobe para a direita
// (5%), e a profundidade vai para cima e para a ESQUERDA (como no notebook que
// estava ali, que mostrava o lado esquerdo).
const SLOPE = -0.05;
const DEPTH = [-1.0, -0.42]; // deslocamento na tela por célula de profundidade

const ADOBE = {
  Photoshop: { letters: "Ps", fg: "#31A8FF", bg: "#001E36" },
  Illustrator: { letters: "Ai", fg: "#FF9A00", bg: "#330000" },
  InDesign: { letters: "Id", fg: "#FF3366", bg: "#49021F" },
  "Premiere Pro": { letters: "Pr", fg: "#9999FF", bg: "#00005B" },
  "After Effects": { letters: "Ae", fg: "#9999FF", bg: "#00005B" },
};
const TOOLS = ["Figma", "Photoshop", "Illustrator", "InDesign", "Premiere Pro", "After Effects"];

const TW = 20; // ícone: frente TW × TW células
const TD = 4; // espessura do ícone
const PW = 24; // pedestal
const PH = 3;
const PD = 12;
const PITCH = 31;
const START = 14; // célula da primeira miniatura (a profundidade vai para a esquerda)
const OUTLINE = [16, 15, 20];

/** Frente do ícone (TW × TW): cor de cada célula, ou null nos cantos arredondados. */
function iconFace(tool) {
  const adobe = ADOBE[tool];
  const bg = hex(adobe ? adobe.bg : "#1E1E1E");
  const fg = hex(adobe ? adobe.fg : "#FFFFFF");
  const face = Array.from({ length: TW }, () => Array(TW).fill(bg));
  // Cantos arredondados (raio 3).
  const R = [3, 1, 1];
  for (let i = 0; i < R.length; i++)
    for (let j = 0; j < R[i]; j++) {
      face[i][j] = null;
      face[i][TW - 1 - j] = null;
      face[TW - 1 - i][j] = null;
      face[TW - 1 - i][TW - 1 - j] = null;
    }
  if (adobe) {
    // Borda fina na cor do app (contorno do ícone, para ler no quarto escuro).
    const rim = shade(fg, 0.55);
    for (let i = 0; i < TW; i++)
      for (const [x, y] of [[i, 0], [i, TW - 1], [0, i], [TW - 1, i]]) if (face[y][x]) face[y][x] = rim;
    for (const [x, y] of [[3, 1], [1, 3], [TW - 4, 1], [TW - 2, 3], [3, TW - 2], [1, TW - 4], [TW - 4, TW - 2], [TW - 2, TW - 4], [2, 2], [TW - 3, 2], [2, TW - 3], [TW - 3, TW - 3]])
      face[y][x] = rim;
    // Letras 3×5 ampliadas 2× (traço de 2 células).
    const [a, b] = adobe.letters;
    const ga = GLYPHS[a];
    const gb = GLYPHS[b];
    const textW = (ga[0].length + gb[0].length) * 2 + 2;
    const tx = Math.floor((TW - textW) / 2);
    const ty = 5;
    const draw = (g, gx) =>
      g.forEach((row, ry) =>
        [...row].forEach((ch, rx) => {
          if (ch !== "#") return;
          for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) face[ty + ry * 2 + dy][gx + rx * 2 + dx] = fg;
        }),
      );
    draw(ga, tx);
    draw(gb, tx + ga[0].length * 2 + 2);
  } else {
    // Logo do Figma: 2 colunas × 3 linhas de formas de 4×4 células.
    const shapes = [
      { c: "#F24E1E", x: 0, y: 0, round: ["tl", "bl"] },
      { c: "#FF7262", x: 1, y: 0, round: ["tr", "br"] },
      { c: "#A259FF", x: 0, y: 1, round: ["tl", "bl"] },
      { c: "#1ABCFE", x: 1, y: 1, round: ["tl", "tr", "bl", "br"] },
      { c: "#0ACF83", x: 0, y: 2, round: ["tl", "bl", "br"] },
    ];
    const lx = 6;
    const ly = 4;
    for (const s of shapes)
      for (let dy = 0; dy < 4; dy++)
        for (let dx = 0; dx < 4; dx++) {
          const corner = (dy === 0 ? "t" : dy === 3 ? "b" : "") + (dx === 0 ? "l" : dx === 3 ? "r" : "");
          if (corner.length === 2 && s.round.includes(corner)) continue;
          face[ly + s.y * 4 + dy][lx + s.x * 4 + dx] = hex(s.c);
        }
  }
  return { face, bg: adobe ? bg : hex("#2C2C2C") };
}

// Da direita para a esquerda: o fundo de cada miniatura (que vai para a
// esquerda) fica atrás da vizinha da esquerda.
for (let n = TOOLS.length - 1; n >= 0; n--) {
  const tool = TOOLS[n];
  const ox = START + n * PITCH; // células
  const oy = (1297 - 0.05 * ox * SP) / SP; // frente do pedestal, no meio do tampo
  const P = (X, Y, Z) => [ox + X + Z * DEPTH[0], oy - Y + X * SLOPE + Z * DEPTH[1]];
  const { face, bg } = iconFace(tool);

  // Sombra no tampo (a luz vem da janela, à direita): para a esquerda.
  for (const [cx, cy] of polyCells([P(-7, 0, 1), P(PW - 4, 0, 1), P(PW - 4, 0, PD + 2), P(-7, 0, PD + 2)])) darkenCell(cx, cy, 0.7);

  const fig = new Map();
  const paint = (pts, color) => {
    for (const [cx, cy] of polyCells(pts)) fig.set(`${cx},${cy}`, color);
  };
  // Pedestal (preto fosco): esquerda, topo, frente.
  paint([P(0, 0, 0), P(0, PH, 0), P(0, PH, PD), P(0, 0, PD)], [24, 24, 29]);
  paint([P(0, PH, 0), P(PW, PH, 0), P(PW, PH, PD), P(0, PH, PD)], [62, 62, 72]);
  paint([P(0, 0, 0), P(PW, 0, 0), P(PW, PH, 0), P(0, PH, 0)], [36, 36, 43]);
  // Ícone em pé no pedestal: lado esquerdo, topo, frente (com a arte do app).
  const x0 = (PW - TW) / 2;
  const z0 = 4;
  const side = shade(bg, 0.6).map((v) => Math.max(v, 14));
  const top = shade(bg, 1.8).map((v, i) => Math.max(v, [40, 40, 48][i]));
  paint([P(x0, PH + 1, z0), P(x0, PH + TW - 1, z0), P(x0, PH + TW - 1, z0 + TD), P(x0, PH + 1, z0 + TD)], side);
  paint([P(x0 + 1, PH + TW, z0), P(x0 + TW - 1, PH + TW, z0), P(x0 + TW - 1, PH + TW, z0 + TD), P(x0 + 1, PH + TW, z0 + TD)], top);
  for (let v = 0; v < TW; v++)
    for (let u = 0; u < TW; u++) {
      const c = face[v][u];
      if (!c) continue;
      const [sx, sy] = P(x0 + u + 0.5, PH + TW - v - 0.5, z0);
      fig.set(`${Math.floor(sx)},${Math.floor(sy)}`, c);
    }
  // Contorno escuro em volta da miniatura inteira (como os objetos da arte).
  const outline = new Set();
  for (const key of fig.keys()) {
    const [cx, cy] = key.split(",").map(Number);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = `${cx + dx},${cy + dy}`;
      if (!fig.has(k)) outline.add(k);
    }
  }
  for (const k of outline) {
    const [cx, cy] = k.split(",").map(Number);
    cell(cx, cy, OUTLINE);
  }
  for (const [k, c] of fig) {
    const [cx, cy] = k.split(",").map(Number);
    cell(cx, cy, c);
  }
}

await sharp(out, { raw: { width: LW, height: LH, channels: 4 } }).png().toFile(OUT);
const r3 = (v) => Math.round(v * 1000) / 1000;
console.log("camada", JSON.stringify({ left: r3((X0 / W) * 100), top: r3((Y0 / H) * 100), width: r3((LW / W) * 100), height: r3((LH / H) * 100) }));
