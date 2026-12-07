// 4º papel preso na lateral da mesa (rascunho 4), no vão entre os dois papéis
// da esquerda e o da direita. Camada em pixel art por cima da arte (papel com
// borda irregular, contorno, sombra e fita) + o papel acrescentado à máscara dos
// rascunhos (sketches.png), para o rascunho ser desenhado nele como nos outros.
// A imagem-base não muda.
// Uso: node scripts/make-paper4.mjs
// Imprime o rect da camada e o quad (em fração de art.rect) para hotspots.ts.
import sharp from "sharp";

const SRC = "art-source/room-empty.png";
const MASK = "public/scene/masks/sketches.png";
const OUT = "public/scene/paper4.png";
const IW = 4128;
const IH = 2304;
const P = 6; // pixel da arte

// art.rect dos rascunhos (px da imagem-base), como em hotspots.ts.
const ART = { left: 23.11, top: 70.009, width: 9.787, height: 16.884 };
const AX = (ART.left / 100) * IW;
const AY = (ART.top / 100) * IH;
const AW = (ART.width / 100) * IW;
const AH = (ART.height / 100) * IH;

// Cantos do papel (px da imagem-base): topo descendo para a direita, como a
// borda da mesa e o papel da direita.
const QUAD = [
  [1134, 1716],
  [1230, 1748],
  [1228, 1944],
  [1131, 1914],
];

// Região da camada (múltiplos do pixel da arte).
const X0 = 1104;
const Y0 = 1692;
const X1 = 1254;
const Y1 = 1968;
const LW = X1 - X0;
const LH = Y1 - Y0;

const { data: base } = await sharp(SRC).removeAlpha().raw().toBuffer({ resolveWithObject: true });

