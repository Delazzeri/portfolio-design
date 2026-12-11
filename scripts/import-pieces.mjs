// Importa as artes que o Eduardo coloca em art-source/pecas para public/pieces
// e gera src/data/catalog.json (títulos, medidas, cores das lombadas…).
// - imagens → WebP (full + miniatura), em sRGB
// - PDFs do mural e capas em PDF → imagem (pdf-to-img)
// - livros: só uma PRÉVIA vai para o site (~20% das páginas, pdf-lib); a capa
//   vem de capa.png/jpg/pdf ou da 1ª página. lombada.png é IGNORADA: o Eduardo
//   preferiu as lombadas desenhadas pelo código (cor da capa + título)
// - mural: folha de adesivos (nome com "adesivo", ou em STICKER_SHEETS) é
//   recortada em adesivos soltos (scripts/stickers.mjs); adesivos avulsos em
//   mural/adesivos/ entram um por arquivo
// - monitor: cada pasta vira uma pasta da área de trabalho (número no começo do
//   nome = ordem, não aparece: "01_Vispe" → "Vispe"); dentro, cada
//   imagem/PDF é uma peça (PDF = galeria com todas as páginas); subpastas viram
//   pastas dentro da pasta (cada imagem dela, uma peça); arquivos soltos ficam
//   soltos na área de trabalho
// - sites: cada imagem é a captura da página inteira de um site ("01 Nome.png"),
//   cortada em blocos de 1800 px de altura (a tela rola e carrega aos poucos);
//   o link e a descrição ficam em src/data/sites.ts
// - agendas: capa aberta (contracapa à esquerda, frente à direita) vira frente +
//   contracapa; "contracapa NN.png/jpg" substitui a contracapa da "capa NN"
// Uso: node scripts/import-pieces.mjs                (refaz tudo; títulos extras em pieces.ts › DETAILS)
//      node scripts/import-pieces.mjs mural agendas  (só essas seções; o resto do catálogo fica)
import fs from "fs";
import { pdf } from "pdf-to-img";
import { PDFDocument } from "pdf-lib";
import sharp from "sharp";
import { splitStickerSheet } from "./stickers.mjs";

const SRC = "art-source/pecas/";
const OUT = "public/pieces/";
/** Fração do livro mostrada no site (e mínimo de páginas). */
const PREVIEW_SHARE = 0.2;
const PREVIEW_MIN = 6;

/** PDF só com as primeiras páginas (prévia). */
async function previewPdf(file, out, total) {
  const keep = Math.min(total, Math.max(PREVIEW_MIN, Math.round(total * PREVIEW_SHARE)));
  const src = await PDFDocument.load(fs.readFileSync(file), { ignoreEncryption: true });
  const doc = await PDFDocument.create();
  const pages = await doc.copyPages(src, Array.from({ length: keep }, (_, i) => i));
  pages.forEach((p) => doc.addPage(p));
  doc.setTitle("Prévia");
  const bytes = await doc.save({ useObjectStreams: true });
  fs.writeFileSync(out, bytes);
  // Prévia pesada (imagens grandes nas primeiras páginas): tenta a versão com
  // cada página em JPEG (~150 dpi) e fica com o arquivo menor.
  if (bytes.length > 3 * 1048576) {
    const raster = await PDFDocument.create();
    raster.setTitle("Prévia");
    let n = 0;
    for await (const png of await pdf(out, { scale: 2 })) {
      if (n++ >= keep) break;
      const m = await sharp(png).metadata();
      const jpg = await sharp(png).flatten({ background: "#ffffff" }).jpeg({ quality: 72, mozjpeg: true }).toBuffer();
      const img = await raster.embedJpg(jpg);
      // Mesmo tamanho de página do original (pontos = px / escala).
      const page = raster.addPage([m.width / 2, m.height / 2]);
      page.drawImage(img, { x: 0, y: 0, width: m.width / 2, height: m.height / 2 });
    }
    const rbytes = await raster.save({ useObjectStreams: true });
    if (rbytes.length < bytes.length) fs.writeFileSync(out, rbytes);
  }
  return keep;
}

const slugify = (s) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const ensure = (d) => fs.mkdirSync(d, { recursive: true });
const isImg = (f) => /\.(png|jpe?g)$/i.test(f);

