// Estante baixa da esquerda vira um guarda-roupa aberto (pedido do Eduardo):
// sem divisória nem prateleira do meio, um varão só de ponta a ponta e as
// roupas (moletons e camisetas) penduradas DE LADO, grandes, quase encostando
// no chão. SEM alterar a imagem-base: gera uma camada PNG com o fundo do vão
// refeito e as roupas em pixel art (pixel de 3 px, como as miniaturas).
// Também grava src/data/wardrobe.json: a caixa de cada roupa (em % da cena),
// usada pelos botões do zoom (zoom/WardrobeView.tsx).
// Como os livros: com roupas importadas (catalog.roupas, seção "roupas" do
// import), desenha UMA roupa por peça, na cor e no tipo dela (garment). Sem
// roupas importadas, mostra um guarda-roupa de exemplo (cores fixas).
// Uso: node scripts/make-wardrobe.mjs (o import roda sozinho depois das roupas)
import fs from "node:fs";
import sharp from "sharp";

const SRC = "art-source/room-empty.png";
const OUT = "public/scene/wardrobe.png";
const JSON_OUT = "src/data/wardrobe.json";
const SP = 3;

const meta = await sharp(SRC).metadata();
const W = meta.width;
const H = meta.height;

// Camada (px da imagem-base).
const X0 = 0;
const Y0 = 1290;
const X1 = 800;
const Y1 = 1830;
const LW = X1 - X0;
const LH = Y1 - Y0;
const out = Buffer.alloc(LW * LH * 4);

const put = (gx, gy, [r, g, b]) => {
  const lx = gx - X0;
  const ly = gy - Y0;
  if (lx < 0 || ly < 0 || lx >= LW || ly >= LH) return;
  const o = (ly * LW + lx) * 4;
  out[o] = r;
  out[o + 1] = g;
  out[o + 2] = b;
  out[o + 3] = 255;
};
const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
const shade = (c, k) => c.map((v) => clamp(v * k));
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

// ---------------------------------------------------------------- 1. vão único
// Medidos na arte: borda de baixo da tábua de cima (sobe para a direita, como a
// estante) e o chão do vão. O poste da direita começa em x = 762.
const RIGHT = 762;
const topEdge = (x) => 1352 - 0.062 * x;
const floorEdge = (x) => 1803 - 0.01 * x;
const BACK = [50, 34, 45];
const OUTLINE = [20, 17, 26];
for (let x = 0; x < RIGHT; x++) {
  const t = Math.round(topEdge(x));
  const f = Math.round(floorEdge(x));
  for (let y = t; y < f; y++) {
    if (y < t + 3) {
      put(x, y, OUTLINE);
      continue;
    }
    // Sombra embaixo da tábua de cima; tábuas verticais do fundo.
    const k = 0.6 + 0.4 * Math.min(1, (y - t) / 70);
    const plank = x % 96 < 3 ? 0.82 : 1;
    const d = ((x * 7 + y * 13) % 5) - 2;
    put(x, y, shade(BACK, k * plank).map((v) => clamp(v + d * 0.6)));
  }
  // Linha do chão (encontro com a tábua de baixo).
  for (let y = f - 3; y < f; y++) put(x, y, OUTLINE);
}
// Fundo do vão encostado no poste da direita: sombra.
for (let x = RIGHT - 18; x < RIGHT; x++)
  for (let y = Math.round(topEdge(x)) + 3; y < Math.round(floorEdge(x)) - 3; y++) {
    const o = ((y - Y0) * LW + (x - X0)) * 4;
    const k = 0.7 + 0.3 * ((RIGHT - x) / 18);
    out[o] = clamp(out[o] * k);
    out[o + 1] = clamp(out[o + 1] * k);
    out[o + 2] = clamp(out[o + 2] * k);
  }

