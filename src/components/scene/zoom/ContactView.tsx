"use client";

import { useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from "react";
import type { HotspotArt } from "@/types";
import { BAR_H, BROWSER_COLORS, TAB_H } from "@/lib/browser-layout";
import {
  EMAIL_SUBJECT,
  INSTAGRAM_URL,
  LINKEDIN_URL,
  WHATSAPP_MESSAGE,
  contactEmail,
  contactPhoneDisplay,
  contactProfile,
  emailHref,
  whatsappHref,
} from "@/data/contact";

export const CONTACT_CHANNELS = [
  { id: "linkedin", label: "LinkedIn", color: "#3a78c2" },
  { id: "instagram", label: "Instagram", color: "#c8508f" },
  { id: "email", label: "E-mail", color: "#e8b54a" },
  { id: "whatsapp", label: "WhatsApp", color: "#3fae6a" },
] as const;

type ChannelId = (typeof CONTACT_CHANNELS)[number]["id"];

const pct = (f: number) => `${f * 100}%`;

function address(id: ChannelId): string {
  if (id === "linkedin") return LINKEDIN_URL.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, "");
  if (id === "instagram") return INSTAGRAM_URL ? INSTAGRAM_URL.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, "") : "instagram";
  if (id === "email") return "novo e-mail";
  return "conversa no whatsapp";
}

/**
 * Contato no monitor secundário: navegador fictício com uma aba por canal
 * (LinkedIn, Instagram, E-mail, WhatsApp). O conteúdo fica à direita (a
 * cabeça, desfocada, cobre a esquerda). Visual próprio, sem logos das marcas.
 */
export function ContactView({ art }: { art: HotspotArt }) {
  const [index, setIndex] = useState(0);
  const tabsRef = useRef<HTMLDivElement>(null);
  const channel = CONTACT_CHANNELS[index];
  const mask = `url("${art.zoomMask ?? art.mask}")`;

  const onTabKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const n = CONTACT_CHANNELS.length;
    const next =
      e.key === "ArrowRight" ? (index + 1) % n
      : e.key === "ArrowLeft" ? (index - 1 + n) % n
      : e.key === "Home" ? 0
      : e.key === "End" ? n - 1
      : null;
    if (next === null) return;
    e.preventDefault();
    setIndex(next);
    tabsRef.current?.querySelectorAll<HTMLElement>('[role="tab"]')[next]?.focus();
  };

  return (
    <div
      className="pointer-events-auto absolute overflow-hidden"
      style={{
        left: `${art.rect.left}%`,
        top: `${art.rect.top}%`,
        width: `${art.rect.width}%`,
        height: `${art.rect.height}%`,
        maskImage: mask,
        WebkitMaskImage: mask,
        maskSize: "100% 100%",
        WebkitMaskSize: "100% 100%",
      }}
    >
      {/* Desenhado 4× maior e reduzido (mínimo de fonte no celular); ver DesktopView. */}
      <div className="browser-inner absolute top-0 left-0 flex h-[400%] w-[400%] origin-top-left scale-25 flex-col">
        <div
          ref={tabsRef}
          role="tablist"
          aria-label="Contato"
          onKeyDown={onTabKey}
          className="flex shrink-0 items-end gap-[calc(0.12*var(--dk))] px-[calc(0.3*var(--dk))]"
          style={{ height: pct(TAB_H), background: BROWSER_COLORS.tabStrip }}
        >
          {CONTACT_CHANNELS.map((c, i) => (
            <button
              key={c.id}
              type="button"
              role="tab"
              id={`contact-tab-${c.id}`}
              aria-selected={i === index}
              aria-controls="contact-panel"
              tabIndex={i === index ? 0 : -1}
              data-zoom-item={i === index ? "" : undefined}
              onClick={() => setIndex(i)}
              className={`browser-tab font-pixel ${i === index ? "is-active" : ""}`}
            >
              <span aria-hidden className="browser-favicon" style={{ background: c.color }} />
              <span className="min-w-0 truncate">{c.label}</span>
            </button>
          ))}
        </div>

        <div
          className="flex shrink-0 items-center gap-[calc(0.25*var(--dk))] px-[calc(0.3*var(--dk))]"
          style={{ height: pct(BAR_H), background: BROWSER_COLORS.toolbar }}
        >
          <span aria-hidden className="font-pixel shrink-0 text-[calc(0.5*var(--dk))] leading-none text-white/45">
            ← → ⟳
          </span>
          <div
            className="font-pixel flex min-w-0 flex-1 items-center px-[calc(0.3*var(--dk))] text-[calc(0.45*var(--dk))] leading-none text-white/80"
            style={{ height: "70%", background: BROWSER_COLORS.address }}
          >
            <span className="min-w-0 truncate">{address(channel.id)}</span>
          </div>
        </div>

        <div
          id="contact-panel"
          role="tabpanel"
          aria-labelledby={`contact-tab-${channel.id}`}
          className="contact-page relative min-h-0 flex-1 overflow-hidden"
          style={{ ["--channel" as string]: channel.color }}
        >
          {/* Faixa da cor do canal no topo da "página" */}
          <div aria-hidden className="absolute inset-x-0 top-0 h-[14%]" style={{ background: channel.color, opacity: 0.85 }} />
          {/* Conteúdo à direita: a cabeça cobre a metade esquerda */}
          <div className="absolute top-[8%] right-[4%] bottom-[6%] left-[44%] flex flex-col">
            {(channel.id === "linkedin" || channel.id === "instagram") && <ProfileCard channel={channel.id} />}
            {channel.id === "email" && <EmailCard />}
            {channel.id === "whatsapp" && <WhatsappCard />}
          </div>
        </div>
      </div>
    </div>
  );
}

