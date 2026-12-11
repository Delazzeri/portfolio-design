"use client";

import { motion, useReducedMotion } from "motion/react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { about } from "@/data/about";
import {
  INSTAGRAM_URL,
  LINKEDIN_URL,
  contactEmail,
  contactPhoneDisplay,
  contactProfile,
  emailHref,
  whatsappHref,
} from "@/data/contact";

/**
 * Caixa que abre e fecha (pedido do Eduardo, 2026-12-11): começa fechada, para
 * o contato aparecer logo. `<details>` já funciona com teclado e leitor de tela.
 */
function Fold({ title, children }: { title: string; children: ReactNode }) {
  return (
    <details className="about-section about-fold">
      <summary className="about-h about-fold-title">{title}</summary>
      <div className="about-fold-body">{children}</div>
    </details>
  );
}

/** Lista numa caixa (só aparece quando o Eduardo preencher em `about.ts`). */
function ListSection({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <Fold title={title}>
      <ul className="about-list">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </Fold>
  );
}

/**
 * Zoom no personagem (o Eduardo): painel "Sobre mim" ao lado da cena (no
 * celular, uma folha embaixo), com o resumo, o que está preenchido em
 * `src/data/about.ts` e o contato (LinkedIn, Instagram, e-mail, WhatsApp).
 * E-mail e telefone só são montados aqui, no navegador.
 * `onGuestbook` leva ao caderno de recados; `onClose` sai do zoom (no celular o
 * painel cobre o "← Voltar"). Com `scrollToContact` (botão "Contato"), abre já
 * rolado até o "Fale comigo" e avisa por `onContactShown`.
 */
export function AboutView({
  onGuestbook,
  onClose,
  scrollToContact = false,
  onContactShown,
}: {
  onGuestbook: () => void;
  onClose: () => void;
  scrollToContact?: boolean;
  onContactShown?: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const bodyRef = useRef<HTMLDivElement>(null);
  const contactRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!scrollToContact) return;
    const body = bodyRef.current;
    const contact = contactRef.current;
    if (body && contact) {
      const top = contact.getBoundingClientRect().top - body.getBoundingClientRect().top + body.scrollTop;
      body.scrollTo({ top: Math.max(0, top - 8), behavior: reduceMotion ? "auto" : "smooth" });
      // Leva o foco do teclado para lá também (sem rolar de novo).
      contact.focus({ preventScroll: true });
    }
    onContactShown?.();
  }, [scrollToContact, onContactShown, reduceMotion]);
  const [copied, setCopied] = useState(false);
  const email = contactEmail();
  const tools = [...contactProfile.tools, ...about.extraTools.filter((x) => !contactProfile.tools.includes(x))];

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* sem permissão de área de transferência: o endereço continua visível */
    }
  };

  return (
    <motion.section
      aria-label="Sobre mim"
      className="about-panel font-pixel"
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <header className="about-head">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={contactProfile.photos.linkedin} alt={`Foto de ${contactProfile.name}`} className="about-avatar" />
        <div className="min-w-0">
          <p className="about-kicker">Sobre mim</p>
          <h2 className="about-name">{contactProfile.name}</h2>
          <p className="about-role">{contactProfile.role}</p>
          {/* Cidade sempre na linha de baixo (pedido do Eduardo). */}
          {about.location && <p className="about-role">{about.location}</p>}
        </div>
        <button type="button" onClick={onClose} className="about-close" aria-label="Fechar">
          ×
        </button>
      </header>

      <div ref={bodyRef} className="about-body">
        {about.availability && <p className="about-text">{about.availability}</p>}

        <p className="about-text">{about.summary ?? contactProfile.linkedinBio}</p>

        <ListSection title="O que eu faço" items={about.services} />
        <ListSection title="Experiência" items={about.experience} />
        <ListSection title="Formação" items={about.education} />
        <ListSection title="Idiomas" items={about.languages} />

        <Fold title="Ferramentas">
          <ul className="about-chips">
            {tools.map((tool) => (
              <li key={tool}>{tool}</li>
            ))}
          </ul>
        </Fold>

        <section ref={contactRef} tabIndex={-1} aria-label="Fale comigo" className="about-section outline-none">
          <h3 className="about-h">Fale comigo</h3>
          <div className="about-contacts">
            <a href={LINKEDIN_URL} target="_blank" rel="noopener noreferrer" className="about-btn" data-zoom-item="">
              <span aria-hidden className="about-swatch" style={{ background: "#3a78c2" }} />
              LinkedIn ↗
            </a>
            {INSTAGRAM_URL ? (
              <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer" className="about-btn">
                <span aria-hidden className="about-swatch" style={{ background: "#c8508f" }} />
                Instagram ↗
              </a>
            ) : (
              <span className="about-btn is-disabled" aria-disabled="true">
                Instagram: em breve
              </span>
            )}
            <a href={whatsappHref()} target="_blank" rel="noopener noreferrer" className="about-btn">
              <span aria-hidden className="about-swatch" style={{ background: "#3fae6a" }} />
              WhatsApp ↗
            </a>
            <a href={emailHref()} className="about-btn">
              <span aria-hidden className="about-swatch" style={{ background: "#e8b54a" }} />
              E-mail ↗
            </a>
          </div>
          <p className="about-email">
            <span className="select-all">{email}</span>
            <button type="button" onClick={copy} className="about-link" aria-live="polite">
              {copied ? "Copiado!" : "Copiar"}
            </button>
          </p>
          <p className="about-email">{contactPhoneDisplay()}</p>
        </section>

        <button type="button" onClick={onGuestbook} className="about-guestbook">
          Deixar um recado no caderno →
        </button>
      </div>
    </motion.section>
  );
}