function inside([x, y], q) {
  let c = false;
  for (let i = 0, j = q.length - 1; i < q.length; j = i++) {
    const [xi, yi] = q[i];
    const [xj, yj] = q[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c;
  }
  return c;
}

// Grade de células (1 célula = 1 pixel da arte).
const CW = LW / P;
const CH = LH / P;
const cell = new Uint8Array(CW * CH); // 0 nada, 1 papel, 2 contorno, 3 sombra, 4 fita
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
for (let cy = 0; cy < CH; cy++)
  for (let cx = 0; cx < CW; cx++) if (inside([X0 + cx * P + P / 2, Y0 + cy * P + P / 2], QUAD)) cell[cy * CW + cx] = 1;
// Borda irregular (papel arrancado/amassado): tira algumas células da borda.
const at = (cx, cy) => (cx < 0 || cy < 0 || cx >= CW || cy >= CH ? 0 : cell[cy * CW + cx]);
const edge = [];
for (let cy = 0; cy < CH; cy++)
  for (let cx = 0; cx < CW; cx++)
    if (at(cx, cy) === 1 && [at(cx - 1, cy), at(cx + 1, cy), at(cx, cy - 1), at(cx, cy + 1)].includes(0)) edge.push(cy * CW + cx);
for (const k of edge) if (rnd() < 0.12) cell[k] = 0;
// Fita no topo, no meio, atravessando a borda de cima.
const tape = [];
{
  const [tl, tr] = QUAD;
  const mx = (tl[0] + tr[0]) / 2;
  const my = (tl[1] + tr[1]) / 2;
  const tcx = Math.round((mx - X0) / P) - 1;
  const tcy = Math.round((my - Y0) / P) - 1;
  for (let dy = -1; dy < 3; dy++) for (let dx = 0; dx < 3; dx++) tape.push([tcx + dx, tcy + dy + (dx === 2 ? 1 : 0)]);
}
// Contorno: células vazias encostadas no papel.
const paperAt = (cx, cy) => at(cx, cy) === 1;
for (let cy = 0; cy < CH; cy++)
  for (let cx = 0; cx < CW; cx++)
    if (at(cx, cy) === 0 && [paperAt(cx - 1, cy), paperAt(cx + 1, cy), paperAt(cx, cy - 1), paperAt(cx, cy + 1)].some(Boolean))
      cell[cy * CW + cx] = 2;
// Sombra: o papel projetado um pouco para a esquerda e para baixo (luz da janela, à direita).
for (let cy = CH - 1; cy >= 0; cy--)
  for (let cx = 0; cx < CW; cx++) if (at(cx, cy) === 0 && at(cx + 1, cy - 1)) cell[cy * CW + cx] = 3;
for (const [cx, cy] of tape) if (cx >= 0 && cy >= 0 && cx < CW && cy < CH) cell[cy * CW + cx] = 4;

// Pinta a camada.
const out = Buffer.alloc(LW * LH * 4);
const PAPER = [126, 124, 138];
const OUTLINE = [36, 18, 36];
const TAPE = [[188, 104, 60], [158, 84, 52]];
for (let cy = 0; cy < CH; cy++)
  for (let cx = 0; cx < CW; cx++) {
    const t = cell[cy * CW + cx];
    if (!t) continue;
    for (let y = cy * P; y < cy * P + P; y++)
      for (let x = cx * P; x < cx * P + P; x++) {
        const o = (y * LW + x) * 4;
        const bi = ((Y0 + y) * IW + (X0 + x)) * 3;
        let c;
        if (t === 1) {
          // Leve sombreado: mais claro em cima, um pouco mais escuro à esquerda.
          const k = 1.04 - (cy / CH) * 0.08 - (cx < CW * 0.35 ? 0.03 : 0);
          c = PAPER.map((v) => v * k);
        } else if (t === 2) c = OUTLINE;
        else if (t === 3) c = [base[bi] * 0.62, base[bi + 1] * 0.62, base[bi + 2] * 0.66];
        else c = TAPE[cell[(cy + 1) * CW + cx] === 4 ? 0 : 1];
        out[o] = Math.round(c[0]);
        out[o + 1] = Math.round(c[1]);
        out[o + 2] = Math.round(c[2]);
        out[o + 3] = 255;
      }
  }
await sharp(out, { raw: { width: LW, height: LH, channels: 4 } }).png().toFile(OUT);

// Máscara: acrescenta o interior do papel (sem a fita) à máscara dos rascunhos.
// A máscara original (3 papéis) é guardada na 1ª vez, para o script poder rodar de novo.
const fs = await import("node:fs");
const ORIGINAL = "art-source/sketches-mask-3-papers.png";
if (!fs.existsSync(ORIGINAL)) fs.copyFileSync(MASK, ORIGINAL);
const mask = await sharp(ORIGINAL).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const MW = mask.info.width;
const MH = mask.info.height;
const md = mask.data;
for (let cy = 0; cy < CH; cy++)
  for (let cx = 0; cx < CW; cx++) {
    if (cell[cy * CW + cx] !== 1) continue;
    for (let y = cy * P; y < cy * P + P; y++)
      for (let x = cx * P; x < cx * P + P; x++) {
        const mx = Math.round(((X0 + x - AX) / AW) * MW);
        const my = Math.round(((Y0 + y - AY) / AH) * MH);
        if (mx < 0 || my < 0 || mx >= MW || my >= MH) continue;
        const o = (my * MW + mx) * 4;
        md[o] = md[o + 1] = md[o + 2] = 255;
        md[o + 3] = 255;
      }
  }
await sharp(md, { raw: { width: MW, height: MH, channels: 4 } }).png().toFile(MASK);

const r = (v) => Math.round(v * 1000) / 1000;
console.log("camada", JSON.stringify({ left: r((X0 / IW) * 100), top: r((Y0 / IH) * 100), width: r((LW / IW) * 100), height: r((LH / IH) * 100) }));
console.log("quad", JSON.stringify(QUAD.map(([x, y]) => [r((x - AX) / AW), r((y - AY) / AH)])));
