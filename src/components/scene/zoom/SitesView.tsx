"use client";

import { useEffect, useRef, type KeyboardEvent as ReactKeyboardEvent } from "react";
import type { HotspotArt, Piece } from "@/types";
import { t } from "@/lib/text";
import { BAR_H, BROWSER_COLORS, FAVICON_COLORS, TAB_H } from "@/lib/browser-layout";
import { SITE_ROLES, siteAddress } from "@/data/sites";
import { PageView } from "./WipViews";

const pct = (f: number) => `${f * 100}%`;

type SitesViewProps = {
  art: HotspotArt;
  sites: Piece[];
  index: number;
  onIndex: (index: number) => void;
};

/**
 * Monitor direito com zoom: navegador com uma aba por site. A página do site
 * (captura inteira, em blocos) rola sozinha; roda, arraste e ↑ ↓ rolam. Mesma
 * geometria da miniatura na cena (`drawBrowser` no SlotArt).
 */
export function SitesView({ art, sites, index, onIndex }: SitesViewProps) {
  const tabsRef = useRef<HTMLDivElement>(null);
  const current = sites[index];
  const mask = `url("${art.zoomMask ?? art.mask}")`;

  const onTabKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    const n = sites.length;
    const next =
      e.key === "ArrowRight" ? (index + 1) % n
      : e.key === "ArrowLeft" ? (index - 1 + n) % n
      : e.key === "Home" ? 0
      : e.key === "End" ? n - 1
      : null;
    if (next === null) return;
    e.preventDefault();
    e.stopPropagation();
    onIndex(next);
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
          aria-label="Sites"
          onKeyDown={onTabKey}
          className="flex shrink-0 items-end gap-[calc(0.12*var(--dk))] px-[calc(0.3*var(--dk))]"
          style={{ height: pct(TAB_H), background: BROWSER_COLORS.tabStrip }}
        >
          {sites.map((site, i) => (
            <button
              key={site.slug}
              type="button"
              role="tab"
              id={`site-tab-${site.slug}`}
              aria-selected={i === index}
              aria-controls="site-panel"
              tabIndex={i === index ? 0 : -1}
              data-zoom-item={i === index ? "" : undefined}
              onClick={() => onIndex(i)}
              className={`browser-tab font-pixel ${i === index ? "is-active" : ""}`}
            >
              <span aria-hidden className="browser-favicon" style={{ background: FAVICON_COLORS[i % FAVICON_COLORS.length] }} />
              <span className="min-w-0 truncate">{t(site.title)}</span>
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
            <span className="min-w-0 truncate">{current?.site ? siteAddress(current.site.url) : ""}</span>
          </div>
        </div>

        <div
          id="site-panel"
          role="tabpanel"
          aria-labelledby={current ? `site-tab-${current.slug}` : undefined}
          className="relative min-h-0 flex-1 overflow-hidden"
          style={{ background: BROWSER_COLORS.page }}
        >
          {current && <PageView key={current.slug} piece={current} stack />}
        </div>
      </div>
    </div>
  );
}

type SiteInfoProps = {
  sites: Piece[];
  index: number;
  onIndex: (index: number) => void;
  /** Recado sobre o site no caderno. */
  onComment: (slug: string) => void;
  /** ← → trocam de site (desligado com o visualizador aberto). */
  keyboard: boolean;
};

/**
 * Painel embaixo da cena (fora do zoom da câmera, para ficar legível), como o
 * da TV: nome do site, o que o Eduardo fez, setas e o link para o site.
 */
export function SiteInfo({ sites, index, onIndex, onComment, keyboard }: SiteInfoProps) {
  const count = sites.length;
  const current = sites[index];

  useEffect(() => {
    if (!keyboard || count <= 1) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.closest('[role="tablist"]')) return;
      if (e.key === "ArrowRight") onIndex((index + 1) % count);
      else if (e.key === "ArrowLeft") onIndex((index - 1 + count) % count);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [keyboard, count, index, onIndex]);

  if (!current?.site) return null;

  return (
    <div
      role="group"
      aria-label={`Site: ${t(current.title)}`}
      className="tv-panel site-panel font-pixel absolute bottom-[3%] left-1/2 z-40 flex -translate-x-1/2 flex-wrap items-center gap-x-4 gap-y-2 px-3 pt-2 pb-2.5"
    >
      <div className="min-w-[min(100%,15rem)] flex-1">
        <p className="flex items-baseline gap-2 text-[clamp(14px,1.7vw,22px)] leading-none text-(--accent)" aria-live="polite">
          <span className="text-white/55 tabular-nums">
            {index + 1}/{count}
          </span>
          <span className="min-w-0 truncate">{t(current.title)}</span>
        </p>
        <ul className="mt-1.5 flex flex-wrap items-center gap-1" aria-label="O que eu fiz">
          {SITE_ROLES.map((role) => (
            <li key={role} className="site-role">
              {role}
            </li>
          ))}
          {current.site.platform && (
            <li className="ml-1 text-[clamp(11px,1.1vw,15px)] text-white/70">· {t(current.site.platform)}</li>
          )}
        </ul>
        {current.site.note && (
          <p className="mt-1.5 text-[clamp(11px,1.1vw,15px)] leading-snug text-white/70">{t(current.site.note)}</p>
        )}
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {count > 1 && (
          <>
            <button type="button" aria-label="Site anterior" onClick={() => onIndex((index - 1 + count) % count)} className="scene-btn">
              ‹
            </button>
            <button type="button" aria-label="Próximo site" onClick={() => onIndex((index + 1) % count)} className="scene-btn">
              ›
            </button>
          </>
        )}
        <a href={current.site.url} target="_blank" rel="noopener noreferrer" className="scene-btn whitespace-nowrap no-underline">
          Abrir site ↗
        </a>
        <button type="button" onClick={() => onComment(current.slug)} className="scene-btn whitespace-nowrap">
          Recado
        </button>
      </div>
    </div>
  );
}
