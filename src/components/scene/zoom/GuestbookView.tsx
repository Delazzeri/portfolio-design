"use client";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from "react";
import type { GuestbookEntry } from "@/types";
import { hotspots } from "@/data/hotspots";
import { getPiece, getPieces } from "@/data/pieces";
import { recados } from "@/data/recados";
import { t } from "@/lib/text";

const MAX_NAME = 40;
const MAX_MESSAGE = 600;
/** Letras por linha e linhas por página até medir a página de verdade. */
const FIT_DEFAULT = { cpl: 34, lpp: 13 };
const FIT_SAMPLE = "Que portfólio incrível, a ideia do quarto ficou demais! Parabéns pelo trabalho.";

type Page =
  | { kind: "intro" }
  | { kind: "messages"; items: GuestbookEntry[] }
  | { kind: "form" }
  | { kind: "blank" };

type Status = { state: "idle" } | { state: "sending" } | { state: "sent" } | { state: "error"; code: string };

const ERRORS: Record<string, string> = {
  unavailable: "O caderno não está recebendo recados agora. Tente mais tarde ou fale comigo pelo botão Contato.",
  rate_limited: "Você já deixou recados agora há pouco. Espere uns minutos para escrever de novo.",
  name: `Escreva seu nome (até ${MAX_NAME} letras).`,
  message: `Escreva um recado (de 3 a ${MAX_MESSAGE} letras).`,
  default: "Não deu para enviar agora. Tente de novo em instantes.",
};

/** Peças da cena para o "sobre qual trabalho", agrupadas pelo objeto onde estão. */
function pieceGroups(): { label: string; pieces: { slug: string; title: string }[] }[] {
  const seen = new Set<string>();
  const groups: { label: string; pieces: { slug: string; title: string }[] }[] = [];
  for (const h of hotspots) {
    const slugs = h.collection ? h.collection.pieceSlugs : h.pieceSlug ? [h.pieceSlug] : [];
    const list = getPieces(slugs)
      .filter((p) => !seen.has(p.slug))
      .map((p) => {
        seen.add(p.slug);
        return { slug: p.slug, title: t(p.title) };
      });
    if (list.length) groups.push({ label: t(h.label), pieces: list });
  }
  return groups;
}
const PIECE_GROUPS = pieceGroups();

/** Recados publicados (src/data/recados.ts), mais novos primeiro. */
const ENTRIES = [...recados].sort((x, y) => y.createdAt.localeCompare(x.createdAt));

/** "2026-12-10" → "10/12/2026" (sem fuso: a data é só o dia). */
function formatDate(iso: string): string {
  const [y, m, d] = iso.slice(0, 10).split("-");
  return y && m && d ? `${d}/${m}/${y}` : iso;
}

/**
 * Recados em páginas, pelo tamanho aproximado de cada um (`cpl` letras por
 * linha, `lpp` linhas da pauta por página; uma linha vazia entre recados).
 */
function paginate(items: GuestbookEntry[], { cpl, lpp }: { cpl: number; lpp: number }): GuestbookEntry[][] {
  const pages: GuestbookEntry[][] = [];
  let page: GuestbookEntry[] = [];
  let used = 0;
  for (const item of items) {
    const lines =
      item.message.split("\n").reduce((n, line) => n + Math.max(1, Math.ceil((line.length * 1.08) / cpl)), 0) +
      (item.pieceSlug ? 3 : 2);
    if (page.length && used + lines - 1 > lpp) {
      pages.push(page);
      page = [];
      used = 0;
    }
    page.push(item);
    used += lines;
  }
  if (page.length) pages.push(page);
  return pages;
}

