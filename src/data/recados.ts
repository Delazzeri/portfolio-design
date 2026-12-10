import type { GuestbookEntry } from "@/types";

/**
 * Recados publicados no caderno da mesa (zoom/GuestbookView).
 *
 * Sem banco de dados: cada recado enviado chega por e-mail ao Eduardo
 * (rota /api/recados) com um trecho pronto. Para publicar, cole o trecho
 * dentro da lista abaixo (a ordem não importa: o caderno mostra os mais novos
 * primeiro). Recado que não for colado aqui não aparece no site.
 */
export const recados: GuestbookEntry[] = [];
