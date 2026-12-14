// Utilidades para armar estados de prueba.

import { carta } from '../src/data/cartas.ts';
import { poder } from '../src/data/poderes.ts';
import { nuevaPartida } from '../src/engine/partida.ts';
import type { Estado } from '../src/engine/tipos.ts';

export const TABLA_1_16 = Array.from({ length: 16 }, (_, i) => i + 1);

/** Partida con la tabla dada (cartas 1 a 16 si no se indica) y ninguna celda marcada. */
export function estadoCon(opciones: { tabla?: number[]; marcadas?: number[]; poderes?: string[]; semilla?: number } = {}): Estado {
  const e = nuevaPartida(opciones.semilla ?? 1);
  e.tabla = [...(opciones.tabla ?? TABLA_1_16)];
  e.ronda.celdas = e.tabla.map((c) => ({ carta: c, marcada: false }));
  for (const i of opciones.marcadas ?? []) e.ronda.celdas[i]!.marcada = true;
  e.poderes = (opciones.poderes ?? []).map((id) => ({ id, datos: poder(id).datosIniciales?.() ?? {} }));
  return e;
}

/** Suma de los valores de las cartas de esas celdas. */
export function valorCeldas(e: Estado, celdas: number[]): number {
  return celdas.reduce((s, i) => s + carta(e.ronda.celdas[i]!.carta).valor, 0);
}

/** Pone en el tope del mazo las cartas indicadas, en ese orden. */
export function forzarMazo(e: Estado, primeras: number[]): void {
  e.ronda.mazo = [...primeras, ...e.ronda.mazo.filter((id) => !primeras.includes(id))];
}

export function congelar<T>(obj: T): T {
  if (obj && typeof obj === 'object') {
    Object.freeze(obj);
    for (const v of Object.values(obj)) congelar(v);
  }
  return obj;
}

/** Elige acciones con su propio generador para jugar partidas completas en las pruebas. */
export function jugadorAlAzar(semilla: number) {
  let s = semilla >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), s | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
