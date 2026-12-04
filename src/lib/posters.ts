import { about } from "@/data/about";
import { contactProfile } from "@/data/contact";

/**
 * Quadros com informações do Eduardo, desenhados pelo código a partir dos
 * dados (`contact.ts` e `about.ts`): mudar os dados muda os quadros.
 * SVG em data URL; a proporção de cada um é a do quadro na arte. Ficam só na
 * parede (sem zoom), então tudo é grande para ler de longe.
 */

const SANS = "'Arial Black', 'Segoe UI Black', Impact, Arial, sans-serif";
const toDataUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Ícones das ferramentas (quadrado arredondado, como o ícone do app), em `size`×`size`. */
const ADOBE: Record<string, { letters: string; fg: string; bg: string }> = {
  Photoshop: { letters: "Ps", fg: "#31A8FF", bg: "#001E36" },
  Illustrator: { letters: "Ai", fg: "#FF9A00", bg: "#330000" },
  InDesign: { letters: "Id", fg: "#FF3366", bg: "#49021F" },
  "Premiere Pro": { letters: "Pr", fg: "#9999FF", bg: "#00005B" },
  "After Effects": { letters: "Ae", fg: "#9999FF", bg: "#00005B" },
  Lightroom: { letters: "Lr", fg: "#31A8FF", bg: "#001E36" },
};

function figmaIcon(size: number): string {
  const r = size * 0.22;
  // Logo do Figma: grade 2×3 de meios-círculos e círculo.
  const u = size * 0.2;
  const ox = (size - 2 * u) / 2;
  const oy = (size - 3 * u) / 2;
  const h = u / 2;
  return `<rect width="${size}" height="${size}" rx="${r}" fill="#1e1e1e"/>
  <g transform="translate(${ox} ${oy})">
    <path d="M${u} 0 H${h} A${h} ${h} 0 0 0 ${h} ${u} H${u} Z" fill="#F24E1E"/>
    <path d="M${u} 0 H${u + h} A${h} ${h} 0 0 1 ${u + h} ${u} H${u} Z" fill="#FF7262"/>
    <path d="M${u} ${u} H${h} A${h} ${h} 0 0 0 ${h} ${2 * u} H${u} Z" fill="#A259FF"/>
    <circle cx="${u + h}" cy="${u + h}" r="${h}" fill="#1ABCFE"/>
    <path d="M${u} ${2 * u} V${2 * u + h} A${h} ${h} 0 1 1 ${h} ${2 * u} Z" fill="#0ACF83"/>
  </g>`;
}

function appIcon(name: string, size: number): string {
  if (name === "Figma") return figmaIcon(size);
  const r = size * 0.22;
  const a = ADOBE[name] ?? { letters: name.slice(0, 2), fg: "#e9e4d6", bg: "#2b2f3a" };
  return `<rect width="${size}" height="${size}" rx="${r}" fill="${a.bg}"/>
  <text x="${size / 2}" y="${size * 0.69}" text-anchor="middle" font-family="${SANS}" font-weight="900" font-size="${size * 0.52}" fill="${a.fg}">${esc(a.letters)}</text>`;
}

export const TOOLS_POSTER = { width: 600, height: 975 };

/** Pôster "Ferramentas": os ícones dos apps, grandes. */
export function toolsPosterSvg(): string {
  const { width: W, height: H } = TOOLS_POSTER;
  const tools = [...contactProfile.tools, ...about.extraTools];
  const cols = tools.length > 6 ? 3 : 2;
  const gap = cols === 3 ? 30 : 44;
  const size = (W - 2 * 56 - gap * (cols - 1)) / cols;
  const rows = Math.ceil(tools.length / cols);
  const top = 190;
  const blockH = rows * size + (rows - 1) * gap;
  const startY = top + Math.max(0, (H - 40 - top - blockH) / 2);
  const icons = tools
    .map((name, i) => {
      const row = Math.floor(i / cols);
      const inRow = Math.min(cols, tools.length - row * cols);
      // Última linha incompleta fica centralizada.
      const rowW = inRow * size + (inRow - 1) * gap;
      const x = (W - rowW) / 2 + (i % cols) * (size + gap);
      const y = startY + row * (size + gap);
      return `<g transform="translate(${x} ${y})">${appIcon(name, size)}</g>`;
    })
    .join("\n  ");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect width="${W}" height="${H}" fill="#e9e4d6"/>
  <text x="${W / 2}" y="128" text-anchor="middle" font-family="${SANS}" font-weight="900" font-size="78" fill="#1b2330" textLength="${W - 100}" lengthAdjust="spacingAndGlyphs">FERRAMENTAS</text>
  <rect x="${W / 2 - 70}" y="150" width="140" height="12" fill="#e8b54a"/>
  ${icons}
</svg>`;
}

export const toolsPosterSrc = () => toDataUrl(toolsPosterSvg());