/** Salva full + thumb em WebP; devolve as medidas do full. */
async function saveImage(input, slug, name, { full = 2000, thumb = 480, quality = 86, extract } = {}) {
  ensure(OUT + slug);
  let img = sharp(input, { limitInputPixels: false }).toColorspace("srgb");
  if (extract) img = img.extract(extract);
  const buf = await img.png().toBuffer();
  const f = await sharp(buf).resize(full, full, { fit: "inside", withoutEnlargement: true }).webp({ quality }).toFile(`${OUT}${slug}/${name}.webp`);
  await sharp(buf).resize(thumb, thumb, { fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toFile(`${OUT}${slug}/${name}-thumb.webp`);
  return { src: `/pieces/${slug}/${name}.webp`, thumb: `/pieces/${slug}/${name}-thumb.webp`, width: f.width, height: f.height };
}

async function renderPdfPage(file, scale) {
  const doc = await pdf(file, { scale });
  for await (const page of doc) return page;
  return null;
}

async function pdfInfo(file) {
  const doc = await pdf(file, { scale: 0.25 });
  let w = 0;
  let h = 0;
  for await (const page of doc) {
    const m = await sharp(page).metadata();
    w = m.width / 0.25;
    h = m.height / 0.25;
    break;
  }
  return { pages: doc.length, w, h };
}

/** Cor principal (média ponderada dos pixels, sem os quase pretos/brancos se der). */
async function mainColor(input) {
  const { data } = await sharp(input).resize(40, 40, { fit: "fill" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const buckets = new Map();
  for (let i = 0; i < data.length; i += 3) {
    const key = `${data[i] >> 5},${data[i + 1] >> 5},${data[i + 2] >> 5}`;
    const b = buckets.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
    b.n++;
    b.r += data[i];
    b.g += data[i + 1];
    b.b += data[i + 2];
    buckets.set(key, b);
  }
  const best = [...buckets.values()].sort((a, b) => b.n - a.n)[0];
  const c = [best.r / best.n, best.g / best.n, best.b / best.n].map(Math.round);
  const hex = "#" + c.map((v) => v.toString(16).padStart(2, "0")).join("");
  const lum = 0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2];
  return { color: hex, textColor: lum > 140 ? "#1b1b1b" : "#f2efe6" };
}

/**
 * Cor da roupa: a cor mais comum, sem o fundo (transparente, ou a cor da borda
 * da foto: mockups com fundo escuro, creme ou branco). Se a roupa tiver a cor do
 * fundo (camiseta preta em fundo preto), sobra o que tiver.
 */
async function garmentColor(input) {
  const N = 60;
  const { data } = await sharp(input, { limitInputPixels: false }).resize(N, N, { fit: "fill" }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const all = [];
  const border = [0, 0, 0, 0];
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] <= 128) continue;
    const p = [data[i], data[i + 1], data[i + 2]];
    all.push(p);
    const x = (i / 4) % N;
    const y = Math.floor(i / 4 / N);
    if (x < 2 || y < 2 || x >= N - 2 || y >= N - 2) {
      border[0] += p[0];
      border[1] += p[1];
      border[2] += p[2];
      border[3]++;
    }
  }
  const bg = border[3] ? border.slice(0, 3).map((v) => v / border[3]) : [255, 255, 255];
  const notBg = all.filter((p) => Math.hypot(p[0] - bg[0], p[1] - bg[1], p[2] - bg[2]) > 45);
  const px = notBg.length > all.length * 0.08 ? notBg : all;
  const buckets = new Map();
  for (const [r, g, b] of px) {
    const key = (r >> 5) + "," + (g >> 5) + "," + (b >> 5);
    const k = buckets.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
    k.n++;
    k.r += r;
    k.g += g;
    k.b += b;
    buckets.set(key, k);
  }
  const best = [...buckets.values()].sort((a, b) => b.n - a.n)[0] ?? { n: 1, r: 128, g: 128, b: 128 };
  return "#" + [best.r, best.g, best.b].map((v) => Math.round(v / best.n).toString(16).padStart(2, "0")).join("");
}

/**
 * Tipo da roupa desenhada no guarda-roupa, pelo nome do arquivo/pasta:
 * "canguru"/"hoodie"/"capuz" = moletom com capuz; "moletom"/"blusa"/"sweat" =
 * moletom sem capuz (gola careca); senão camiseta. GARMENT_TYPES corrige
 * arquivos cujo nome não diz (vistos nas fotos).
 */
const GARMENT_TYPES = { "Modelo 1.png": "crew", "Modelo 2.png": "crew", "Moletom_2 2026.png": "hoodie", "Moletom 01.png": "hoodie", "Moletom 02.png": "hoodie" };
const garmentType = (name) =>
  GARMENT_TYPES[name] ?? (/canguru|hoodie|capuz/i.test(name) ? "hoodie" : /moletom|blusa|sweat/i.test(name) ? "crew" : "tee");

const SECTIONS = ["quadros", "livros", "mural", "rascunhos", "monitor", "roupas", "tatuagem", "canecas", "canetas", "copos", "agendas", "sites"];
const only = process.argv.slice(2);
if (only.some((s) => !SECTIONS.includes(s))) throw new Error(`Seções: ${SECTIONS.join(", ")}`);
const run = (section) => only.length === 0 || only.includes(section);
/** Folhas de adesivos que não têm "adesivo" no nome. */
const STICKER_SHEETS = ["arte 06.pdf"];
const isSheet = (f) => /adesivo/i.test(f) || STICKER_SHEETS.includes(f);

const previous = fs.existsSync("src/data/catalog.json") ? JSON.parse(fs.readFileSync("src/data/catalog.json", "utf8")) : {};
const catalog = { quadros: [], livros: [], mural: [], adesivos: [], rascunhos: [], monitor: [], roupas: [], tatuagem: [], canecas: [], canetas: [], copos: [], agendas: [], sites: [] };
for (const key of Object.keys(catalog)) {
  const section = key === "adesivos" ? "mural" : key;
  if (!run(section)) catalog[key] = previous[key] ?? [];
}

// Quadros
if (run("quadros")) for (const [i, f] of fs.readdirSync(SRC + "quadros").filter(isImg).sort().entries()) {
  const slug = `quadro-${String(i + 1).padStart(2, "0")}`;
  const img = await saveImage(SRC + "quadros/" + f, slug, "01", { full: 2000, thumb: 400 });
  catalog.quadros.push({ slug, title: `Quadro ${i + 1}`, source: f, images: [img] });
  console.log("quadro", slug);
}

// Livros
if (run("livros")) for (const dir of fs.readdirSync(SRC + "livros").sort((a, b) => a.localeCompare(b, "pt"))) {
  const d = SRC + "livros/" + dir + "/";
  const files = fs.readdirSync(d);
  const bookPdf = files.find((f) => /\.pdf$/i.test(f) && f !== "capa.pdf");
  if (!bookPdf) continue;
  const slug = slugify(dir);
  ensure(OUT + slug);
  const info = await pdfInfo(d + bookPdf);
  if (fs.existsSync(OUT + slug + "/livro.pdf")) fs.unlinkSync(OUT + slug + "/livro.pdf");
  const previewPages = await previewPdf(d + bookPdf, OUT + slug + "/previa.pdf", info.pages);
  let coverInput;
  if (files.includes("capa.png")) coverInput = d + "capa.png";
  else if (files.includes("capa.jpg")) coverInput = d + "capa.jpg";
  else if (files.includes("capa.pdf")) coverInput = await renderPdfPage(d + "capa.pdf", 4);
  else coverInput = await renderPdfPage(d + bookPdf, 2.6);
  const cover = await saveImage(coverInput, slug, "capa", { full: 1600, thumb: 360 });
  const spine = await mainColor(coverInput);
  const thickness = Math.round(Math.min(1.6, Math.max(0.65, 0.6 + (info.pages / 240) * 1.0)) * 100) / 100;
  // Altura pela página (A5 menor que A4) + leve variação.
  const base = info.h < 700 ? 0.8 : 0.9;
  const height = Math.round((base + ((slug.length * 7) % 5) * 0.012) * 1000) / 1000;
  catalog.livros.push({
    slug,
    title: dir,
    pdf: `/pieces/${slug}/previa.pdf`,
    pages: info.pages,
    previewPages,
    pdfMB: Math.round((fs.statSync(OUT + slug + "/previa.pdf").size / 1048576) * 10) / 10,
    images: [cover],
    spine: { ...spine, thickness, height },
  });
  console.log("livro", slug, info.pages);
}

/** Imagem de PDF (1ª página) com o lado maior em `size` px. */
async function pdfImage(file, size) {
  const info = await pdfInfo(file);
  return renderPdfPage(file, size / Math.max(info.w, info.h));
}

// Mural (artes impressas; folhas de adesivos ficam de fora e viram adesivos)
const muralFiles = run("mural") ? fs.readdirSync(SRC + "mural").filter((f) => isImg(f) || /\.pdf$/i.test(f)).sort() : [];
for (const [i, f] of muralFiles.filter((f) => !isSheet(f)).entries()) {
  const slug = `mural-${String(i + 1).padStart(2, "0")}`;
  let input = SRC + "mural/" + f;
  if (/\.pdf$/i.test(f)) input = await pdfImage(input, 2600);
  const img = await saveImage(input, slug, "01", { full: 2000, thumb: 500 });
  catalog.mural.push({ slug, title: `Arte ${i + 1}`, source: f, images: [img] });
  console.log("mural", slug);
}

// Adesivos: folhas recortadas + avulsos (mural/adesivos/). PNG com alfa (borda de corte).
if (run("mural")) {
  const stickers = [];
  const loose = SRC + "mural/adesivos/";
  // Com adesivos avulsos na pasta (recortados pelo Eduardo), a folha não é mais
  // recortada: eles a substituem (2026-12-11). A folha continua fora do mural.
  const hasLoose = fs.existsSync(loose) && fs.readdirSync(loose).some(isImg);
  for (const f of hasLoose ? [] : muralFiles.filter(isSheet)) {
    // ~2400 px de largura (limiares do recorte calibrados para 1178 px: unit ≈ 2).
    const input = /\.pdf$/i.test(f) ? await pdfImage(SRC + "mural/" + f, 3400) : SRC + "mural/" + f;
    const m = await sharp(input).metadata();
    const parts = await splitStickerSheet(input, m.width / 1178);
    parts.forEach((buf, j) => stickers.push({ buf, source: `${f} #${j + 1}` }));
  }
  if (hasLoose)
    for (const f of fs.readdirSync(loose).filter(isImg).sort()) {
      const m = await sharp(loose + f).metadata();
      // Já recortado (com alfa): usa como está; com fundo branco: recorta.
      const buf = m.hasAlpha ? fs.readFileSync(loose + f) : (await splitStickerSheet(loose + f, m.width / 1178))[0];
      if (buf) stickers.push({ buf, source: "adesivos/" + f });
    }
  for (const [i, s] of stickers.entries()) {
    const slug = `adesivo-${String(i + 1).padStart(2, "0")}`;
    ensure(OUT + slug);
    const f = await sharp(s.buf).resize(1400, 1400, { fit: "inside", withoutEnlargement: true }).webp({ quality: 88, alphaQuality: 90 }).toFile(`${OUT}${slug}/01.webp`);
    await sharp(s.buf).resize(400, 400, { fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toFile(`${OUT}${slug}/01-thumb.webp`);
    catalog.adesivos.push({
      slug,
      title: `Adesivo ${i + 1}`,
      source: s.source,
      images: [{ src: `/pieces/${slug}/01.webp`, thumb: `/pieces/${slug}/01-thumb.webp`, width: f.width, height: f.height }],
    });
    console.log("adesivo", slug, s.source);
  }
}

// Rascunhos (papéis presos na lateral da mesa; os 3 primeiros aparecem)
const sketchDir = SRC + "rascunhos/";
if (run("rascunhos") && fs.existsSync(sketchDir))
  for (const [i, f] of fs.readdirSync(sketchDir).filter((f) => isImg(f) || /.pdf$/i.test(f)).sort().entries()) {
    const slug = `rascunho-${String(i + 1).padStart(2, "0")}`;
    const input = /.pdf$/i.test(f) ? await pdfImage(sketchDir + f, 2400) : sketchDir + f;
    const img = await saveImage(input, slug, "01", { full: 2000, thumb: 480 });
    catalog.rascunhos.push({ slug, title: `Rascunho ${i + 1}`, source: f, images: [img] });
    console.log("rascunho", slug);
  }

// Monitor (área de trabalho do monitor principal)
/** Todas as páginas de um PDF como imagens da peça. */
async function savePdfPages(file, slug) {
  const info = await pdfInfo(file);
  const scale = 2000 / Math.max(info.w, info.h);
  const images = [];
  let n = 0;
  for await (const page of await pdf(file, { scale })) {
    images.push(await saveImage(page, slug, String(++n).padStart(2, "0"), { full: 2000, thumb: 480 }));
  }
  return images;
}
/** Título a partir do nome do arquivo: sem extensão nem o formato no fim ("Cardápio JPEG"). */
const titleOf = (name) =>
  name.replace(/\.(png|jpe?g|pdf)$/i, "").replace(/\s+(png|jpe?g|pdf)$/i, "").replace(/_s(?=[\s_]|$)/g, "'s").replace(/_+/g, " ").replace(/\s+/g, " ").trim();
/**
 * Nome de pasta na área de trabalho: como `titleOf`, sem o número do começo, que
 * só dá a ordem ("02_Phill_s_Burguer" → "Phill's Burguer", "05_Aplicações_e_Posts"
 * → "Aplicações e Posts").
 */
const folderTitleOf = (name) => titleOf(name).replace(/^\d+\s*[-.]?\s+/, "");
const monitorDir = SRC + "monitor/";
if (run("monitor") && fs.existsSync(monitorDir)) {
  const isArt = (f) => isImg(f) || /.pdf$/i.test(f);
  const isDir = (p) => fs.statSync(p).isDirectory();
  const used = new Set();
  const uniqueSlug = (base) => {
    let slug = base;
    for (let i = 2; used.has(slug); i++) slug = base + "-" + i;
    used.add(slug);
    return slug;
  };
  /** Uma peça de um arquivo (imagem ou PDF) ou de uma pasta de imagens. */
  const byName = (a, b) => a.localeCompare(b, "pt", { numeric: true });
  /** Uma peça de um arquivo (imagem ou PDF), dentro de `folder` (e `subfolder`), se houver. */
  async function monitorPiece(path, name, folder, subfolder) {
    const where = [folder, subfolder].filter(Boolean).join(" ");
    const slug = uniqueSlug("monitor-" + slugify((where ? where + " " : "") + titleOf(name)).slice(0, 60));
    const images = /\.pdf$/i.test(name) ? await savePdfPages(path, slug) : [await saveImage(path, slug, "01", { full: 2000, thumb: 480 })];
    if (!images.length) return;
    catalog.monitor.push({
      slug,
      title: titleOf(name),
      source: [folder, subfolder, name].filter(Boolean).join("/"),
      ...(folder ? { folder: folderTitleOf(folder) } : {}),
      ...(subfolder ? { subfolder: folderTitleOf(subfolder) } : {}),
      images,
    });
    console.log("monitor", slug, images.length);
  }
  const top = fs.readdirSync(monitorDir).sort(byName);
  for (const name of top.filter((n) => isDir(monitorDir + n))) {
    const dir = monitorDir + name + "/";
    const entries = fs.readdirSync(dir).sort(byName);
    for (const g of entries.filter((g) => !isDir(dir + g) && isArt(g))) await monitorPiece(dir + g, g, name, null);
    // Subpastas (ex.: Logos, Posts): pastas dentro da pasta.
    for (const sub of entries.filter((g) => isDir(dir + g)))
      for (const g of fs.readdirSync(dir + sub).filter(isArt).sort(byName)) await monitorPiece(dir + sub + "/" + g, g, name, sub);
  }
  for (const name of top.filter((n) => !isDir(monitorDir + n) && isArt(n))) await monitorPiece(monitorDir + name, name, null);
}

// Roupas (guarda-roupa): cada imagem/PDF é uma peça; cada subpasta é uma peça
// com várias imagens (frente, costas, detalhes…), em ordem alfabética. Cada peça
// vira uma roupa pendurada, na cor da 1ª imagem e no tipo do nome (garmentType).
// Depois o guarda-roupa é redesenhado.
const clothesDir = SRC + "roupas/";
if (run("roupas") && fs.existsSync(clothesDir)) {
  const isArt = (f) => isImg(f) || /.pdf$/i.test(f);
  const entries = fs.readdirSync(clothesDir).filter((f) => isArt(f) || fs.statSync(clothesDir + f).isDirectory()).sort();
  for (const [i, f] of entries.entries()) {
    const slug = `roupa-${String(i + 1).padStart(2, "0")}`;
    const files = fs.statSync(clothesDir + f).isDirectory()
      ? fs.readdirSync(clothesDir + f).filter(isArt).sort().map((g) => clothesDir + f + "/" + g)
      : [clothesDir + f];
    const images = [];
    for (const [j, file] of files.entries()) {
      const input = /.pdf$/i.test(file) ? await pdfImage(file, 2400) : file;
      images.push(await saveImage(input, slug, String(j + 1).padStart(2, "0"), { full: 2000, thumb: 480 }));
    }
    if (!images.length) continue;
    const garment = {
      type: garmentType(f),
      color: await garmentColor(/.pdf$/i.test(files[0]) ? await pdfImage(files[0], 600) : files[0]),
    };
    catalog.roupas.push({ slug, title: `Roupa ${i + 1}`, source: f, images, garment });
    console.log("roupa", slug, images.length, catalog.roupas.at(-1)?.garment);
  }
}

// Tatuagem (braço do personagem): todas as imagens/PDFs da pasta = uma peça.
// O desenho do braço (make-tattoo.mjs) usa o arquivo com "braco"/"manga" no
// nome, ou o primeiro; ele vem primeiro na galeria.
const tattooDir = SRC + "tatuagem/";
if (run("tatuagem") && fs.existsSync(tattooDir)) {
  const all = fs.readdirSync(tattooDir).filter((f) => isImg(f) || /.pdf$/i.test(f)).sort();
  const main = all.find((f) => /bra[cç]o|manga/i.test(f)) ?? all[0];
  const files = main ? [main, ...all.filter((f) => f !== main)] : [];
  // Cada desenho é uma peça (2026-12-11): o do braço é "tatuagem" (o hotspot
  // aponta para ele); os outros, "tatuagem-<nome do arquivo>".
  fs.rmSync(OUT + "tatuagem", { recursive: true, force: true });
  for (const f of files) {
    const slug = f === main ? "tatuagem" : `tatuagem-${slugify(f.replace(/\.\w+$/, "").replace(/^tatuagem[_\s-]*/i, ""))}`;
    const input = /.pdf$/i.test(f) ? await pdfImage(tattooDir + f, 2400) : tattooDir + f;
    const img = await saveImage(input, slug, "01", { full: 2000, thumb: 480 });
    catalog.tatuagem.push({ slug, title: "Tatuagem", source: f, images: [img] });
    console.log("tatuagem", slug, f);
  }
}

// Canecas (estampa = textura da volta inteira: arte 1 na metade esquerda, arte 2 na direita)
if (run("canecas")) for (const [i, f] of fs.readdirSync(SRC + "canecas").filter(isImg).sort().entries()) {
  const slug = `caneca-${String(i + 1).padStart(2, "0")}`;
  const img = await saveImage(SRC + "canecas/" + f, slug, "01", { full: 2400, thumb: 480, quality: 90 });
  catalog.canecas.push({ slug, title: `Caneca · estampa ${i + 1}`, source: f, images: [img] });
  console.log("caneca", slug);
}

// Canetas: cada imagem é a arte que envolve o corpo da caneta (3000 × 1000 px,
// comprimento na horizontal com a ponta à esquerda; o meio da altura fica de frente).
// Pasta "caneta" ou "canetas".
const PEN_DIR = ["canetas", "caneta"].find((d) => fs.existsSync(SRC + d));
if (run("canetas") && PEN_DIR) for (const [i, f] of fs.readdirSync(SRC + PEN_DIR).filter(isImg).sort().entries()) {
  const slug = `caneta-${String(i + 1).padStart(2, "0")}`;
  const img = await saveImage(SRC + PEN_DIR + "/" + f, slug, "01", { full: 3000, thumb: 600, quality: 90 });
  catalog.canetas.push({ slug, title: `Caneta · design ${i + 1}`, source: f, images: [img] });
  console.log("caneta", slug);
}

// Copos (copo ECO de plástico): cada imagem é a estampa que envolve o copo
// (3000 × 1500 px, 2 : 1; como a caneca: arte 1 na metade esquerda, de frente,
// arte 2 na direita). Cobre o copo inteiro, do fundo à boca.
// Pasta "copos" ou "copo".
const CUP_DIR = ["copos", "copo"].find((d) => fs.existsSync(SRC + d));
if (run("copos") && CUP_DIR) for (const [i, f] of fs.readdirSync(SRC + CUP_DIR).filter(isImg).sort().entries()) {
  const slug = `copo-${String(i + 1).padStart(2, "0")}`;
  const img = await saveImage(SRC + CUP_DIR + "/" + f, slug, "01", { full: 3000, thumb: 600, quality: 90 });
  catalog.copos.push({ slug, title: `Copo · modelo ${i + 1}`, source: f, images: [img] });
  console.log("copo", slug);
}

// Agendas: "capa NN" = frente (ou capa aberta: contracapa à esquerda, frente à
// direita); "contracapa NN" = contracapa avulsa (tem prioridade sobre a da capa aberta).
const agendaFiles = run("agendas") ? fs.readdirSync(SRC + "agendas").filter(isImg).sort() : [];
const backFiles = agendaFiles.filter((f) => /^contracapa/i.test(f));
for (const [i, f] of agendaFiles.filter((f) => !/^contracapa/i.test(f)).entries()) {
  const slug = `agenda-${String(i + 1).padStart(2, "0")}`;
  const file = SRC + "agendas/" + f;
  const m = await sharp(file).metadata();
  const spread = m.width > m.height;
  const half = Math.floor(m.width / 2);
  const front = await saveImage(file, slug, "01", {
    full: 1600,
    thumb: 400,
    extract: spread ? { left: half, top: 0, width: m.width - half, height: m.height } : undefined,
  });
  const num = f.match(/\d+/)?.[0];
  const backFile = backFiles.find((b) => num && b.match(/\d+/)?.[0] === num);
  let back = null;
  if (backFile) back = await saveImage(SRC + "agendas/" + backFile, slug, "02", { full: 1600, thumb: 400 });
  else if (spread) back = await saveImage(file, slug, "02", { full: 1600, thumb: 400, extract: { left: 0, top: 0, width: half, height: m.height } });
  catalog.agendas.push({ slug, title: `Agenda · capa ${i + 1}`, source: f, images: back ? [front, back] : [front] });
  console.log("agenda", slug, backFile ? `(contracapa: ${backFile})` : spread ? "(capa aberta: frente + contracapa)" : "(sem contracapa)");
}

// Sites: captura da página inteira (largura de computador), em blocos.
const SITE_TILE = 1800;
if (run("sites") && fs.existsSync(SRC + "sites")) for (const f of fs.readdirSync(SRC + "sites").filter(isImg).sort()) {
  const title = f.replace(/\.[^.]+$/, "").replace(/^\d+\s*[-_.]?\s*/, "");
  const slug = `site-${slugify(title)}`;
  fs.rmSync(OUT + slug, { recursive: true, force: true });
  const file = SRC + "sites/" + f;
  const m = await sharp(file, { limitInputPixels: false }).metadata();
  const images = [];
  for (let top = 0, i = 1; top < m.height; top += SITE_TILE, i++) {
    const height = Math.min(SITE_TILE, m.height - top);
    images.push(await saveImage(file, slug, String(i).padStart(2, "0"), { full: 2000, thumb: 480, quality: 82, extract: { left: 0, top, width: m.width, height } }));
  }
  catalog.sites.push({ slug, title, source: f, images });
  console.log("site", slug, images.length, "blocos");
}

fs.writeFileSync("src/data/catalog.json", JSON.stringify(catalog, null, 2) + "\n");
console.log("catalog ok");

// Tatuagem: redesenha a tinta no braço com a arte nova.
if (run("tatuagem")) {
  const { execFileSync } = await import("node:child_process");
  execFileSync(process.execPath, ["scripts/make-tattoo.mjs"], { stdio: "inherit" });
}

// Guarda-roupa: uma roupa por peça, na cor dela.
if (run("roupas")) {
  const { execFileSync } = await import("node:child_process");
  execFileSync(process.execPath, ["scripts/make-wardrobe.mjs"], { stdio: "inherit" });
}
