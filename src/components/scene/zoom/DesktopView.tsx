"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import type { HotspotArt, Piece } from "@/types";
import { t } from "@/lib/text";
import { WipView } from "./WipViews";
import { pad2, useSecond } from "@/lib/clock";
import { BOX_ASPECT, DESKTOP_COLORS, TASKBAR_H, TASKBAR_TOP, WALLPAPER, desktopGeometry } from "@/lib/desktop-layout";

/** Com zoom a tela fica reta e de frente: ícones na proporção da caixa. */
const GEO = desktopGeometry(BOX_ASPECT);

/** `parent`: subpasta (abre dentro da janela da pasta-mãe). */
export type DesktopFolderView = { id: string; title: string; pieces: Piece[]; parent?: string };

type DesktopViewProps = {
  art: HotspotArt;
  /** Nome da área de trabalho (aparece na barra de tarefas). */
  title: string;
  folders: DesktopFolderView[];
  /** Peças fora de pastas: imagens soltas na área de trabalho. */
  files: Piece[];
  /** Abre a peça no visualizador (galeria completa, zoom). */
  onOpenPiece: (slug: string) => void;
  /** ESC fecha janelas (desligado com o visualizador aberto). */
  keyboard: boolean;
  /** Peça a abrir numa janela assim que a área de trabalho aparece (vinda da lista). */
  initialOpen?: string | null;
};

type Win = { key: string; kind: "folder" | "file"; id: string; x: number; y: number; z: number };

const WIN_SIZE = { folder: { w: 0.5, h: 0.56 }, file: { w: 0.56, h: 0.68 }, wip: { w: 0.62, h: 0.76 } } as const;
const pct = (f: number) => `${f * 100}%`;

/**
 * Área de trabalho fictícia no monitor principal (visual próprio, sem marcas
 * de sistemas reais): ícones de pastas e imagens, janelas arrastáveis, barra
 * de tarefas com relógio e cursor pixel. Clique seleciona; segundo clique,
 * duplo clique ou Enter abre.
 */
