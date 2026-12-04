// Gera os sprites dos dedos que digitam, usados por TypingHands.
// Para cada grupo de dedos:
//   <id>.png       — só os dedos (alfa), recortados da arte
//   <id>-clean.png — o mesmo retângulo com o teclado reconstruído por baixo
//                    (copiando o padrão das teclas ao lado), para os dedos
//                    poderem se mexer sem deixar "rastro".
// Uso: node scripts/measure-hands.mjs art-source/room-empty.png public/scene/hands [preview-dir]
// Imprime os rects (%) para colar em src/data/scene-extras.ts.
import sharp from "sharp";

const [src, outDir, previewDir] = process.argv.slice(2);

// Coordenadas na imagem 4128x2304.
const HAND_BOX = [1800, 1405, 2200, 1600]; // mão + começo do antebraço
const FINGERS = [
  { id: "fingers-a", box: [1876, 1424, 1952, 1478] }, // dedos de cima
  { id: "fingers-b", box: [1808, 1466, 1888, 1532] }, // dedos de baixo
];
/** Distância entre teclas iguais (medida por correlação): à esquerda e um pouco abaixo. */
const KEY_PITCH = [-54, 6];
/**
 * Junto às bordas direita e de baixo os dedos continuam na mão: ali o fundo
 * fica com a mão original (o dedo "estica" ao levantar, em vez de abrir buraco).
 */
const ATTACHED_MARGIN = 10;

const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
const W = info.width;
const H = info.height;
const at = (x, y) => (y * W + x) * 3;
const isSkin = (x, y) => {
  const i = at(x, y);
  const r = data[i], g = data[i + 1], b = data[i + 2];
  return r > 140 && r - g > 25 && r - g < 85 && g >= b - 15 && r - b < 125;
};

// Máscara da mão: pele dentro da caixa, dilatada 3px (leva o contorno), maior bloco.
let hand = new Uint8Array(W * H);
for (let y = HAND_BOX[1]; y <= HAND_BOX[3]; y++)
  for (let x = HAND_BOX[0]; x <= HAND_BOX[2]; x++) if (isSkin(x, y)) hand[y * W + x] = 1;
{
  const grown = new Uint8Array(hand);
  for (let y = HAND_BOX[1]; y <= HAND_BOX[3]; y++)
    for (let x = HAND_BOX[0]; x <= HAND_BOX[2]; x++) {
      if (!hand[y * W + x]) continue;
      for (let dy = -3; dy <= 3; dy++) for (let dx = -3; dx <= 3; dx++) grown[(y + dy) * W + x + dx] = 1;
    }
  const label = new Int32Array(W * H);
  let best = 0, bestSize = 0, next = 0;
  for (let y = HAND_BOX[1]; y <= HAND_BOX[3]; y++)
    for (let x = HAND_BOX[0]; x <= HAND_BOX[2]; x++) {
      const i0 = y * W + x;
      if (!grown[i0] || label[i0]) continue;
      next++;
      let size = 0;
      const st = [i0];
      label[i0] = next;
      while (st.length) {
        const i = st.pop();
        size++;
        const ix = i % W, iy = (i / W) | 0;
        for (const [j, jx, jy] of [[i - 1, ix - 1, iy], [i + 1, ix + 1, iy], [i - W, ix, iy - 1], [i + W, ix, iy + 1]]) {
          if (jx < HAND_BOX[0] || jx > HAND_BOX[2] || jy < HAND_BOX[1] || jy > HAND_BOX[3]) continue;
          if (grown[j] && !label[j]) { label[j] = next; st.push(j); }
        }
      }
      if (size > bestSize) { bestSize = size; best = next; }
    }
  hand = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) if (label[i] === best) hand[i] = 1;
}

const pct = (v, t) => Math.round((v / t) * 10000) / 100;
const out = [];
const previews = [];
for (const f of FINGERS) {
  const [x0, y0, x1, y1] = f.box;
  const w = x1 - x0, h = y1 - y0;
  const sprite = Buffer.alloc(w * h * 4);
  const clean = Buffer.alloc(w * h * 3);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const gx = x + x0, gy = y + y0;
      const i = at(gx, gy);
      const k4 = (y * w + x) * 4, k3 = (y * w + x) * 3;
      const on = hand[gy * W + gx];
      sprite[k4] = data[i]; sprite[k4 + 1] = data[i + 1]; sprite[k4 + 2] = data[i + 2]; sprite[k4 + 3] = on ? 255 : 0;
      let si = i;
      if (on && x < w - ATTACHED_MARGIN && y < h - ATTACHED_MARGIN) {
        // Procura a tecla equivalente fora da mão.
        for (let k = 1; k <= 6; k++) {
          const sx = gx + KEY_PITCH[0] * k, sy = gy + KEY_PITCH[1] * k;
          if (!hand[sy * W + sx]) { si = at(sx, sy); break; }
        }
      }
      clean[k3] = data[si]; clean[k3 + 1] = data[si + 1]; clean[k3 + 2] = data[si + 2];
    }
  await sharp(sprite, { raw: { width: w, height: h, channels: 4 } }).png({ compressionLevel: 9 }).toFile(`${outDir}/${f.id}.png`);
  await sharp(clean, { raw: { width: w, height: h, channels: 3 } }).png({ compressionLevel: 9 }).toFile(`${outDir}/${f.id}-clean.png`);
  previews.push({ f, w, h, clean });
  out.push({ id: f.id, widthPx: w, heightPx: h, rect: { left: pct(x0, W), top: pct(y0, H), width: pct(w, W), height: pct(h, H) } });
}
console.log(JSON.stringify(out, null, 1));

if (previewDir) {
  // Prévia: a área da mão com os dedos substituídos pelo teclado reconstruído.
  const [x0, y0, x1, y1] = HAND_BOX;
  const w = x1 - x0, h = y1 - y0;
  const comps = previews.map((p) => ({
    input: p.clean, raw: { width: p.w, height: p.h, channels: 3 }, left: p.f.box[0] - x0, top: p.f.box[1] - y0,
  }));
  const base = await sharp(src).extract({ left: x0, top: y0, width: w, height: h }).removeAlpha().png().toBuffer();
  const composed = await sharp(base).composite(comps).png().toBuffer();
  await sharp(composed).resize(w * 3, null, { kernel: "nearest" }).png().toFile(`${previewDir}/hands-clean.png`);
}
