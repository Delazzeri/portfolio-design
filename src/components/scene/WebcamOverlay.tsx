"use client";

import { pad2 as pad, useSecond } from "@/lib/clock";

function formatTimestamp(seconds: number): string {
  const d = new Date(seconds * 1000);
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}  ${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}

type WebcamOverlayProps = {
  /** Escala da câmera (1 = sem zoom). */
  zoom?: number;
};

/** HUD de webcam por cima da cena. Nunca captura cliques. */
export function WebcamOverlay({ zoom = 1 }: WebcamOverlayProps) {
  const second = useSecond();

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-20 select-none">
      {/* Scanlines + vinheta */}
      <div className="webcam-scanlines absolute inset-0" />
      <div className="webcam-vignette absolute inset-0" />

      {/* REC */}
      <div className="font-pixel absolute top-[3%] left-[2.5%] flex items-center gap-2 text-[clamp(14px,2.2vw,28px)] leading-none text-white drop-shadow-[2px_2px_0_rgba(0,0,0,0.85)]">
        <span className="rec-dot inline-block size-[0.6em] bg-[#ff2a2a]" />
        REC
      </div>

      {/* Zoom da câmera (só com zoom; não há "CAM 02", então sem "CAM 01", pedido do Eduardo) */}
      {zoom > 1.01 && (
        <div className="font-pixel absolute top-[3%] right-[2.5%] text-[clamp(14px,2.2vw,28px)] leading-none text-(--accent) drop-shadow-[2px_2px_0_rgba(0,0,0,0.85)]">
          ZOOM {zoom.toFixed(1)}×
        </div>
      )}

      {/* Timestamp */}
      <div className="font-pixel absolute bottom-[3%] left-[2.5%] text-[clamp(14px,2.2vw,28px)] leading-none whitespace-pre text-white/90 tabular-nums drop-shadow-[2px_2px_0_rgba(0,0,0,0.85)]">
        {second === null ? "--/--/----  --:--:--" : formatTimestamp(second)}
      </div>
    </div>
  );
}
