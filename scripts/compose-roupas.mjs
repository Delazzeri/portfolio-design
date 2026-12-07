// Uso: node scripts/compose-roupas.mjs (lê art-source/pecas/roupas/novas/*.png, PNG com fundo transparente).
// Depois, mover os originais para art-source/roupas-originais/ e rodar o import (seção roupas).
// Monta as roupas novas no estilo das que já estão no site:
// camiseta = fundo escuro em degradê (como a Roupa 2); canguru = fundo branco (como a Roupa 9).
import sharp from "sharp";
import fs from "node:fs";
const SRC = "art-source/pecas/roupas/novas/";
const OUT = "art-source/pecas/roupas/";
const cap = (s) => s[0].toUpperCase() + s.slice(1);
(async () => {
  for (const f of fs.readdirSync(SRC).filter((f) => /\.png$/i.test(f))) {
    const tee = /camiseta/i.test(f);
    const trimmed = await sharp(SRC + f).trim({ threshold: 1 }).png().toBuffer();
    const { width: tw, height: th } = await sharp(trimmed).metadata();
    const W = tee ? 2000 : 2400;
    const H = tee ? 2000 : 1800;
    const k = Math.min((W * (tee ? 0.78 : 0.82)) / tw, (H * (tee ? 0.78 : 0.82)) / th);
    const w = Math.round(tw * k);
    const h = Math.round(th * k);
    const art = await sharp(trimmed).resize(w, h, { kernel: "lanczos3" }).png().toBuffer();
    const left = Math.round((W - w) / 2);
    const top = Math.round((H - h) / 2);
    let bg;
    const layers = [];
    if (tee) {
      bg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="1" y2="0.35"><stop offset="0" stop-color="#3a3a3a"/><stop offset="0.45" stop-color="#202020"/><stop offset="1" stop-color="#121212"/></linearGradient>
          <radialGradient id="v" cx="0.5" cy="0.5" r="0.75"><stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.45"/></radialGradient>
        </defs>
        <rect width="100%" height="100%" fill="url(#g)"/><rect width="100%" height="100%" fill="url(#v)"/></svg>`);
      // Sombra suave embaixo da peça.
      const shadow = await sharp(art).ensureAlpha().linear([0, 0, 0, 0.55], [0, 0, 0, 0]).blur(28).png().toBuffer();
      layers.push({ input: shadow, left: left + 18, top: top + 34 });
    } else {
      bg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="100%" height="100%" fill="#fff"/></svg>`);
    }
    layers.push({ input: art, left, top });
    const name = cap(f);
    await sharp(bg).composite(layers).png().toFile(OUT + name);
    console.log(name, W, H, "arte", w, h);
  }
})();