// ---------------------------------------------------------------- 2. células
const cells = new Map();
const setCell = (cx, cy, color) => cells.set(`${cx},${cy}`, color);
const flush = () => {
  for (const [k, c] of cells) {
    const [cx, cy] = k.split(",").map(Number);
    for (let y = 0; y < SP; y++) for (let x = 0; x < SP; x++) put(cx * SP + x, cy * SP + y, c);
  }
  cells.clear();
};
const rodY = (cx) => Math.round((topEdge(cx * SP) + 30) / SP);
const floorY = (cx) => Math.floor(floorEdge(cx * SP) / SP) - 1;

// Varão de ponta a ponta (segue a inclinação da tábua de cima).
const ROD_X1 = Math.floor(RIGHT / SP) - 1;
for (let x = 0; x <= ROD_X1; x++) {
  const y = rodY(x);
  setCell(x, y - 1, OUTLINE);
  setCell(x, y, [172, 172, 184]);
  setCell(x, y + 1, [108, 108, 122]);
  setCell(x, y + 2, OUTLINE);
}
// Suporte no poste da direita.
for (let dy = -3; dy <= 4; dy++) setCell(ROD_X1, rodY(ROD_X1) + dy, dy === -3 || dy === 4 ? OUTLINE : [76, 72, 84]);
setCell(ROD_X1 - 1, rodY(ROD_X1) - 3, OUTLINE);
setCell(ROD_X1 - 1, rodY(ROD_X1) + 4, OUTLINE);
flush();

// ---------------------------------------------------------------- 3. roupas de lado
/**
 * Uma roupa pendurada vista de lado (como num guarda-roupa: só a lateral
 * aparece, com a manga caída por cima). x0 = primeira coluna, w = largura,
 * do varão até quase o chão. Devolve a caixa em células.
 */