export function DesktopView({ art, title, folders, files, onOpenPiece, keyboard, initialOpen }: DesktopViewProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [windows, setWindows] = useState<Win[]>(() =>
    initialOpen ? [{ key: `file:${initialOpen}`, kind: "file", id: initialOpen, x: 0.2, y: 0.05, z: 1 }] : [],
  );
  const [selected, setSelected] = useState<string | null>(null);
  const [cursor, setCursor] = useState<{ x: number; y: number } | null>(null);
  const zRef = useRef(1);
  const dragRef = useRef<{ key: string; px: number; py: number; x: number; y: number } | null>(null);

  const pieceBySlug = new Map<string, Piece>();
  folders.forEach((f) => f.pieces.forEach((p) => pieceBySlug.set(p.slug, p)));
  files.forEach((p) => pieceBySlug.set(p.slug, p));

  /** Projetos em andamento ganham janela maior (livro, página rolando). */
  const sizeOf = (w: Win) => (w.kind === "file" && pieceBySlug.get(w.id)?.wip ? WIN_SIZE.wip : WIN_SIZE[w.kind]);

  const winTitle = (w: Win) =>
    w.kind === "folder"
      ? (folders.find((f) => f.id === w.id)?.title ?? "")
      : t(pieceBySlug.get(w.id)?.title ?? { pt: "" });

  const open = useCallback((kind: Win["kind"], id: string) => {
    const key = `${kind}:${id}`;
    const z = ++zRef.current;
    setWindows((list) => {
      if (list.some((w) => w.key === key)) return list.map((w) => (w.key === key ? { ...w, z } : w));
      const n = list.length % 5;
      return [...list, { key, kind, id, x: 0.2 + n * 0.045, y: 0.05 + n * 0.055, z }];
    });
  }, []);

  const focusWin = (key: string) => {
    const z = ++zRef.current;
    setWindows((list) => list.map((w) => (w.key === key ? { ...w, z } : w)));
  };

  const close = useCallback((key: string) => {
    setWindows((list) => list.filter((w) => w.key !== key));
    // Devolve o foco ao ícone da área de trabalho que abriu a janela.
    const id = key.slice(key.indexOf(":") + 1);
    requestAnimationFrame(() => {
      const root = rootRef.current;
      const icon =
        root?.querySelector<HTMLElement>(`[data-desktop-id="${CSS.escape(id)}"]`) ??
        root?.querySelector<HTMLElement>("[data-zoom-item]");
      icon?.focus({ preventScroll: true });
    });
  }, []);

  // ESC fecha a janela da frente antes de a cena sair do zoom.
  useEffect(() => {
    if (!keyboard || windows.length === 0) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      e.preventDefault();
      const top = windows.reduce((a, b) => (b.z > a.z ? b : a));
      close(top.key);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [keyboard, windows, close]);

  // Cursor pixel (só mouse) e arraste das janelas.
  const toFraction = (clientX: number, clientY: number) => {
    const box = rootRef.current?.getBoundingClientRect();
    if (!box || box.width === 0) return null;
    return { x: (clientX - box.left) / box.width, y: (clientY - box.top) / box.height };
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const f = toFraction(e.clientX, e.clientY);
    if (!f) return;
    if (e.pointerType === "mouse") setCursor(f);
    const drag = dragRef.current;
    if (drag) {
      const dragged = windows.find((w) => w.key === drag.key);
      const size = dragged ? sizeOf(dragged) : WIN_SIZE.folder;
      const x = Math.min(0.92, Math.max(0.08 - size.w, drag.x + f.x - drag.px));
      const y = Math.min(TASKBAR_TOP - 0.07, Math.max(0.04, drag.y + f.y - drag.py));
      setWindows((list) => list.map((w) => (w.key === drag.key ? { ...w, x, y } : w)));
    }
  };

  const startDrag = (e: ReactPointerEvent<HTMLDivElement>, w: Win) => {
    if ((e.target as HTMLElement).closest("button")) return;
    const f = toFraction(e.clientX, e.clientY);
    if (!f) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { key: w.key, px: f.x, py: f.y, x: w.x, y: w.y };
    focusWin(w.key);
  };

  const endDrag = () => {
    dragRef.current = null;
  };

  const second = useSecond();
  const clock = second === null ? "--:--" : (() => {
    const d = new Date(second * 1000);
    return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
  })();

  const topZ = windows.reduce((m, w) => Math.max(m, w.z), 0);

  const items = [
    ...folders.filter((f) => !f.parent).map((f) => ({ kind: "folder" as const, id: f.id, label: f.title, piece: null })),
    ...files.map((p) => ({ kind: "file" as const, id: p.slug, label: t(p.title), piece: p })),
  ];

  return (
    <div
      ref={rootRef}
      className={`desktop pointer-events-auto absolute overflow-hidden ${cursor ? "desktop-hide-cursor" : ""}`}
      onPointerMove={onPointerMove}
      onPointerLeave={() => setCursor(null)}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onClick={(e) => {
        if ((e.target as HTMLElement).dataset.desktopBg !== undefined) setSelected(null);
      }}
      style={{
        left: `${art.rect.left}%`,
        top: `${art.rect.top}%`,
        width: `${art.rect.width}%`,
        height: `${art.rect.height}%`,
        background: WALLPAPER,
      }}
    >
      {/*
        Tudo é desenhado 4× maior e reduzido para ¼: no celular o navegador
        impõe um tamanho mínimo de fonte, e os textos (antes do zoom da câmera)
        ficariam abaixo dele. --dk = 1cqw da cena nessa escala.
      */}
      <div data-desktop-bg="" className="desktop-inner absolute top-0 left-0 h-[400%] w-[400%] origin-top-left scale-25">
      {/* Ícones da área de trabalho */}
      {items.map((it, i) => {
        const slot = GEO.slot(i);
        return (
          <DesktopIcon
            key={`${it.kind}:${it.id}`}
            id={it.id}
            label={it.label}
            kindLabel={it.kind === "folder" ? "pasta" : "imagem"}
            pieceSlug={it.piece?.slug}
            zoomItem={i === 0}
            selected={selected === `${it.kind}:${it.id}`}
            onSelect={() => setSelected(`${it.kind}:${it.id}`)}
            onOpen={() => open(it.kind, it.id)}
            graphic={it.piece ? <FileGraphic piece={it.piece} /> : <FolderGraphic />}
            style={{ position: "absolute", left: pct(slot.x), top: pct(slot.y), width: pct(GEO.cellW) }}
            graphicStyle={{ width: `${(GEO.iconW / GEO.cellW) * 100}%`, aspectRatio: "1 / 1" }}
            onDesktop
          />
        );
      })}

      {/* Janelas */}
      {windows.map((w) => {
        const size = sizeOf(w);
        const active = w.z === topZ;
        const folder = w.kind === "folder" ? folders.find((f) => f.id === w.id) : undefined;
        const subfolders = folder ? folders.filter((f) => f.parent === folder.id) : [];
        const piece = w.kind === "file" ? pieceBySlug.get(w.id) : undefined;
        return (
          <div
            key={w.key}
            role="group"
            aria-label={winTitle(w)}
            onPointerDown={() => !active && focusWin(w.key)}
            className="desktop-window absolute flex flex-col"
            style={{ left: pct(w.x), top: pct(w.y), width: pct(size.w), height: pct(size.h), zIndex: w.z }}
          >
            <div
              onPointerDown={(e) => startDrag(e, w)}
              className={`desktop-titlebar flex shrink-0 touch-none items-center gap-[calc(0.2*var(--dk))] select-none ${active ? "is-active" : ""}`}
            >
              <span className="font-pixel min-w-0 flex-1 truncate">{winTitle(w)}</span>
              <button type="button" aria-label={`Fechar ${winTitle(w)}`} onClick={() => close(w.key)} className="desktop-close">
                ×
              </button>
            </div>

            {folder && (
              <div className="desktop-folder-body flex min-h-0 flex-1 flex-col">
                <div className="flex min-h-0 flex-1 flex-wrap content-start gap-[calc(0.3*var(--dk))] overflow-auto p-[calc(0.35*var(--dk))]">
                  {subfolders.map((sub) => (
                    <DesktopIcon
                      key={sub.id}
                      id={sub.id}
                      label={sub.title}
                      kindLabel="pasta"
                      selected={selected === `in:${sub.id}`}
                      onSelect={() => setSelected(`in:${sub.id}`)}
                      onOpen={() => open("folder", sub.id)}
                      graphic={<FolderGraphic />}
                      style={{ width: "22%" }}
                      graphicStyle={{ width: "70%", aspectRatio: "1 / 1" }}
                    />
                  ))}
                  {folder.pieces.map((p) => (
                    <DesktopIcon
                      key={p.slug}
                      id={`${folder.id}/${p.slug}`}
                      label={t(p.title)}
                      kindLabel="imagem"
                      pieceSlug={p.slug}
                      selected={selected === `in:${folder.id}/${p.slug}`}
                      onSelect={() => setSelected(`in:${folder.id}/${p.slug}`)}
                      onOpen={() => open("file", p.slug)}
                      graphic={<FileGraphic piece={p} />}
                      style={{ width: "22%" }}
                      graphicStyle={{ width: "70%", aspectRatio: "1 / 1" }}
                    />
                  ))}
                </div>
                <div className="desktop-status font-pixel shrink-0">
                  {subfolders.length + folder.pieces.length} {subfolders.length + folder.pieces.length === 1 ? "item" : "itens"}
                </div>
              </div>
            )}

            {piece && piece.wip && <WipBody piece={piece} />}
            {piece && !piece.wip && <FileBody piece={piece} onExpand={() => onOpenPiece(piece.slug)} />}
          </div>
        );
      })}

      {/* Barra de tarefas */}
      {/* Vai até o fim da tela, por baixo da moldura inclinada; o conteúdo fica na faixa visível. */}
      <div
        className="absolute inset-x-0 bottom-0 z-[100000]"
        style={{
          top: pct(TASKBAR_TOP),
          background: DESKTOP_COLORS.taskbar,
          borderTop: `calc(0.06*var(--dk)) solid ${DESKTOP_COLORS.taskbarLine}`,
        }}
      >
      <div
        className="flex items-center gap-[calc(0.2*var(--dk))] px-[calc(0.2*var(--dk))]"
        style={{ height: pct(TASKBAR_H / (1 - TASKBAR_TOP)) }}
      >
        <span className="font-pixel flex shrink-0 items-center gap-[calc(0.15*var(--dk))] px-[calc(0.2*var(--dk))] text-[calc(0.5*var(--dk))] leading-none text-white/85">
          <span aria-hidden className="inline-block size-[calc(0.4*var(--dk))] bg-(--accent)" />
          {title}
        </span>
        <div className="flex min-w-0 flex-1 gap-[calc(0.15*var(--dk))] overflow-hidden">
          {windows.map((w) => (
            <button
              key={w.key}
              type="button"
              onClick={() => focusWin(w.key)}
              aria-pressed={w.z === topZ}
              className={`desktop-task font-pixel min-w-0 truncate ${w.z === topZ ? "is-active" : ""}`}
            >
              {winTitle(w)}
            </button>
          ))}
        </div>
        <span className="font-pixel shrink-0 pr-[calc(0.35*var(--dk))] pl-[calc(0.2*var(--dk))] text-[calc(0.5*var(--dk))] leading-none text-white/85 tabular-nums">
          {clock}
        </span>
      </div>
      </div>

      {/* Cursor pixel */}
      {cursor && (
        <svg
          aria-hidden
          viewBox="0 0 11 17"
          shapeRendering="crispEdges"
          className="pointer-events-none absolute z-[100001]"
          style={{ left: pct(cursor.x), top: pct(cursor.y), width: "3.2%", overflow: "visible" }}
        >
          {CURSOR.map((row, y) =>
            row.split("").map((c, x) =>
              c === "." ? null : <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={c === "X" ? "#000" : "#fff"} />,
            ),
          )}
        </svg>
      )}
      </div>
    </div>
  );
}

const CURSOR = [
  "X..........",
  "XX.........",
  "XWX........",
  "XWWX.......",
  "XWWWX......",
  "XWWWWX.....",
  "XWWWWWX....",
  "XWWWWWWX...",
  "XWWWWWWWX..",
  "XWWWWWWWWX.",
  "XWWWWWXXXXX",
  "XWWXWWX....",
  "XWX.XWWX...",
  "XX..XWWX...",
  "X....XWWX..",
  ".....XWWX..",
  "......XX...",
];

type DesktopIconProps = {
  id: string;
  label: string;
  kindLabel: string;
  pieceSlug?: string;
  zoomItem?: boolean;
  selected: boolean;
  onSelect: () => void;
  onOpen: () => void;
  graphic: ReactNode;
  style: CSSProperties;
  graphicStyle: CSSProperties;
  /** Na área de trabalho (texto claro) ou dentro de uma pasta (texto escuro). */
  onDesktop?: boolean;
};

function DesktopIcon({
  id,
  label,
  kindLabel,
  pieceSlug,
  zoomItem,
  selected,
  onSelect,
  onOpen,
  graphic,
  style,
  graphicStyle,
  onDesktop,
}: DesktopIconProps) {
  return (
    <button
      type="button"
      data-desktop-id={id}
      data-piece={pieceSlug}
      data-zoom-item={zoomItem ? "" : undefined}
      aria-label={`${label} (${kindLabel})`}
      onClick={() => (selected ? onOpen() : onSelect())}
      onDoubleClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          onOpen();
        }
      }}
      className={`desktop-icon flex cursor-pointer flex-col items-center gap-[calc(0.12*var(--dk))] ${onDesktop ? "on-desktop" : ""} ${
        selected ? "is-selected" : ""
      }`}
      style={style}
    >
      <span className="desktop-icon-graphic block" style={graphicStyle}>
        {graphic}
      </span>
      <span className="desktop-icon-label font-pixel">{label}</span>
    </button>
  );
}

