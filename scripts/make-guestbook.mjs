// Caderno de RECADOS deitado na mesa (à direita, entre o celular e o copo), SEM
// alterar a imagem-base: gera uma camada (PNG com alfa) desenhada por cima da cena.
// Caderno de espiral com capa mostarda, etiqueta "RECADOS", folhas aparecendo na
// lateral da frente e marcadores coloridos saindo das páginas. Pixel de 3 px (meio
// pixel de arte, como as miniaturas), na perspectiva do tampo (a mesma do celular).
// Uso: node scripts/make-guestbook.mjs → imprime os rects para src/data.
import sharp from "sharp";

const SRC = "art-source/room-empty.png";
/** Camada do celular: a madeira dela substitui a mesa digitalizadora (fundo certo para a sombra). */
const PHONE = { src: "public/scene/phone-desk.png", left: 68.702, top: 57.552 };
const OUT = "public/scene/guestbook.png";

const base = await sharp(SRC).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const W = base.info.width;
const H = base.info.height;
const data = base.data;
{
  // Junta a camada do celular na cópia em memória (a imagem-base não muda).
  const ph = await sharp(PHONE.src).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const px = Math.round((PHONE.left / 100) * W);
  const py = Math.round((PHONE.top / 100) * H);
  for (let y = 0; y < ph.info.height; y++)
    for (let x = 0; x < ph.info.width; x++) {
      const s = (y * ph.info.width + x) * 4;
      if (ph.data[s + 3] < 128) continue;
      const d = ((py + y) * W + px + x) * 4;
      data[d] = ph.data[s];
      data[d + 1] = ph.data[s + 1];
      data[d + 2] = ph.data[s + 2];
    }
}
const at = (x, y) => (y * W + x) * 4;

// Área da camada (px da imagem-base), alinhada à grade de 6 px da arte.
const X0 = 3096;
const Y0 = 1374;
const X1 = 3426;
const Y1 = 1530;
const LW = X1 - X0;
const LH = Y1 - Y0;
const CELL = 3;

// Plano da mesa (o mesmo de make-phone.mjs): E1 = 1 unidade ao longo da mesa,
// E2 = 1 unidade em direção à câmera (encurtada pela perspectiva).
const E1 = [1, -0.07];
const E2 = [0.26, 0.45];
const NW = 210; // largura (ao longo da mesa)
const NL = 150; // comprimento (em direção à câmera)
const CENTER = [3268, 1452];
const AX = [NW * E1[0], NW * E1[1]];
const BX = [NL * E2[0], NL * E2[1]];
const P0 = [CENTER[0] - AX[0] / 2 - BX[0] / 2, CENTER[1] - AX[1] / 2 - BX[1] / 2];
const DET = AX[0] * BX[1] - AX[1] * BX[0];
/** px da imagem-base → (U, V) do caderno, em unidades (U: 0–NW, V: 0–NL). */
const toLocal = (x, y) => {
  const dx = x - P0[0];
  const dy = y - P0[1];
  return [((dx * BX[1] - dy * BX[0]) / DET) * NW, ((AX[0] * dy - AX[1] * dx) / DET) * NL];
};
/** (U, V) → px da imagem-base. */
const toScene = (U, V) => [P0[0] + (U / NW) * AX[0] + (V / NL) * BX[0], P0[1] + (U / NW) * AX[1] + (V / NL) * BX[1]];
/** Espessura (capas + folhas): a lateral da frente aparece logo abaixo. */
const THICK = 9;

const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const C = {
  outline: hex("#3a2610"),
  cover: hex("#d49b35"),
  coverLight: hex("#e9b84f"),
  coverDark: hex("#a8741f"),
  label: hex("#f3ebd7"),
  labelEdge: hex("#8a6428"),
  ink: hex("#2a1a0c"),
  page: hex("#efe6cf"),
  pageLine: hex("#d3c7a8"),
  ring: hex("#3b3e47"),
  ringLight: hex("#a3a9b5"),
  tabs: [hex("#e8668f"), hex("#5aa7e3"), hex("#6cbf5f")],
};
const shade = (rgb, k) => rgb.map((v) => Math.max(0, Math.min(255, Math.round(v * k))));

const inCover = (U, V) => {
  if (U < 0 || U > NW || V < 0 || V > NL) return false;
  // Cantos da frente arredondados (os de trás ficam na espiral).
  const cu = U < 4 || U > NW - 4;
  return !(cu && V > NL - 4);
};
/** Argolas da espiral: na borda de trás, saindo um pouco da capa. */
const RING_STEP = 14;
const RING_W = 7;
const ringAt = (U, V) => {
  if (U < 8 || U > NW - 8 || V < -12 || V > 9) return null;
  const k = (U - 8) % RING_STEP;
  if (k > RING_W) return null;
  return V < -3 ? "light" : "dark";
};
/** Marcadores saindo da frente (entre as folhas). */
const TABS = [
  { u0: 34, u1: 52 },
  { u0: 92, u1: 110 },
  { u0: 150, u1: 168 },
];
const TAB_OUT = 34;

const out = Buffer.alloc(LW * LH * 4);
const put = (x, y, rgb) => {
  if (x < 0 || y < 0 || x >= LW || y >= LH) return;
  const o = (y * LW + x) * 4;
  out[o] = rgb[0];
  out[o + 1] = rgb[1];
  out[o + 2] = rgb[2];
  out[o + 3] = 255;
};
const fillCell = (cx, cy, rgb) => {
  for (let dy = 0; dy < CELL; dy++) for (let dx = 0; dx < CELL; dx++) put(cx * CELL + dx, cy * CELL + dy, rgb);
};
const baseAt = (x, y) => {
  const i = at(x + X0, y + Y0);
  return [data[i], data[i + 1], data[i + 2]];
};

