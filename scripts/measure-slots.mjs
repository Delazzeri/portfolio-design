// Detecta a área de cada "slot" (quadro, tela, mural) por flood fill a partir de uma semente.
// Uso: node scripts/measure-slots.mjs art-source/room-empty.png public/scene/masks preview.png art-source/room-filled.png
// Gera uma máscara PNG por área e imprime os rects (%) para colar em src/data/hotspots.ts.
// sharp já vem instalado como dependência do Next (não é dependência direta do projeto).
import sharp from "sharp";
const [src, outDir, preview, ref] = process.argv.slice(2);
// sementes em coordenadas da imagem 4128x2304; tolerâncias: global (vs. semente) e passo (vs. vizinho)
const SLOTS = [
  { id: "frame-a", seed: [1000, 384], tg: 90, ts: 18 },
  { id: "frame-b", seed: [1400, 384], tg: 140, ts: 40 },
  { id: "frame-c", seed: [1408, 720], tg: 140, ts: 40 },
  { id: "frame-d", seed: [2768, 352], tg: 90, ts: 18 },
  { id: "frame-e", seed: [2768, 672], tg: 90, ts: 18 },
  { id: "board", seed: [288, 720], tg: 120, ts: 40 },
  { id: "screen-l", seed: [1760, 1040], tg: 60, ts: 14, limit: [1330, 760, 2215, 1300] },
  { id: "screen-r", seed: [2900, 1000], tg: 70, ts: 14, limit: [2225, 760, 3010, 1214], exclude: { seed: [2448, 960], t: 45, maxX: 2790 } },
];
(async () => {
  const { data, info } = await sharp(src).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = info.width, H = info.height;
  const REF = (await sharp(ref).removeAlpha().raw().toBuffer({ resolveWithObject: true })).data;
  const same = (i) => Math.abs(data[i*3]-REF[i*3]) + Math.abs(data[i*3+1]-REF[i*3+1]) + Math.abs(data[i*3+2]-REF[i*3+2]);
  const px = (i) => [data[i * 3], data[i * 3 + 1], data[i * 3 + 2]];
  const dist = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]);
  const overlay = Buffer.alloc(W * H * 4);
  const colors = [[255,0,0],[0,255,0],[0,128,255],[255,255,0],[255,0,255],[0,255,255],[255,128,0],[128,0,255]];
  const result = [];
  for (const [n, s] of SLOTS.entries()) {
    const seedI = s.seed[1] * W + s.seed[0];
    const seedC = px(seedI);
    const mask = new Uint8Array(W * H);
    const stack = [seedI];
    mask[seedI] = 1;
    let minX = W, minY = H, maxX = 0, maxY = 0;
    while (stack.length) {
      const i = stack.pop();
      const x = i % W, y = (i / W) | 0;
      if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y;
      const c = px(i);
      for (const j of [i - 1, i + 1, i - W, i + W]) {
        if (j < 0 || j >= W * H || mask[j]) continue;
        if (Math.abs((j % W) - x) > 1) continue;
        if (s.limit) { const jx = j % W, jy = (j / W) | 0; if (jx < s.limit[0] || jx > s.limit[2] || jy < s.limit[1] || jy > s.limit[3]) continue; }
        const cj = px(j);
        if (dist(cj, seedC) <= s.tg && dist(cj, c) <= s.ts) { mask[j] = 1; stack.push(j); }
      }
    }
    if (s.exclude) {
      // "pessoa" = pixels que não mudam entre a cena vazia e a com conteúdo, conectados à semente
      const person = new Uint8Array(W * H);
      const ps = [s.exclude.seed[1] * W + s.exclude.seed[0]];
      while (ps.length) {
        const i = ps.pop(); if (person[i]) continue;
        const x = i % W, y = (i / W) | 0;
        if (x < s.limit[0] || x > s.limit[2] || y < s.limit[1] || y > s.limit[3]) continue;
        if (x > s.exclude.maxX) continue;
        if (same(i) > s.exclude.t) continue;
        person[i] = 1; ps.push(i - 1, i + 1, i - W, i + W);
      }
      // dilata 3px por segurança e remove da máscara
      const R = 3;
      for (let y = s.limit[1]; y <= s.limit[3]; y++) for (let x = s.limit[0]; x <= s.limit[2]; x++) {
        const i = y * W + x; if (!person[i]) continue;
        for (let dy = -R; dy <= R; dy++) for (let dx = -R; dx <= R; dx++) mask[(y + dy) * W + x + dx] = 0;
      }
      // recalcula bbox
      minX = W; minY = H; maxX = 0; maxY = 0;
      for (let y = s.limit[1]; y <= s.limit[3]; y++) for (let x = s.limit[0]; x <= s.limit[2]; x++) if (mask[y * W + x]) {
        if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
    }
    // fecha buracos internos: o que não é alcançável a partir da borda da bbox vira máscara
    const bw = maxX - minX + 1, bh = maxY - minY + 1;
    const outside = new Uint8Array(bw * bh);
    const st = [];
    for (let x = 0; x < bw; x++) for (const y of [0, bh - 1]) st.push(y * bw + x);
    for (let y = 0; y < bh; y++) for (const x of [0, bw - 1]) st.push(y * bw + x);
    while (st.length) {
      const k = st.pop();
      if (outside[k]) continue;
      const x = k % bw, y = (k / bw) | 0;
      if (mask[(y + minY) * W + x + minX]) continue;
      outside[k] = 1;
      if (x > 0) st.push(k - 1); if (x < bw - 1) st.push(k + 1); if (y > 0) st.push(k - bw); if (y < bh - 1) st.push(k + bw);
    }
    const alpha = Buffer.alloc(bw * bh * 4);
    let filled = 0;
    for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
      const k = y * bw + x, gi = (y + minY) * W + x + minX;
      const on = mask[gi] || !outside[k];
      if (on) { filled++; alpha[k * 4] = alpha[k * 4 + 1] = alpha[k * 4 + 2] = 255; alpha[k * 4 + 3] = 255;
        const col = colors[n]; overlay[gi * 4] = col[0]; overlay[gi * 4 + 1] = col[1]; overlay[gi * 4 + 2] = col[2]; overlay[gi * 4 + 3] = 140; }
    }
    await sharp(alpha, { raw: { width: bw, height: bh, channels: 4 } }).png({ compressionLevel: 9, palette: true, colours: 2 }).toFile(`${outDir}/${s.id}.png`);
    const pct = (v, t) => Math.round((v / t) * 10000) / 100;
    result.push({ id: s.id, seedColor: seedC, px: { x: minX, y: minY, w: bw, h: bh }, fill: (filled / (bw * bh)).toFixed(2),
      rect: { left: pct(minX, W), top: pct(minY, H), width: pct(bw, W), height: pct(bh, H) } });
  }
  console.log(JSON.stringify(result, null, 1));
  const comp = await sharp(src).composite([{ input: overlay, raw: { width: W, height: H, channels: 4 } }]).png().toBuffer();
  await sharp(comp).resize(1600).png().toFile(preview);
})();