function garment(x0, w, type, colorHex, drop) {
  const hoodie = type === "hoodie";
  // Manga comprida, punho e barra canelados: moletom com capuz e sem capuz ("crew").
  const long = hoodie || type === "crew";
  // Preto puro sumiria no fundo escuro do vão: clareia até um preto de tecido.
  const raw = hex(colorHex);
  const lum = 0.299 * raw[0] + 0.587 * raw[1] + 0.114 * raw[2];
  const color = lum < 46 ? raw.map((c) => c + (46 - lum)) : raw;
  const xc = x0 + Math.floor(w / 2);
  const rod = rodY(xc);
  const top = rod + 4;
  const bottom = floorY(xc) - drop;
  const h = bottom - top;
  const own = new Map();
  const set = (u, v, c) => own.set(`${x0 + u},${top + v}`, c);

  // Gancho do cabide por cima do varão e a haste (o cabide fica de perfil).
  const metal = [196, 196, 204];
  for (const [dx, dy] of [[0, -3], [1, -3], [2, -2], [2, -1], [-1, -2]]) setCell(xc + dx, rod + dy, metal);
  for (let y = rod + 2; y < top; y++) setCell(xc, y, [150, 150, 160]);

  // Largura em cada linha: estreita no cabide, abre no ombro e cai reta.
  const halfAt = (v) => (w / 2) * (v < 12 ? 0.68 + 0.32 * Math.sqrt(v / 12) : 1 + Math.max(0, v - h * 0.7) * 0.004);
  const sleeveEnd = long ? Math.round(h * 0.72) : Math.round(h * 0.22);
  for (let v = 0; v < h; v++) {
    const hw = halfAt(v);
    for (let u = Math.floor(w / 2 - hw); u < Math.ceil(w / 2 + hw); u++) {
      if (v === h - 1 && (u + Math.floor(u / 3)) % 5 === 0) continue; // barra ondulada
      const rel = (u - (w / 2 - hw)) / (2 * hw); // 0 = costas, 1 = frente
      let k = 0.74 + 0.38 * rel; // luz da janela, à direita
      if (long && v >= h - 7) k *= u % 2 ? 0.88 : 0.8; // barra canelada
      if (!long && v >= h - 3) k *= 0.84;
      if (v > sleeveEnd + 3 && Math.abs(rel - 0.35) < 0.05 && Math.floor(v / 11) % 2 === 0) k *= 0.88; // dobra
      set(u, v, shade(color, k));
    }
  }
  // Manga caída por cima da lateral: mais clara, com costura e punho.
  const s0 = Math.round(w * 0.3);
  const s1 = Math.round(w * 0.82);
  for (let v = 8; v < sleeveEnd; v++) {
    // A manga desce um pouco para a frente.
    const shift = Math.round((v / sleeveEnd) * (long ? 1.5 : 0.8));
    const flare = long ? (v > sleeveEnd - 8 ? -1 : 0) : Math.round(((v - 8) / Math.max(1, sleeveEnd - 8)) * 1.5);
    const a0 = s0 + shift - (long ? 0 : flare);
    const a1 = s1 + shift + flare;
    for (let u = a0; u <= a1; u++) {
      let k = 0.9 + 0.3 * ((u - a0) / Math.max(1, a1 - a0));
      if (u === a0) k *= 0.62; // costura/sombra da manga
      if (long && v >= sleeveEnd - 7) k *= u % 2 ? 0.9 : 0.8; // punho
      if (!long && v >= sleeveEnd - 2) k *= 0.84;
      set(u, v, shade(color, k));
    }
    if (v === sleeveEnd - 1) for (let u = a0; u <= a1; u++) set(u, v + 1, shade(color, 0.55)); // sombra embaixo
  }
  if (hoodie) {
    // Capuz caído nas costas (lado esquerdo), saindo para fora, com a abertura escura.
    for (let v = 0; v < 22; v++)
      for (let u = -3; u < Math.ceil(w * 0.5); u++) {
        const r = ((u - w * 0.14) / (w * 0.36)) ** 2 + ((v - 9) / 11) ** 2;
        if (r >= 1) continue;
        const inner = ((u - w * 0.2) / (w * 0.17)) ** 2 + ((v - 8) / 6) ** 2 < 1;
        set(u, v, inner ? shade(color, 0.4) : shade(color, 0.66 + 0.1 * (u / w)));
      }
    // Cordão pendurado na frente.
    const sx = Math.ceil(w / 2 + halfAt(16));
    for (let v = 12; v < 34; v++) set(sx, v, [228, 224, 216]);
    set(sx, 34, [170, 166, 158]);
    // Bolso canguru: volume na frente.
    const p0 = Math.round(h * 0.55);
    const p1 = Math.round(h * 0.78);
    const fx = Math.ceil(w / 2 + halfAt(p0));
    for (let v = p0; v < p1; v++) {
      set(fx, v, shade(color, 1.02));
      set(fx - 1, v, shade(color, v === p0 || v === p1 - 1 ? 0.7 : 1.1));
    }
  } else if (long) {
    // Moletom sem capuz: gola careca canelada, mais larga e alta que a da camiseta.
    for (let v = 0; v < 3; v++)
      for (let u = Math.floor(w / 2) - 4; u <= Math.floor(w / 2) + 3; u++) set(u, v, shade(color, v === 2 ? 0.55 : u % 2 ? 0.8 : 0.7));
  } else {
    // Gola aparecendo no ombro.
    for (let u = Math.floor(w / 2) - 2; u <= Math.floor(w / 2) + 2; u++) set(u, 1, shade(color, 0.62));
  }

  // Contorno.
  for (const key of own.keys()) {
    const [x, y] = key.split(",").map(Number);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const n = `${x + dx},${y + dy}`;
      if (!own.has(n)) setCell(x + dx, y + dy, OUTLINE);
    }
  }
  for (const [key, c] of own) {
    const [x, y] = key.split(",").map(Number);
    setCell(x, y, c);
  }
  flush();
  const xs = [...own.keys()].map((k) => Number(k.split(",")[0]));
  const ys = [...own.keys()].map((k) => Number(k.split(",")[1]));
  return { x0: Math.min(...xs) - 1, y0: rod - 3, x1: Math.max(...xs) + 2, y1: Math.max(...ys) + 2 };
}

