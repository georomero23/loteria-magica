// Estrategias del simulador. Cada una decide una acción a la vez a partir del estado.

import { BALANCE } from '../src/data/balance.ts';
import { carta, type Etiqueta } from '../src/data/cartas.ts';
import { celdasQueCompletan } from '../src/engine/patrones.ts';
import { calcularCanto } from '../src/engine/puntuacion.ts';
import type { Accion, Estado } from '../src/engine/tipos.ts';

export interface Estrategia {
  nombre: string;
  ronda(e: Estado): Accion;
  tienda(e: Estado): Accion;
}

/** Puntos del canto si se marcara esa celda. No deja cambios en el estado. */
function puntosConCelda(e: Estado, celda: number): number {
  const c = e.ronda.celdas[celda]!;
  c.marcada = true;
  const d = calcularCanto(e);
  c.marcada = false;
  return d?.puntos ?? 0;
}

function mejorCeldaParaFrijol(e: Estado): { celda: number; puntos: number } | null {
  let mejor: { celda: number; puntos: number } | null = null;
  for (const celda of celdasQueCompletan(e.ronda.celdas).keys()) {
    const puntos = puntosConCelda(e, celda);
    if (!mejor || puntos > mejor.puntos) mejor = { celda, puntos };
  }
  return mejor;
}

/** Juego de ronda: canta al llegar a la meta, usa el frijol y los cambios al final y reparte los cantos. */
export function jugarRonda(e: Estado): Accion {
  const r = e.ronda;
  const falta = r.meta - r.puntos;
  const canto = calcularCanto(e);

  if (canto && canto.puntos >= falta) return { tipo: 'cantar' };

  const frijol = r.frijolesRestantes > 0 ? mejorCeldaParaFrijol(e) : null;
  if (frijol && frijol.puntos >= falta) return { tipo: 'frijol', celda: frijol.celda };

  // Cambios al final del barajeo, cuando la carta nueva tiene más probabilidad de haber salido.
  if (r.cambiosRestantes > 0 && r.gritosRestantes <= 6 && r.salidas.length >= 12) {
    const candidatas = [...celdasQueCompletan(r.celdas).keys()].filter((c) => c !== frijol?.celda);
    if (candidatas.length > 0) return { tipo: 'cambiar', celda: candidatas[0]! };
  }

  if (frijol && r.gritosRestantes <= 4) return { tipo: 'frijol', celda: frijol.celda };

  if (canto && r.cantosRestantes >= 2 && (r.gritosRestantes <= 4 || canto.puntos >= falta / r.cantosRestantes)) {
    return { tipo: 'cantar' };
  }

  if (r.gritosRestantes > 0) return { tipo: 'gritar' };
  if (frijol) return { tipo: 'frijol', celda: frijol.celda };
  if (canto) return { tipo: 'cantar' };
  if (r.cambiosRestantes > 0) {
    const libre = r.celdas.findIndex((c) => !c.marcada);
    if (libre >= 0) return { tipo: 'cambiar', celda: libre };
  }
  return { tipo: 'rendirse' };
}

/** Prioridad de compra de cada carta de poder para la estrategia simple. */
export const PRIORIDAD: Record<string, number> = {
  diablito: 10,
  valiente: 8,
  maceta: 8,
  sol: 7,
  sirena: 6,
  cotorro: 6,
  gallo: 5,
  rana: 4,
  chalupa: 3,
  estrella: 1,
};

const MULTIPLICATIVOS = new Set(['diablito', 'estrella']);

const SINERGIA: Record<string, Etiqueta> = { valiente: 'personaje', sol: 'cielo', sirena: 'agua', rana: 'animal' };

function puntajeCarta(e: Estado, id: number): number {
  const c = carta(id);
  let s = c.valor;
  for (const p of e.poderes) {
    const etiqueta = SINERGIA[p.id];
    if (etiqueta && c.etiquetas.includes(etiqueta)) s += 6;
  }
  return s;
}

// Celdas del centro: cada una forma parte de más patrones.
const CENTRO = [5, 6, 9, 10];

/** Tienda: compra cartas de poder por prioridad, la mejora, el servicio y ordena los multiplicadores al final. */
export function jugarTienda(e: Estado): Accion {
  const t = e.tienda!;

  if (e.poderes.length < BALANCE.maxPoderes) {
    const compras = t.poderes
      .map((o, i) => ({ o, i }))
      .filter((x) => x.o && x.o.precio <= e.pesos)
      .sort((a, b) => (PRIORIDAD[b.o!.id] ?? 0) - (PRIORIDAD[a.o!.id] ?? 0));
    const mejor = compras[0];
    if (mejor && (PRIORIDAD[mejor.o!.id] ?? 0) >= 3) return { tipo: 'comprarPoder', indice: mejor.i };
  }

  if (t.mejora && t.mejora.precio <= e.pesos && (t.mejora.id !== 'orillas' || e.pesos >= t.mejora.precio + 6)) {
    return { tipo: 'comprarMejora' };
  }

  const s = t.servicio;
  if (s && s.precio <= e.pesos) {
    if (s.tipo === 'pulir') {
      const celda = [...CENTRO].sort((a, b) => (e.bonos[a] ?? 0) - (e.bonos[b] ?? 0))[0]!;
      return { tipo: 'comprarServicio', celda };
    }
    const opciones = s.opciones.map((id, i) => ({ i, p: puntajeCarta(e, id) })).sort((a, b) => b.p - a.p);
    const peor = e.tabla.map((id, celda) => ({ celda, p: puntajeCarta(e, id) })).sort((a, b) => a.p - b.p)[0]!;
    if (opciones[0] && opciones[0].p >= peor.p + 2) {
      return { tipo: 'comprarServicio', celda: peor.celda, opcion: opciones[0].i };
    }
  }

  if (e.poderes.length < BALANCE.maxPoderes && t.precioResurtir === BALANCE.resurtirPrecioBase && e.pesos >= t.precioResurtir + 4) {
    return { tipo: 'resurtir' };
  }

  // Multiplicadores (×) al final, para que multipliquen lo que suman las demás.
  const ultimoSumador = e.poderes.findLastIndex((p) => !MULTIPLICATIVOS.has(p.id));
  const primerMultiplicador = e.poderes.findIndex((p) => MULTIPLICATIVOS.has(p.id));
  if (primerMultiplicador >= 0 && primerMultiplicador < ultimoSumador) {
    return { tipo: 'moverPoder', desde: primerMultiplicador, hacia: e.poderes.length - 1 };
  }

  return { tipo: 'siguienteRonda' };
}

/** Igual que jugarRonda, pero canta en cuanto hay un patrón completo. */
export function jugarRondaPronto(e: Estado): Accion {
  if (calcularCanto(e)) return { tipo: 'cantar' };
  return jugarRonda(e);
}

export const ESTRATEGIAS: Record<string, Estrategia> = {
  'sin tienda': { nombre: 'sin tienda', ronda: jugarRonda, tienda: () => ({ tipo: 'siguienteRonda' }) },
  simple: { nombre: 'simple', ronda: jugarRonda, tienda: jugarTienda },
  'canta pronto': { nombre: 'canta pronto', ronda: jugarRondaPronto, tienda: jugarTienda },
};