const cols = Math.ceil(LW / CELL);
const rows = Math.ceil(LH / CELL);
let bx0 = Infinity;
let by0 = Infinity;
let bx1 = -Infinity;
let by1 = -Infinity;
const mark = (cx, cy) => {
  bx0 = Math.min(bx0, X0 + cx * CELL);
  by0 = Math.min(by0, Y0 + cy * CELL);
  bx1 = Math.max(bx1, X0 + (cx + 1) * CELL);
  by1 = Math.max(by1, Y0 + (cy + 1) * CELL);
};

for (let cy = 0; cy < rows; cy++)
  for (let cx = 0; cx < cols; cx++) {
    const x = X0 + cx * CELL + CELL / 2;
    const y = Y0 + cy * CELL + CELL / 2;
    const [U, V] = toLocal(x, y);
    // 1. Argolas da espiral (por cima de tudo, na borda de trás).
    const ring = ringAt(U, V);
    if (ring) {
      fillCell(cx, cy, ring === "light" ? C.ringLight : C.ring);
      mark(cx, cy);
      continue;
    }
    // 2. Capa (face de cima).
    if (inCover(U, V)) {
      const edge = U < 2.5 || U > NW - 2.5 || V < 2.5 || V > NL - 2.5;
      let c = edge ? C.outline : U > NW - 10 ? C.coverLight : C.cover;
      // Furos da espiral na capa.
      if (!edge && V >= 9 && V < 13 && U >= 8 && U <= NW - 8 && (U - 8) % RING_STEP <= RING_W) c = C.coverDark;
      // Veio leve do papelão da capa.
      if (c === C.cover && Math.floor(V / 8) % 3 === 1 && Math.floor((U + V * 2) / 23) % 4 === 0) c = shade(C.cover, 0.94);
      fillCell(cx, cy, c);
      mark(cx, cy);
      continue;
    }
    // 3. Marcadores saindo da frente, entre as folhas (na frente da lateral).
    const [Ut, Vt] = toLocal(x, y - THICK / 2);
    if (Vt > NL - 2 && Vt < NL + TAB_OUT) {
      const tab = TABS.findIndex((tb) => Ut >= tb.u0 && Ut <= tb.u1);
      if (tab >= 0) {
        const c = C.tabs[tab];
        const edge = Ut < TABS[tab].u0 + 2 || Ut > TABS[tab].u1 - 2 || Vt > NL + TAB_OUT - 3;
        fillCell(cx, cy, edge ? shade(c, 0.62) : c);
        mark(cx, cy);
        continue;
      }
    }
    // 4. Lateral (espessura): capa de cima, folhas e capa de baixo.
    let depth = 0;
    for (let t = 1; t <= THICK; t++) {
      const [Us, Vs] = toLocal(x, y - t);
      if (inCover(Us, Vs)) {
        depth = t;
        break;
      }
    }
    if (depth) {
      const [Us] = toLocal(x, y - depth);
      const lit = Us > NW - 12;
      let c;
      if (depth <= 2) c = C.coverDark;
      else if (depth >= THICK - 1) c = shade(C.coverDark, 0.78);
      else c = Math.floor(depth / 2) % 2 ? C.pageLine : C.page;
      fillCell(cx, cy, lit ? shade(c, 1.08) : c);
      mark(cx, cy);
      continue;
    }
    // 5. Sombra no tampo (luz da luminária atrás, à direita): à esquerda e na frente.
    const [Ush, Vsh] = toLocal(x + 6, y - THICK - 5);
    if (inCover(Ush, Vsh)) {
      const [r, g, b] = baseAt(cx * CELL + 1, cy * CELL + 1);
      fillCell(cx, cy, [r * 0.62, g * 0.62, b * 0.62].map(Math.round));
      continue;
    }
  }

// ---------------------------------------------------------------- etiqueta "RECADOS"
// Fonte 3×5 (cada pixel da fonte = 1 célula de 3 px). Etiqueta e letras retas: a
// inclinação da mesa é pequena e, em degraus, as letras ficavam tortas.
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
// Centro da etiqueta na capa.
const [lcx, lcy] = toScene(NW / 2, NL * 0.5);
const startCx = Math.round((lcx - X0) / CELL - textW / 2);
const baseCy = Math.round((lcy - Y0) / CELL - 2.5);
const slopeCells = () => 0;
// Etiqueta: um retângulo claro em volta do texto (2 células de margem).
for (let i = -3; i < textW + 3; i++) {
  const cx = startCx + i;
  const off = slopeCells(cx);
  for (let j = -3; j < 5 + 3; j++) {
    const cy = baseCy + off + j;
    const edge = i === -3 || i === textW + 2 || j === -3 || j === 5 + 2;
    fillCell(cx, cy, edge ? C.labelEdge : C.label);
  }
}
TEXT.split("").forEach((ch, li) => {
  const glyph = FONT[ch];
  const cx0 = startCx + li * 4;
  const off = slopeCells(cx0 + 1);
  glyph.forEach((row, gy) =>
    row.split("").forEach((bit, gx) => {
      if (bit === "1") fillCell(cx0 + gx, baseCy + off + gy, C.ink);
    }),
  );
});

await sharp(out, { raw: { width: LW, height: LH, channels: 4 } }).png().toFile(OUT);

const r3 = (v) => Math.round(v * 1000) / 1000;
const pct = (x, y, w, h) => ({ left: r3((x / W) * 100), top: r3((y / H) * 100), width: r3((w / W) * 100), height: r3((h / H) * 100) });
console.log("camada", JSON.stringify(pct(X0, Y0, LW, LH)));
console.log("caderno (hotspot)", JSON.stringify(pct(bx0 - 6, by0 - 6, bx1 - bx0 + 12, by1 - by0 + 12)));
