"use client";

import { useSyncExternalStore } from "react";

function subscribe(onTick: () => void): () => void {
  const id = window.setInterval(onTick, 1000);
  return () => window.clearInterval(id);
}

const getSecond = (): number => Math.floor(Date.now() / 1000);
const getServerSecond = (): null => null;

/** Segundo atual (epoch), atualizando a cada segundo. `null` no servidor. */
export function useSecond(): number | null {
  return useSyncExternalStore(subscribe, getSecond, getServerSecond);
}

export const pad2 = (n: number): string => String(n).padStart(2, "0");
