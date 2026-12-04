/**
 * Voz da assistente: texto da resposta → áudio WAV com a voz do Gemini (TTS).
 * Mesma chave da conversa (GEMINI_API_KEY). Voz em GEMINI_VOICE (padrão abaixo;
 * nomes das vozes prontas do Gemini, ex.: Aoede, Kore, Leda, Puck, Charon).
 * Se falhar, o navegador usa a própria voz.
 */
const DEFAULT_VOICE = "Aoede";
const TTS_MODELS = ["gemini-3.8-flash-tts", "gemini-3.8-flash-lite-tts", "gemini-2.5-flash-preview-tts"];
const MAX_CHARS = 700;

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

/** PCM 16 bits mono → WAV (alguns modelos devolvem o áudio cru). */
function pcmToWav(pcm: Buffer, rate: number): Buffer {
  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + pcm.length, 4);
  header.write("WAVE", 8);
  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(rate, 24);
  header.writeUInt32LE(rate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write("data", 36);
  header.writeUInt32LE(pcm.length, 40);
  return Buffer.concat([header, pcm]);
}

export async function POST(request: Request) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return Response.json({ error: "unavailable" }, { status: 503 });

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (limited(ip)) return Response.json({ error: "rate_limited" }, { status: 429 });

  let text = "";
  try {
    const body = (await request.json()) as { text?: unknown };
    if (typeof body.text === "string") text = body.text.trim().slice(0, MAX_CHARS);
  } catch {
    text = "";
  }
  if (!text) return Response.json({ error: "bad_request" }, { status: 400 });

  const voiceName = process.env.GEMINI_VOICE || DEFAULT_VOICE;
  for (const model of TTS_MODELS) {
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: "POST",
          headers: { "content-type": "application/json", "x-goog-api-key": key },
          body: JSON.stringify({
            contents: [{ role: "user", parts: [{ text }] }],
            generationConfig: {
              responseModalities: ["AUDIO"],
              speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName } } },
            },
          }),
          signal: AbortSignal.timeout(25000),
        },
      );
      if (!res.ok) {
        console.error("Gemini TTS", model, res.status, (await res.text()).slice(0, 300));
        continue;
      }
      const data = (await res.json()) as {
        candidates?: { content?: { parts?: { inlineData?: { mimeType?: string; data?: string } }[] } }[];
      };
      const audio = data.candidates?.[0]?.content?.parts?.find((p) => p.inlineData?.data)?.inlineData;
      if (!audio?.data) continue;
      const bytes = Buffer.from(audio.data, "base64");
      const mime = audio.mimeType ?? "";
      const rate = Number(/rate=(\d+)/.exec(mime)?.[1] ?? 24000);
      const wav = mime.includes("wav") ? bytes : pcmToWav(bytes, rate);
      return new Response(new Uint8Array(wav), {
        headers: { "content-type": "audio/wav", "cache-control": "no-store" },
      });
    } catch (err) {
      console.error("Gemini TTS", model, err instanceof Error ? err.message : err);
    }
  }
  return Response.json({ error: "upstream" }, { status: 502 });
}
