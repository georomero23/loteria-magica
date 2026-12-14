// Cálculo de un canto: (fichas de patrones + valor de cartas) × suma de multiplicadores,
// con los modificadores de las cartas de poder en orden de izquierda a derecha.

import { carta, type Etiqueta } from '../data/cartas.ts';
import { poder } from '../data/poderes.ts';
import { celdasDe, patronesCompletos, valorPatron } from './patrones.ts';
import type { Calculo, ContextoPuntos, DesgloseCanto, Estado, PasoCalculo } from './tipos.ts';

interface Acumulador {
  fichas: number;
  mult: number;
  pasos: PasoCalculo[];
}

function paso(acc: Acumulador, texto: string, emoji: string, cambio: { fichas?: number; mult?: number; porMult?: number }): void {
  if (cambio.fichas !== undefined) acc.fichas += cambio.fichas;
  if (cambio.mult !== undefined) acc.mult += cambio.mult;
  if (cambio.porMult !== undefined) acc.mult *= cambio.porMult;
  acc.pasos.push({ texto, emoji, ...cambio, totalFichas: acc.fichas, totalMult: acc.mult });
}

function calculoPara(acc: Acumulador, emoji: string): Calculo {
  return {
    get fichas() {
      return acc.fichas;
    },
    get mult() {
      return acc.mult;
    },
    sumarFichas: (cantidad, texto) => paso(acc, texto, emoji, { fichas: cantidad }),
    sumarMult: (cantidad, texto) => paso(acc, texto, emoji, { mult: cantidad }),
    multiplicarMult: (factor, texto) => paso(acc, texto, emoji, { porMult: factor }),
  };
}

/** Desglose de lo que daría cantar ahora. null si no hay patrones completos. No modifica el estado. */
export function calcularCanto(e: Estado): DesgloseCanto | null {
  const r = e.ronda;
  const patrones = patronesCompletos(r.celdas);
  if (patrones.length === 0) return null;
  const celdas = celdasDe(patrones);
  const acc: Acumulador = { fichas: 0, mult: 0, pasos: [] };

  for (const p of patrones) {
    const v = valorPatron(p.tipo, e.niveles[p.tipo]);
    const nivel = e.niveles[p.tipo] > 0 ? ` nv. ${e.niveles[p.tipo] + 1}` : '';
    paso(acc, `${p.nombre}${nivel}`, '🫘', { fichas: v.fichas, mult: v.mult });
  }

  const cartas = celdas.map((i) => carta(r.celdas[i]!.carta));
  const valorCartas = celdas.reduce((s, i) => s + carta(r.celdas[i]!.carta).valor + (e.bonos[i] ?? 0), 0);
  paso(acc, `Cartas (${celdas.length})`, '🃏', { fichas: valorCartas });

  for (const equipado of e.poderes) {
    const def = poder(equipado.id);
    if (!def.modificarPuntos) continue;
    const ctx: ContextoPuntos = {
      estado: e,
      poder: equipado,
      patrones,
      cartas,
      contar: (etiqueta: Etiqueta) => cartas.filter((c) => c.etiquetas.includes(etiqueta)).length,
    };
    def.modificarPuntos(calculoPara(acc, def.emoji), ctx);
  }

  return {
    patrones: patrones.map((p) => ({ id: p.id, nombre: p.nombre, tipo: p.tipo })),
    celdas,
    pasos: acc.pasos,
    fichas: acc.fichas,
    mult: acc.mult,
    puntos: Math.floor(acc.fichas * acc.mult),
  };
}
