"use client";

import {
  useCallback,
  useEffect,
  type KeyboardEvent as ReactKeyboardEvent,
  type RefObject,
} from "react";

const FOCUSABLE =
  'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

// Contador para que dois diálogos abrindo/fechando ao mesmo tempo
// (ex.: lista → peça) não destravem o scroll antes da hora.
let lockCount = 0;
let savedOverflow = "";

function lockScroll(): void {
  if (lockCount++ === 0) {
    savedOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
  }
}

function unlockScroll(): void {
  if (--lockCount === 0) document.body.style.overflow = savedOverflow;
}

type UseDialogOptions = {
  dialogRef: RefObject<HTMLElement | null>;
  initialFocusRef: RefObject<HTMLElement | null>;
  onClose: () => void;
};

/** Foco inicial, ESC, focus trap e bloqueio de scroll para modais. */
export function useDialog({ dialogRef, initialFocusRef, onClose }: UseDialogOptions) {
  useEffect(() => {
    initialFocusRef.current?.focus();
    lockScroll();
    return unlockScroll;
  }, [initialFocusRef]);

  useEffect(() => {
    // Captura: o modal trata o ESC antes da cena (que usaria para sair do zoom).
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      e.preventDefault();
      onClose();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [onClose]);

  const onKeyDown = useCallback(
    (e: ReactKeyboardEvent<HTMLElement>) => {
      if (e.key !== "Tab" || !dialogRef.current) return;
      const items = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (items.length === 0) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    },
    [dialogRef],
  );

  return { onKeyDown };
}
