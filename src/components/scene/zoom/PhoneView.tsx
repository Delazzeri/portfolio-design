"use client";

import { motion, useReducedMotion } from "motion/react";
import type { CSSProperties } from "react";
import type { Piece } from "@/types";
import { PageView } from "./WipViews";

/** Proporção da tela (largura/altura), a mesma da miniatura na mesa. */
const SCREEN_ASPECT = 0.49;

/**
 * Celular no zoom: na mesa ele está deitado, então a tela aparece de frente no
 * centro, como se fosse levantado, com a peça mobile em alta resolução. As
 * imagens da peça ficam empilhadas e a tela rola sozinha (roda, arraste e
 * setas ↑ ↓ rolam). As setas da PickerBar trocam a peça.
 */
export function PhoneView({ piece }: { piece: Piece }) {
  const reduceMotion = useReducedMotion();
  // Medidas da rolagem (barra, contorno de foco) na escala da cena.
  const screenStyle: CSSProperties & { "--dk": string } = { "--dk": "1cqw" };
  return (
    <motion.div
      className="phone-frame absolute top-[45%] left-1/2 z-30 h-[76%]"
      style={{ aspectRatio: `${SCREEN_ASPECT * 1.1} / 1.04`, x: "-50%", y: "-50%" }}
      initial={reduceMotion ? false : { opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
    >
      <div className="phone-screen relative size-full overflow-hidden bg-[#f4f1ea]" style={screenStyle}>
        <PageView key={piece.slug} piece={piece} stack />
      </div>
    </motion.div>
  );
}
