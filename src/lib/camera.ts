import type { HotspotRect } from "@/types";

export type CameraView = { scale: number; x: string; y: string };

export const CAMERA_IDLE: CameraView = { scale: 1, x: "0%", y: "0%" };

const MAX_SCALE = 6;

/**
 * Enquadramento que faz o retângulo (em % da cena) ocupar a tela, com margem.
 * Usado com `transform-origin: 0 0`; x/y em % do próprio elemento (a cena).
 */
export function fitCamera(rect: HotspotRect, margin = 0.1, maxScale = MAX_SCALE): CameraView {
  const w = rect.width / 100;
  const h = rect.height / 100;
  const scale = Math.min(maxScale, 1 / (w * (1 + margin * 2)), 1 / (h * (1 + margin * 2)));
  const cx = rect.left / 100 + w / 2;
  const cy = rect.top / 100 + h / 2;
  // Centraliza e não deixa aparecer borda vazia fora da cena.
  const clamp = (v: number) => Math.min(0, Math.max(1 - scale, v));
  const x = clamp(0.5 - cx * scale);
  const y = clamp(0.5 - cy * scale);
  return { scale, x: `${(x * 100).toFixed(3)}%`, y: `${(y * 100).toFixed(3)}%` };
}
