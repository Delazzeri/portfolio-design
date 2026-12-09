"use client";

import { useSyncExternalStore } from "react";

/**
 * Segundo guardado, que só muda no tique do relógio. Ler `Date.now()` direto no
 * snapshot fazia o valor mudar entre a renderização e o commit quando o segundo
 * virava no meio (comum com a página carregando o 3D ou num aparelho lento), e o
 * React re-renderizava em loop ("Maximum update depth exceeded").
 */
let current = Math.floor(Date.now() / 1000);

function subscribe(onTick: () => void): () => void {
  current = Math.floor(Date.now() / 1000);
  const id = window.setInterval(() => {
    current = Math.floor(Date.now() / 1000);
    onTick();
  }, 1000);
  return () => window.clearInterval(id);
}

const getSecond = (): number => current;
const getServerSecond = (): null => null;

/** Segundo atual (epoch), atualizando a cada segundo. `null` no servidor. */
export function useSecond(): number | null {
  return useSyncExternalStore(subscribe, getSecond, getServerSecond);
}

const getHour = (): number => new Date(current * 1000).getHours();

/**
 * Hora local (0–23); só re-renderiza quando a hora vira. Para quem não mostra os
 * segundos (a cena inteira re-renderizava a cada segundo só para saber a hora).
 */
export function useHour(): number | null {
  return useSyncExternalStore(subscribe, getHour, getServerSecond);
}

export const pad2 = (n: number): string => String(n).padStart(2, "0");