// Moletons e camisetas alternados, encostados uns nos outros. Desenhados da
// direita para a esquerda: a frente de cada roupa (manga, bolso, cordão) fica
// por cima das costas da vizinha. Começa mais para dentro: a borda esquerda da
// cena é cortada pelo enquadramento da webcam.
const EXAMPLE = [
  ["hoodie", "#1d1d22"], ["tee", "#ecebe4"], ["hoodie", "#7b7f88"], ["tee", "#26324f"],
  ["hoodie", "#6e2633"], ["tee", "#d9a441"], ["hoodie", "#e6dcc8"], ["tee", "#1d1d22"],
  ["hoodie", "#5d6b3f"], ["tee", "#b23a3a"], ["hoodie", "#26324f"], ["tee", "#8d9097"],
  ["hoodie", "#a3a6ad"], ["tee", "#3f6b4f"], ["hoodie", "#45474f"], ["tee", "#f3f2ee"],
  ["hoodie", "#d9a441"], ["tee", "#2f4a3a"], ["hoodie", "#1d1d22"], ["tee", "#e6dcc8"],
  ["hoodie", "#7b7f88"], ["tee", "#26324f"],
];
const catalog = JSON.parse(fs.readFileSync("src/data/catalog.json", "utf8"));
const real = (catalog.roupas ?? []).filter((r) => r.garment);
const ITEMS = real.length ? real.map((r) => [r.garment.type, r.garment.color]) : EXAMPLE;
const WIDTH = { hoodie: 19, crew: 19, tee: 16 };
const OVERLAP = 5;
const START = 12;
const END = ROD_X1 - 2;
// Passo entre roupas: espalhadas pelo varão inteiro. Poucas: mais afastadas
// (até uns 3 pixels de folga entre elas); muitas: mais apertadas (até mostrar
// 4 colunas de cada uma). Sem roupas importadas, o exemplo (encostadas) enche o
// varão e o que sobra fica de fora.
const steps = ITEMS.map(([type]) => WIDTH[type] - OVERLAP);
const need = steps.slice(0, -1).reduce((a, b) => a + b, 0) + WIDTH[ITEMS.at(-1)[0]];
const lastW = WIDTH[ITEMS.at(-1)[0]];
const squeeze = real.length && ITEMS.length > 1 ? Math.min(1.6, Math.max(4 / 14, (END - START - lastW) / (need - lastW))) : 1;
if (real.length && squeeze === 4 / 14) console.warn("Roupas demais para o varão: algumas passam do fim.");
const placed = [];
let x = START;
for (const [i, [type, color]] of ITEMS.entries()) {
  const w = WIDTH[type];
  if (!real.length && x + w > END) break;
  // Todas quase no chão (variação de 1 pixel, para não ficar duro).
  placed.push({ x: Math.round(x), w, type, color, drop: 3 + (placed.length % 2) });
  x += steps[i] * squeeze;
}
const boxes = placed
  .slice()
  .reverse()
  .map((g) => garment(g.x, g.w, g.type, g.color, g.drop))
  .reverse();

await sharp(out, { raw: { width: LW, height: LH, channels: 4 } }).png().toFile(OUT);

const r3 = (v) => Math.round(v * 1000) / 1000;
const pctBox = (b) => ({
  left: r3(((b.x0 * SP) / W) * 100),
  top: r3(((b.y0 * SP) / H) * 100),
  width: r3((((b.x1 - b.x0) * SP) / W) * 100),
  height: r3((((b.y1 - b.y0) * SP) / H) * 100),
});
fs.writeFileSync(JSON_OUT, JSON.stringify({ garments: boxes.map(pctBox) }, null, 2) + "\n");
console.log("camada", JSON.stringify({ left: r3((X0 / W) * 100), top: r3((Y0 / H) * 100), width: r3((LW / W) * 100), height: r3((LH / H) * 100) }));
console.log("roupas", boxes.length, real.length ? "(importadas)" : "(exemplo)", "até a coluna", Math.round(x), "de", ROD_X1);
