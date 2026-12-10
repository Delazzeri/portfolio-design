"use client";

import { motion, useReducedMotion } from "motion/react";
import { useState } from "react";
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

/** Seção com lista (só aparece quando o Eduardo preencher em `about.ts`). */
function ListSection({ title, items }: { title: string; items: string[] }) {
  if (items.length === 0) return null;
  return (
    <section className="about-section">
      <h3 className="about-h">{title}</h3>
      <ul className="about-list">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}

/**
 * Zoom no personagem (o Eduardo): painel "Sobre mim" ao lado da cena (no
 * celular, uma folha embaixo), com o resumo, o que está preenchido em
 * `src/data/about.ts` e o contato (LinkedIn, Instagram, e-mail, WhatsApp).
 * E-mail e telefone só são montados aqui, no navegador.
 * `onGuestbook` leva ao caderno de recados; `onClose` sai do zoom (no celular o
 * painel cobre o "← Voltar").
 */
export function AboutView({ onGuestbook, onClose }: { onGuestbook: () => void; onClose: () => void }) {
  const reduceMotion = useReducedMotion();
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
          <p className="about-role">
            {contactProfile.role}
            {about.location ? ` · ${about.location}` : ""}
          </p>
        </div>
        <button type="button" onClick={onClose} className="about-close" aria-label="Fechar">
          ×
        </button>
      </header>

      <div className="about-body">
        <p className={`about-status ${about.availableForWork ? "is-open" : ""}`}>
          <span aria-hidden className="about-status-dot" />
          {about.availableForWork ? "Disponível para projetos e vagas" : "Agenda cheia no momento"}
        </p>
        {about.availability && <p className="about-text">{about.availability}</p>}

        <p className="about-text">{about.summary ?? contactProfile.linkedinBio}</p>

        <ListSection title="O que eu faço" items={about.services} />
        <ListSection title="Experiência" items={about.experience} />
        <ListSection title="Formação" items={about.education} />
        <ListSection title="Idiomas" items={about.languages} />

        <section className="about-section">
          <h3 className="about-h">Ferramentas</h3>
          <ul className="about-chips">
            {tools.map((tool) => (
              <li key={tool}>{tool}</li>
            ))}
          </ul>
        </section>

        <section className="about-section">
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
