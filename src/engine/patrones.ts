// Detección de patrones sobre las celdas de una ronda.

import { BALANCE, type ValorPatron } from '../data/balance.ts';
import { PATRONES, type Patron, type TipoPatron } from '../data/patrones.ts';
import type { CeldaRonda } from './tipos.ts';

/** Patrones con todas sus celdas marcadas. */
export function patronesCompletos(celdas: readonly CeldaRonda[]): Patron[] {
  return PATRONES.filter((p) => p.celdas.every((i) => celdas[i]?.marcada === true));
}

/** Celdas de los patrones, sin repetir y en orden. */
export function celdasDe(patrones: readonly Patron[]): number[] {
  const set = new Set<number>();
  for (const p of patrones) for (const c of p.celdas) set.add(c);
  return [...set].sort((a, b) => a - b);
}

/** Para cada celda sin marcar, los patrones que se completan si se marca. */
export function celdasQueCompletan(celdas: readonly CeldaRonda[]): Map<number, Patron[]> {
  const mapa = new Map<number, Patron[]>();
  for (const p of PATRONES) {
    const faltan = p.celdas.filter((i) => celdas[i]?.marcada !== true);
    if (faltan.length === 1) {
      const celda = faltan[0]!;
      const lista = mapa.get(celda) ?? [];
      lista.push(p);
      mapa.set(celda, lista);
    }
  }
  return mapa;
}

/** Fichas y multiplicador de un tipo de patrón según su nivel de mejora. */
export function valorPatron(tipo: TipoPatron, nivel: number): ValorPatron {
  const base = BALANCE.patrones[tipo];
  return {
    fichas: base.fichas + nivel * BALANCE.mejoraPorNivel.fichas,
    mult: base.mult + nivel * BALANCE.mejoraPorNivel.mult,
  };
}
