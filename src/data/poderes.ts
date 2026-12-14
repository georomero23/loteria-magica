// Cartas de poder. Agregar una carta es agregar un objeto a PODERES; el motor no cambia.
// Los números de cada carta viven en BALANCE.poderes.

import type { DefPoder } from '../engine/tipos.ts';

export const PODERES: readonly DefPoder[] = [];

const POR_ID = new Map<string, DefPoder>(PODERES.map((p) => [p.id, p]));

/** Devuelve la carta de poder con ese id. Lanza un error si no existe. */
export function poder(id: string): DefPoder {
  const p = POR_ID.get(id);
  if (!p) throw new Error(`No existe la carta de poder ${id}`);
  return p;
}
