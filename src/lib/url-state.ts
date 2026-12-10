"use client";

import { useSyncExternalStore } from "react";

/**
 * Estado da cena guardado na URL (?peca=<slug>, ?debug=1).
 *
 * Lê `window.location` direto (em vez de `useSearchParams`) para a cena
 * continuar autocontida e prerenderizável, sem exigir um <Suspense> no layout
 * de quem a encaixar.
 */

const URL_CHANGE_EVENT = "roomscene:urlchange";

function subscribe(onChange: () => void): () => void {
  window.addEventListener("popstate", onChange);
  window.addEventListener(URL_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("popstate", onChange);
    window.removeEventListener(URL_CHANGE_EVENT, onChange);
  };
}

const getSnapshot = (): string => window.location.search;
const getServerSnapshot = (): string => "";

export function useSearchParam(name: string): string | null {
  const search = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return new URLSearchParams(search).get(name);
}

function buildUrl(updates: Record<string, string | null>): string {
  const url = new URL(window.location.href);
  for (const [name, value] of Object.entries(updates)) {
    if (value === null) url.searchParams.delete(name);
    else url.searchParams.set(name, value);
  }
  return `${url.pathname}${url.search}${url.hash}`;
}

/** Marca usada para saber se a entrada atual do histórico foi criada pela cena. */
const STATE_KEY = "roomscenePiece";

export function pushSearchParam(name: string, value: string): void {
  pushSearchParams({ [name]: value });
}

/** Vários parâmetros num passo só do histórico (null remove). */
export function pushSearchParams(updates: Record<string, string | null>): void {
  window.history.pushState(
    { ...(window.history.state as object | null), [STATE_KEY]: true },
    "",
    buildUrl(updates),
  );
  window.dispatchEvent(new Event(URL_CHANGE_EVENT));
}

/** Troca parâmetros sem criar um passo no histórico (null remove). */
export function replaceSearchParams(updates: Record<string, string | null>): void {
  window.history.replaceState(window.history.state, "", buildUrl(updates));
  window.dispatchEvent(new Event(URL_CHANGE_EVENT));
}

/**
 * Remove o parâmetro. Se a entrada atual foi criada por `pushSearchParam`,
 * volta no histórico (assim o botão "voltar" não reabre a peça); se a página
 * foi aberta direto por um link, apenas substitui a URL.
 */
export function clearSearchParam(name: string): void {
  const state = window.history.state as Record<string, unknown> | null;
  if (state?.[STATE_KEY]) {
    window.history.back();
    return;
  }
  window.history.replaceState(state, "", buildUrl({ [name]: null }));
  window.dispatchEvent(new Event(URL_CHANGE_EVENT));
}