const NARROW = "(max-width: 720px)";
function subscribeNarrow(onChange: () => void) {
  const mq = window.matchMedia(NARROW);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

/**
 * Caderno de recados (zoom no caderno da mesa): aberto de frente, folheado com
 * as setas (← →). Primeira página: o convite; depois os recados aprovados (mais
 * novos primeiro); a última página tem o formulário. No celular, uma página por
 * vez. `about` (vindo de "Deixar recado" no visualizador) já marca a peça e abre
 * no formulário.
 */
export function GuestbookView({
  about,
  onOpenPiece,
  onClose,
  keyboard,
}: {
  about: string | null;
  onOpenPiece: (slug: string) => void;
  /** Sai do zoom (no celular o caderno cobre o "← Voltar"). */
  onClose: () => void;
  keyboard: boolean;
}) {
  const reduceMotion = useReducedMotion();
  const narrow = useSyncExternalStore(subscribeNarrow, () => window.matchMedia(NARROW).matches, () => false);
  const perView = narrow ? 1 : 2;

  const entries = ENTRIES;
  /** A rota está enviando recados por e-mail? (null = perguntando). */
  const [enabled, setEnabled] = useState<boolean | null>(null);
  useEffect(() => {
    let cancelled = false;
    fetch("/api/recados")
      .then((res) => res.json() as Promise<{ enabled?: boolean }>)
      .then((data) => !cancelled && setEnabled(data.enabled === true))
      // Sem resposta: mostra o formulário mesmo assim (o envio avisa se falhar).
      .catch(() => !cancelled && setEnabled(true));
    return () => {
      cancelled = true;
    };
  }, []);

  // Mede a página (largura das letras e altura da pauta) para encher cada folha.
  const bookRef = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(FIT_DEFAULT);
  useEffect(() => {
    const book = bookRef.current;
    if (!book) return;
    const measure = () => {
      const page = book.querySelector<HTMLElement>(".guestbook-page");
      if (!page) return;
      const cs = getComputedStyle(page);
      const rule = parseFloat(cs.lineHeight);
      const width = page.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
      const height = page.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const ctx = document.createElement("canvas").getContext("2d");
      if (!ctx || !rule || width <= 0) return;
      ctx.font = cs.font;
      const charW = ctx.measureText(FIT_SAMPLE).width / FIT_SAMPLE.length;
      const cpl = Math.max(14, Math.floor(width / charW));
      const lpp = Math.max(5, Math.floor(height / rule));
      setFit((prev) => (prev.cpl === cpl && prev.lpp === lpp ? prev : { cpl, lpp }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(book);
    void document.fonts.ready.then(measure);
    return () => ro.disconnect();
  }, [perView]);

  const pages: Page[] = useMemo(() => {
    const list: Page[] = [{ kind: "intro" }, ...paginate(entries, fit).map((items): Page => ({ kind: "messages", items }))];
    if (enabled !== false) list.push({ kind: "form" });
    if (list.length % perView) list.push({ kind: "blank" });
    return list;
  }, [entries, enabled, perView, fit]);
  const formIndex = pages.findIndex((p) => p.kind === "form");

  /** Primeira página à vista (múltiplo de `perView`). */
  const [page, setPage] = useState(0);
  const [jumpedToForm, setJumpedToForm] = useState(false);
  // Vindo de uma peça: abre no formulário assim que os recados carregarem.
  if (about && !jumpedToForm && enabled !== null && formIndex >= 0) {
    setJumpedToForm(true);
    setPage(formIndex);
  }
  const start = Math.min(pages.length - 1, page) - (Math.min(pages.length - 1, page) % perView);
  const canPrev = start > 0;
  const canNext = start + perView < pages.length;
  const go = (delta: number) => setPage(Math.max(0, Math.min(pages.length - 1, start + delta * perView)));

  useEffect(() => {
    if (!keyboard) return;
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT")) return;
      if (e.key === "ArrowLeft" && start > 0) setPage(start - perView);
      else if (e.key === "ArrowRight" && start + perView < pages.length) setPage(start + perView);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [keyboard, start, perView, pages.length]);

  // Formulário
  const [name, setName] = useState("");
  const [message, setMessage] = useState("");
  const [pieceSlug, setPieceSlug] = useState(about && getPiece(about) ? about : "");
  const [site, setSite] = useState("");
  const [status, setStatus] = useState<Status>({ state: "idle" });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (status.state === "sending") return;
    setStatus({ state: "sending" });
    try {
      const res = await fetch("/api/recados", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, message, pieceSlug: pieceSlug || null, site }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (res.ok && data.ok) {
        setStatus({ state: "sent" });
        setMessage("");
      } else setStatus({ state: "error", code: data.error ?? "default" });
    } catch {
      setStatus({ state: "error", code: "default" });
    }
  };

  const count = entries.length;

  const renderPage = (p: Page, i: number): ReactNode => {
    if (p.kind === "intro")
      return (
        <div className="flex h-full flex-col">
          <h2 className="guestbook-title">Recados</h2>
          <p className="guestbook-line">
            Deixe um recado sobre o portfólio ou sobre um dos trabalhos: o que achou, o que mudaria, o que mais gostou.
          </p>
          <p className="guestbook-line guestbook-muted">Os recados aparecem aqui depois que eu leio.</p>
          {enabled === false && <p className="guestbook-line guestbook-muted">O caderno abre em breve.</p>}
          <div className="mt-auto flex flex-wrap items-end justify-between gap-2">
            <p className="guestbook-muted">
              {enabled === false && count === 0 ? "" : count === 0 ? "Nenhum recado ainda: seja o primeiro!" : `${count} ${count === 1 ? "recado" : "recados"}`}
            </p>
            {formIndex >= 0 && (
              <button type="button" className="guestbook-btn" data-zoom-item="" onClick={() => setPage(formIndex)}>
                Escrever um recado →
              </button>
            )}
          </div>
          <span aria-hidden className="guestbook-pagenum">{i + 1}</span>
        </div>
      );
    if (p.kind === "messages")
      return (
        <div className="flex h-full flex-col">
          <ul className="guestbook-entries">
            {p.items.map((item) => {
              const piece = getPiece(item.pieceSlug);
              return (
                <li key={item.id} className="guestbook-entry">
                  <p className="guestbook-message">{item.message}</p>
                  <p className="guestbook-sign">
                    — {item.name}
                    <span className="guestbook-date"> · {formatDate(item.createdAt)}</span>
                  </p>
                  {piece && (
                    <button type="button" className="guestbook-about" onClick={() => onOpenPiece(piece.slug)}>
                      sobre: {t(piece.title)} ↗
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          <span aria-hidden className="guestbook-pagenum">{i + 1}</span>
        </div>
      );
    if (p.kind === "form")
      return (
        <div className="flex h-full flex-col">
          <h2 className="guestbook-title">Deixe seu recado</h2>
          {status.state === "sent" ? (
            <div className="flex flex-1 flex-col" aria-live="polite">
              <p className="guestbook-line">Obrigado! Seu recado vai aparecer no caderno depois que eu ler.</p>
              <div className="mt-auto">
                <button type="button" className="guestbook-btn" onClick={() => setStatus({ state: "idle" })}>
                  Escrever outro
                </button>
              </div>
            </div>
          ) : (
            <form className="guestbook-form" onSubmit={submit}>
              <label className="guestbook-label">
                Seu nome
                <input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  maxLength={MAX_NAME}
                  required
                  autoComplete="name"
                  className="guestbook-input"
                />
              </label>
              <label className="guestbook-label">
                Sobre
                <select value={pieceSlug} onChange={(e) => setPieceSlug(e.target.value)} className="guestbook-input">
                  <option value="">O portfólio em geral</option>
                  {PIECE_GROUPS.map((g) => (
                    <optgroup key={g.label} label={g.label}>
                      {g.pieces.map((piece) => (
                        <option key={piece.slug} value={piece.slug}>
                          {piece.title}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </label>
              <label className="guestbook-label flex min-h-0 flex-1 flex-col">
                <span className="flex justify-between gap-2">
                  Recado
                  <span className="guestbook-muted" aria-hidden>
                    {message.length}/{MAX_MESSAGE}
                  </span>
                </span>
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  maxLength={MAX_MESSAGE}
                  minLength={3}
                  required
                  className="guestbook-input guestbook-textarea"
                />
              </label>
              {/* Campo escondido contra robôs (pessoas não veem nem preenchem). */}
              <input
                type="text"
                name="site"
                value={site}
                onChange={(e) => setSite(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
                aria-hidden
                className="absolute -left-[9999px] size-px opacity-0"
              />
              {status.state === "error" && (
                <p className="guestbook-error" role="alert">
                  {ERRORS[status.code] ?? ERRORS.default}
                </p>
              )}
              <div className="flex items-center justify-between gap-2">
                <p className="guestbook-muted">Só aparece depois que eu ler.</p>
                <button type="submit" className="guestbook-btn" disabled={status.state === "sending"}>
                  {status.state === "sending" ? "Enviando…" : "Enviar recado"}
                </button>
              </div>
            </form>
          )}
          <span aria-hidden className="guestbook-pagenum">{i + 1}</span>
        </div>
      );
    return null;
  };

  const visible = pages.slice(start, start + perView);

  return (
    <motion.section
      aria-label="Caderno de recados"
      className="guestbook font-pixel"
      initial={reduceMotion ? false : { opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
    >
      <div ref={bookRef} className={`guestbook-book ${perView === 2 ? "is-spread" : ""}`}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`${start}-${perView}`}
            className="guestbook-spread"
            initial={reduceMotion ? false : { opacity: 0, x: 12 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, x: -12 }}
            transition={{ duration: 0.18 }}
          >
            {visible.map((p, k) => (
              <div key={start + k} className="guestbook-page">
                {renderPage(p, start + k)}
              </div>
            ))}
          </motion.div>
        </AnimatePresence>
        {perView === 2 && <span aria-hidden className="guestbook-spiral" />}
      </div>
      <nav className="guestbook-nav" aria-label="Folhear o caderno">
        <button type="button" className="picker-btn" onClick={() => go(-1)} disabled={!canPrev} aria-label="Página anterior">
          ←
        </button>
        <span className="picker-label" aria-live="polite">
          {perView === 2 && start + 1 < pages.length
            ? `Páginas ${start + 1}–${start + 2} de ${pages.length}`
            : `Página ${start + 1} de ${pages.length}`}
        </span>
        <button type="button" className="picker-btn" onClick={() => go(1)} disabled={!canNext} aria-label="Próxima página">
          →
        </button>
        <button type="button" className="picker-btn" onClick={onClose}>
          Fechar
        </button>
      </nav>
    </motion.section>
  );
}