function ProfileCard({ channel }: { channel: "linkedin" | "instagram" }) {
  const href = channel === "linkedin" ? LINKEDIN_URL : INSTAGRAM_URL;
  const label = channel === "linkedin" ? "LinkedIn" : "Instagram";
  return (
    <div className="contact-card flex flex-1 flex-col">
      <div className="flex items-end gap-[calc(0.4*var(--dk))]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={contactProfile.photos[channel]} alt={`Foto de ${contactProfile.name}`} className="contact-avatar" />
        <div className="min-w-0 pb-[calc(0.1*var(--dk))]">
          <p className="contact-name font-pixel">{contactProfile.name}</p>
          <p className="contact-role">{contactProfile.role}</p>
        </div>
      </div>
      <p className="contact-bio">{channel === "linkedin" ? contactProfile.linkedinBio : contactProfile.instagramBio}</p>
      <div className="mt-auto">
        {href ? (
          <a href={href} target="_blank" rel="noopener noreferrer" className="contact-btn font-pixel">
            Ver perfil no {label} ↗
          </a>
        ) : (
          <span className="contact-btn is-disabled font-pixel" aria-disabled="true">
            Link em breve
          </span>
        )}
      </div>
    </div>
  );
}

function EmailCard() {
  const [copied, setCopied] = useState(false);
  const email = contactEmail();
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
    <div className="contact-card flex flex-1 flex-col">
      <p className="contact-name font-pixel">Novo e-mail</p>
      <dl className="contact-fields">
        <dt>Para</dt>
        <dd className="select-all">{email}</dd>
        <dt>Assunto</dt>
        <dd>{EMAIL_SUBJECT}</dd>
      </dl>
      <div className="mt-auto flex flex-wrap gap-[calc(0.25*var(--dk))]">
        <a href={emailHref()} className="contact-btn font-pixel">
          Escrever e-mail ↗
        </a>
        <button type="button" onClick={copy} className="contact-btn is-secondary font-pixel" aria-live="polite">
          {copied ? "Copiado!" : "Copiar endereço"}
        </button>
      </div>
    </div>
  );
}

function WhatsappCard() {
  return (
    <div className="contact-card flex flex-1 flex-col">
      <p className="contact-name font-pixel">{contactProfile.name}</p>
      <p className="contact-role">{contactPhoneDisplay()}</p>
      <div className="contact-chat">
        <p className="contact-bubble">{WHATSAPP_MESSAGE}</p>
      </div>
      <div className="mt-auto">
        <a href={whatsappHref()} target="_blank" rel="noopener noreferrer" className="contact-btn font-pixel">
          Abrir conversa ↗
        </a>
      </div>
    </div>
  );
}
