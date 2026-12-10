import nodemailer from "nodemailer";
import { getPiece } from "@/data/pieces";
import { t } from "@/lib/text";

/**
 * Caderno de recados (zoom/GuestbookView), sem banco de dados: o recado vai por
 * e-mail para o Eduardo. Se ele quiser publicar, cola o trecho pronto que vem no
 * e-mail em `src/data/recados.ts` (é o que aparece no caderno).
 *
 * Envio pelo Gmail do próprio Eduardo, de si para si (nodemailer, SMTP).
 * Variáveis (.env.local e Vercel), só no servidor:
 * - GMAIL_USER: o endereço do Gmail que envia;
 * - GMAIL_APP_PASSWORD: "senha de app" do Google (não a senha da conta; exige
 *   a verificação em duas etapas ligada);
 * - RECADOS_EMAIL_TO (opcional): para onde vai o recado; sem ela, o próprio GMAIL_USER.
 */

const MAX_NAME = 40;
const MIN_MESSAGE = 3;
const MAX_MESSAGE = 600;

/** Limite simples por IP (memória da instância: segura abuso casual, não é infalível). */
const WINDOW_MS = 10 * 60 * 1000;
const MAX_POSTS = 3;
const hits = new Map<string, number[]>();
function limited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((time) => now - time < WINDOW_MS);
  if (recent.length >= MAX_POSTS) return true;
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return false;
}

function config(): { user: string; pass: string; to: string } | null {
  const user = process.env.GMAIL_USER;
  const pass = process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, "");
  if (!user || !pass) return null;
  return { user, pass, to: process.env.RECADOS_EMAIL_TO || user };
}

const json = (data: unknown, status = 200) => Response.json(data, { status });

/** Tira espaços sobrando e caracteres de controle (mantém as quebras de linha do recado). */
function clean(value: unknown, max: number, multiline = false): string | null {
  if (typeof value !== "string") return null;
  const noControl = value.replace(multiline ? /[^\P{Cc}\n]/gu : /\p{Cc}/gu, "");
  const text = (multiline ? noControl.replace(/\n{3,}/g, "\n\n") : noControl.replace(/\s+/g, " ")).trim();
  return text.length > max ? null : text;
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** O caderno está recebendo recados? (sem as variáveis, ele mostra "abre em breve"). */
export async function GET() {
  return json({ enabled: config() !== null });
}

export async function POST(request: Request) {
  const cfg = config();
  if (!cfg) return json({ error: "unavailable" }, 503);

  let body: Record<string, unknown> = {};
  try {
    const parsed: unknown = await request.json();
    if (parsed && typeof parsed === "object") body = parsed as Record<string, unknown>;
  } catch {
    return json({ error: "bad_request" }, 400);
  }

  // Campo escondido: só robôs preenchem. Responde "ok" sem enviar.
  if (typeof body.site === "string" && body.site.trim()) return json({ ok: true });

  const name = clean(body.name, MAX_NAME);
  const message = clean(body.message, MAX_MESSAGE, true);
  if (!name) return json({ error: "name" }, 400);
  if (!message || message.length < MIN_MESSAGE) return json({ error: "message" }, 400);
  const slug = typeof body.pieceSlug === "string" && body.pieceSlug ? body.pieceSlug : null;
  const piece = slug ? getPiece(slug) : null;
  if (slug && !piece) return json({ error: "bad_request" }, 400);

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (limited(ip)) return json({ error: "rate_limited" }, 429);

  const date = new Date().toISOString().slice(0, 10);
  const id = `${date}-${Math.random().toString(36).slice(2, 8)}`;
  const about = piece ? t(piece.title) : "o portfólio em geral";
  // Trecho pronto para colar em src/data/recados.ts (JSON.stringify escapa aspas e quebras).
  const snippet = [
    "  {",
    `    id: ${JSON.stringify(id)},`,
    `    name: ${JSON.stringify(name)},`,
    `    message: ${JSON.stringify(message)},`,
    `    pieceSlug: ${JSON.stringify(slug)},`,
    `    createdAt: ${JSON.stringify(date)},`,
    "  },",
  ].join("\n");

  const text = [
    `Novo recado no caderno do portfólio.`,
    ``,
    `De: ${name}`,
    `Sobre: ${about}`,
    `Data: ${date}`,
    ``,
    message,
    ``,
    `— Para publicar no caderno, cole o trecho abaixo dentro da lista em src/data/recados.ts:`,
    ``,
    snippet,
  ].join("\n");
  const html = `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.5;color:#1c1f26">
<p style="margin:0 0 12px">Novo recado no caderno do portfólio.</p>
<p style="margin:0"><b>De:</b> ${escapeHtml(name)}<br><b>Sobre:</b> ${escapeHtml(about)}<br><b>Data:</b> ${date}</p>
<blockquote style="margin:16px 0;padding:12px 16px;border-left:4px solid #d49b35;background:#f6f0de;white-space:pre-wrap">${escapeHtml(message)}</blockquote>
<p style="margin:0 0 6px;color:#555">Para publicar no caderno, cole o trecho abaixo dentro da lista em <code>src/data/recados.ts</code>:</p>
<pre style="margin:0;padding:12px;background:#15181d;color:#e9e4d6;font-size:13px;white-space:pre-wrap">${escapeHtml(snippet)}</pre>
</div>`;

  try {
    const transport = nodemailer.createTransport({ service: "gmail", auth: { user: cfg.user, pass: cfg.pass } });
    await transport.sendMail({
      from: { name: "Portfólio · Recados", address: cfg.user },
      to: cfg.to,
      subject: `Recado de ${name} · ${about}`,
      text,
      html,
    });
    return json({ ok: true }, 201);
  } catch (err) {
    console.error("recados: falha ao enviar e-mail", err instanceof Error ? err.message : err);
    return json({ error: "unavailable" }, 502);
  }
}
