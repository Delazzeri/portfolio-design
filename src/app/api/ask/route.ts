import { assistantInstructions } from "@/lib/assistant-knowledge";

/**
 * Assistente da caixa de som: pergunta do visitante → resposta da IA (Gemini).
 * Chave em GEMINI_API_KEY (.env.local e variáveis da Vercel); modelo em
 * GEMINI_MODEL (padrão abaixo). Sem dependência: chamada REST com fetch.
 */
const DEFAULT_MODEL = "gemini-3.8-flash";
/** Reservas, na ordem, se o modelo principal estiver sobrecarregado ou fora do ar. */
const FALLBACK_MODELS = ["gemini-3.5-flash-lite", "gemini-flash-lite-latest", "gemini-3.1-flash-lite", "gemini-flash-latest"];
const MAX_TURNS = 8;
const MAX_CHARS = 400;

type Turn = { role: "user" | "assistant"; text: string };

/** Limite simples por IP (memória da instância: segura abuso casual, não é infalível). */
const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 20;
const hits = new Map<string, number[]>();
function limited(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 5000) hits.clear();
  return recent.length > MAX_REQUESTS;
}

function parseTurns(body: unknown): Turn[] | null {
  if (!body || typeof body !== "object" || !("messages" in body) || !Array.isArray(body.messages)) return null;
  const turns: Turn[] = [];
  for (const m of body.messages.slice(-MAX_TURNS) as unknown[]) {
    if (!m || typeof m !== "object") return null;
    const { role, text } = m as { role?: unknown; text?: unknown };
    if ((role !== "user" && role !== "assistant") || typeof text !== "string") return null;
    const clean = text.trim().slice(0, MAX_CHARS);
    if (clean) turns.push({ role, text: clean });
  }
  return turns.length && turns[turns.length - 1].role === "user" ? turns : null;
}

const json = (data: unknown, status = 200) => Response.json(data, { status });

export async function POST(request: Request) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return json({ error: "unavailable" }, 503);

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (limited(ip)) return json({ error: "rate_limited" }, 429);

  let turns: Turn[] | null = null;
  try {
    turns = parseTurns(await request.json());
  } catch {
    turns = null;
  }
  if (!turns) return json({ error: "bad_request" }, 400);

  const preferred = process.env.GEMINI_MODEL || DEFAULT_MODEL;
  const models = [preferred, ...FALLBACK_MODELS.filter((m) => m !== preferred)];
  const contents = turns.map((t) => ({ role: t.role === "user" ? "user" : "model", parts: [{ text: t.text }] }));

  // Modelo sobrecarregado/indisponível (503, 429, 404, demora): tenta o próximo.
  for (const model of models) {
    // Folga para o raciocínio interno dos modelos novos; a resposta em si é curta (regras).
    const generationConfig: Record<string, unknown> = { maxOutputTokens: 1024, temperature: 0.4 };
    // Gemini 2.5 aceita desligar o raciocínio (mais rápido e barato).
    if (model.startsWith("gemini-2.5")) generationConfig.thinkingConfig = { thinkingBudget: 0 };
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: "POST",
          headers: { "content-type": "application/json", "x-goog-api-key": key },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: assistantInstructions() }] },
            contents,
            generationConfig,
          }),
          signal: AbortSignal.timeout(15000),
        },
      );
      if (!res.ok) {
        console.error("Gemini", model, res.status, (await res.text()).slice(0, 300));
        continue;
      }
      const data = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] } }[];
      };
      const answer = (data.candidates?.[0]?.content?.parts ?? [])
        .filter((p) => !p.thought)
        .map((p) => p.text ?? "")
        .join("")
        .trim();
      if (answer) return json({ answer });
      console.error("Gemini", model, "resposta vazia");
    } catch (err) {
      console.error("Gemini", model, err instanceof Error ? err.message : err);
    }
  }
  return json({ error: "upstream" }, 502);
}