function FolderGraphic() {
  return (
    <svg viewBox="0 0 16 13" shapeRendering="crispEdges" className="block size-full" aria-hidden>
      <rect x={0} y={0} width={6} height={2} fill={DESKTOP_COLORS.folderDark} />
      <rect x={0} y={2} width={16} height={11} fill={DESKTOP_COLORS.folderDark} />
      <rect x={0} y={4} width={16} height={9} fill={DESKTOP_COLORS.folder} />
      <rect x={1} y={5} width={14} height={1} fill="#f6d27a" />
      <rect x={0} y={12} width={16} height={1} fill="#8a6220" />
    </svg>
  );
}

function FileGraphic({ piece }: { piece: Piece }) {
  const img = piece.images[0];
  return (
    <span
      className="block size-full p-[8%] shadow-[calc(0.06*var(--dk))_calc(0.06*var(--dk))_0_0_rgba(0,0,0,0.5)]"
      style={{ background: DESKTOP_COLORS.fileFrame }}
    >
      {img && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={img.thumb ?? img.src} alt="" draggable={false} className="block size-full object-cover" />
      )}
    </span>
  );
}

/** Projeto em andamento: visto dentro da janela (sem o visualizador), com a etapa. */
function WipBody({ piece }: { piece: Piece }) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="relative min-h-0 flex-1">
        <WipView piece={piece} />
      </div>
      <div className="desktop-status font-pixel flex shrink-0 items-center justify-between gap-[calc(0.3*var(--dk))]">
        <span>Em andamento</span>
        {piece.wip && <span className="browser-stage font-pixel">● {t(piece.wip.stage)}</span>}
      </div>
    </div>
  );
}

function FileBody({ piece, onExpand }: { piece: Piece; onExpand: () => void }) {
  const img = piece.images[0];
  const count = piece.images.length;
  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[#0b0c0f]">
      {img && (
        <button
          type="button"
          data-piece={piece.slug}
          aria-label={`Ampliar ${t(piece.title)}`}
          onClick={onExpand}
          className="relative min-h-0 flex-1 cursor-zoom-in outline-none focus-visible:outline-[calc(0.08*var(--dk))] focus-visible:outline-(--accent)"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={img.thumb ?? img.src}
            alt={t(img.alt)}
            width={img.width}
            height={img.height}
            draggable={false}
            className="absolute inset-0 size-full object-contain"
          />
        </button>
      )}
      <div className="desktop-status font-pixel flex shrink-0 items-center justify-between gap-[calc(0.3*var(--dk))]">
        <span>
          {count} {count === 1 ? "imagem" : "imagens"}
        </span>
        <button type="button" onClick={onExpand} className="desktop-btn font-pixel whitespace-nowrap">
          Ampliar ⤢
        </button>
      </div>
    </div>
  );
}
