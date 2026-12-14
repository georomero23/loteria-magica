// Punto de entrada del motor: nuevaPartida, aplicar y reproducir.
// aplicar(estado, accion) devuelve un estado nuevo y deja intacto el de entrada.

import { BALANCE } from '../data/balance.ts';
import { IDS_CARTAS } from '../data/cartas.ts';
import { TIPOS_PATRON, type TipoPatron } from '../data/patrones.ts';
import { cambiar, cantar, gritar, iniciarRonda, rendirse, usarFrijol } from './ronda.ts';
import { barajar, crearRng } from './rng.ts';
import { comprarMejora, comprarPoder, comprarServicio, moverPoder, resurtir, venderPoder } from './tienda.ts';
import type { Accion, Estado } from './tipos.ts';
import { exigir } from './validar.ts';

function porTipo(valor: number): Record<TipoPatron, number> {
  return Object.fromEntries(TIPOS_PATRON.map((t) => [t, valor])) as Record<TipoPatron, number>;
}

export function nuevaPartida(semilla: number): Estado {
  const s = semilla >>> 0;
  const rng = crearRng(s);
  const tabla = barajar(rng, 'juego', IDS_CARTAS).slice(0, 16);
  const e: Estado = {
    version: 1,
    semilla: s,
    rng,
    fase: 'ronda',
    pesos: BALANCE.pesosIniciales,
    tabla,
    bonos: tabla.map(() => 0),
    niveles: porTipo(0),
    poderes: [],
    ronda: undefined as never,
    tienda: null,
    cobro: null,
    motivoDerrota: null,
    estadisticas: { cantos: 0, mejorCanto: 0, puntosTotales: 0, patrones: porTipo(0) },
    eventos: [],
  };
  iniciarRonda(e, 1);
  return e;
}

function siguienteRonda(e: Estado): void {
  exigir(e.fase === 'tienda', 'La tienda está cerrada');
  e.tienda = null;
  e.cobro = null;
  iniciarRonda(e, e.ronda.numero + 1);
}

/** Aplica la acción sobre el estado recibido, modificándolo. Lanza AccionInvalida si no procede. */
export function aplicarEnSitio(e: Estado, accion: Accion): void {
  e.eventos = [];
  switch (accion.tipo) {
    case 'gritar':
      return gritar(e);
    case 'cantar':
      return cantar(e);
    case 'cambiar':
      return cambiar(e, accion.celda);
    case 'frijol':
      return usarFrijol(e, accion.celda);
    case 'rendirse':
      return rendirse(e);
    case 'comprarPoder':
      return comprarPoder(e, accion.indice);
    case 'comprarMejora':
      return comprarMejora(e);
    case 'comprarServicio':
      return comprarServicio(e, accion.celda, accion.opcion);
    case 'venderPoder':
      return venderPoder(e, accion.indice);
    case 'moverPoder':
      return moverPoder(e, accion.desde, accion.hacia);
    case 'resurtir':
      return resurtir(e);
    case 'siguienteRonda':
      return siguienteRonda(e);
  }
}

export function clonar(e: Estado): Estado {
  return structuredClone(e);
}

/** (estado, acción) → nuevo estado. El estado de entrada no cambia. */
export function aplicar(estado: Estado, accion: Accion): Estado {
  const e = clonar(estado);
  aplicarEnSitio(e, accion);
  return e;
}

/** true si la acción procede en este estado. */
export function esValida(estado: Estado, accion: Accion): boolean {
  try {
    aplicar(estado, accion);
    return true;
  } catch {
    return false;
  }
}

/** Reconstruye una partida desde su semilla y su lista de acciones. */
export function reproducir(semilla: number, acciones: readonly Accion[]): Estado {
  const e = nuevaPartida(semilla);
  for (const a of acciones) aplicarEnSitio(e, a);
  return e;
}
