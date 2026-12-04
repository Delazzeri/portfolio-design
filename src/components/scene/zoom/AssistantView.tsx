"use client";

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useRef, useState, type FormEvent } from "react";

type Message = { role: "user" | "assistant"; text: string };

const SUGGESTIONS = [
  "O que o Eduardo faz?",
  "Quais ferramentas ele usa?",
  "Ele está disponível para projetos?",
  "Como falo com ele?",
];

const ERRORS: Record<string, string> = {
  unavailable: "Estou desligada no momento. Fale com o Eduardo pelo botão Contato.",
  rate_limited: "Muitas perguntas seguidas. Espere um pouquinho e tente de novo.",
  default: "Não consegui responder agora. Tente de novo em instantes.",
};

/** Vozes do navegador mais naturais primeiro (reserva, se a voz do Gemini falhar). */
const PREFERRED_VOICES = [/natural/i, /online/i, /google/i, /luciana|francisca|thalita|vitoria/i];

/** Lê a resposta com a voz do navegador (pt-BR): reserva da voz do Gemini. */
function speakWithBrowser(text: string, onEnd: () => void) {
  if (!("speechSynthesis" in window)) {
    onEnd();
    return;
  }
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "pt-BR";
  const pt = synth.getVoices().filter((v) => v.lang.toLowerCase().startsWith("pt"));
  const voice = PREFERRED_VOICES.map((re) => pt.find((v) => re.test(v.name))).find(Boolean) ?? pt[0];
  if (voice) u.voice = voice;
  u.onend = onEnd;
  u.onerror = onEnd;
  synth.speak(u);
}

/**
 * Conversa com a assistente da caixa de som (zoom no objeto). O visitante
 * pergunta sobre o Eduardo; a resposta vem da IA (`/api/ask`), que só usa o
 * que está em `src/data/about.ts` e `contact.ts`. "Ouvir" lê a resposta.
 * `onActive` acende o anel da caixa enquanto ela pensa ou fala.
 */
export function AssistantView({ onActive }: { onActive: (active: boolean) => void }) {
  const reduceMotion = useReducedMotion();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [speaking, setSpeaking] = useState<number | null>(null);
  /** Resposta cujo áudio está sendo gerado. */
  const [loadingVoice, setLoadingVoice] = useState<number | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  /** Áudio já gerado de cada resposta (ouvir de novo não gera outra vez). */
  const audioCache = useRef(new Map<number, string>());
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    onActive(busy || speaking !== null || loadingVoice !== null);
  }, [busy, speaking, loadingVoice, onActive]);

  // Para a voz ao sair do zoom.
  useEffect(() => {
    const cache = audioCache.current;
    return () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
      audioRef.current?.pause();
      cache.forEach((url) => URL.revokeObjectURL(url));
      onActive(false);
    };
  }, [onActive]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: reduceMotion ? "auto" : "smooth" });
  }, [messages, busy, reduceMotion]);

  const ask = async (question: string) => {
    const text = question.trim();
    if (!text || busy) return;
    const next: Message[] = [...messages, { role: "user", text }];
    setMessages(next);
    setInput("");
    setBusy(true);
    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ messages: next }),
      });
      const data = (await res.json().catch(() => ({}))) as { answer?: string; error?: string };
      const answer = data.answer ?? ERRORS[data.error ?? ""] ?? ERRORS.default;
      setMessages((prev) => [...prev, { role: "assistant", text: answer }]);
    } catch {
      setMessages((prev) => [...prev, { role: "assistant", text: ERRORS.default }]);
    } finally {
      setBusy(false);
      inputRef.current?.focus({ preventScroll: true });
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void ask(input);
  };

  const stopVoice = () => {
    audioRef.current?.pause();
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    setSpeaking(null);
  };

  /** Voz do Gemini (`/api/speak`); se falhar, a do navegador. */
  const toggleSpeak = async (i: number, text: string) => {
    if (speaking === i) {
      stopVoice();
      return;
    }
    stopVoice();
    const done = () => setSpeaking((cur) => (cur === i ? null : cur));
    let url = audioCache.current.get(i);
    if (!url) {
      setLoadingVoice(i);
      try {
        const res = await fetch("/api/speak", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ text }),
        });
        if (res.ok) {
          url = URL.createObjectURL(await res.blob());
          audioCache.current.set(i, url);
        }
      } catch {
        url = undefined;
      } finally {
        setLoadingVoice(null);
      }
    }
    setSpeaking(i);
    if (!url) {
      speakWithBrowser(text, done);
      return;
    }
    const audio = new Audio(url);
    audio.addEventListener("ended", done);
    audio.addEventListener("error", () => speakWithBrowser(text, done));
    audioRef.current = audio;
    audio.play().catch(() => speakWithBrowser(text, done));
  };

  return (
    <motion.section
      aria-label="Assistente: pergunte sobre o Eduardo"
      className="assistant-panel font-pixel"
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <header className="assistant-head">
        <span aria-hidden className={`assistant-dot ${busy || speaking !== null ? "is-on" : ""}`} />
        Pergunte sobre o Eduardo
      </header>

      <div ref={listRef} className="assistant-list" aria-live="polite">
        {messages.length === 0 && (
          <p className="assistant-msg is-assistant">
            Oi! Sou a assistente do estúdio. Pergunte o que quiser sobre o Eduardo e o trabalho dele.
          </p>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`assistant-msg ${m.role === "user" ? "is-user" : "is-assistant"}`}>
            <p>{m.text}</p>
            {m.role === "assistant" && (
              <button
                type="button"
                className="assistant-listen"
                onClick={() => void toggleSpeak(i, m.text)}
                disabled={loadingVoice !== null}
              >
                {loadingVoice === i ? "… Carregando voz" : speaking === i ? "■ Parar" : "▶ Ouvir"}
              </button>
            )}
          </div>
        ))}
        {busy && <p className="assistant-msg is-assistant assistant-typing">Pensando…</p>}
      </div>

      {messages.length === 0 && (
        <div className="assistant-suggestions">
          {SUGGESTIONS.map((s) => (
            <button key={s} type="button" className="assistant-chip" onClick={() => void ask(s)} disabled={busy}>
              {s}
            </button>
          ))}
        </div>
      )}

      <form className="assistant-form" onSubmit={onSubmit}>
        <input
          ref={inputRef}
          data-zoom-item=""
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={400}
          placeholder="Escreva sua pergunta…"
          aria-label="Sua pergunta"
          className="assistant-input"
        />
        <button type="submit" className="picker-btn" disabled={busy || !input.trim()}>
          Enviar
        </button>
      </form>
    </motion.section>
  );
}
