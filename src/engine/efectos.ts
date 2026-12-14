// Marcas, pesos y disparo de los hooks de las cartas de poder.

import { carta, type Carta } from '../data/cartas.ts';
import { poder } from '../data/poderes.ts';
import { azar } from './rng.ts';
import type { ContextoPoder, DefPoder, DesgloseCanto, Estado, EstadoTienda, OrigenMarca, PoderEquipado } from './tipos.ts';

/** Marca una celda de la ronda y dispara alMarcar. No hace nada si ya está marcada. */
export function marcarCelda(e: Estado, celda: number, origen: OrigenMarca, idPoder?: string): void {
  const c = e.ronda.celdas[celda];
  if (!c || c.marcada) return;
  c.marcada = true;
  e.eventos.push(idPoder ? { tipo: 'marca', celda, carta: c.carta, origen, poder: idPoder } : { tipo: 'marca', celda, carta: c.carta, origen });
  const cartaMarcada = carta(c.carta);
  disparar(e, (def, ctx) => def.alMarcar?.(ctx, celda, cartaMarcada));
}

export function sumarPesos(e: Estado, cantidad: number, motivo: string): void {
  if (cantidad === 0) return;
  e.pesos += cantidad;
  e.eventos.push({ tipo: 'pesos', cantidad, motivo });
}

export function contextoPoder(e: Estado, equipado: PoderEquipado): ContextoPoder {
  const def = poder(equipado.id);
  return {
    estado: e,
    poder: equipado,
    marcar: (celda) => marcarCelda(e, celda, 'poder', def.id),
    azar: () => azar(e.rng, 'juego'),
    sumarPesos: (cantidad) => sumarPesos(e, cantidad, def.nombre),
    avisar: (texto) => e.eventos.push({ tipo: 'poder', poder: def.id, texto }),
  };
}

/** Llama a la función con cada carta de poder equipada, de izquierda a derecha. */
export function disparar(e: Estado, fn: (def: DefPoder, ctx: ContextoPoder) => void): void {
  // Copia de la lista: un hook no altera el orden de los que siguen.
  for (const equipado of [...e.poderes]) {
    fn(poder(equipado.id), contextoPoder(e, equipado));
  }
}

export const hooks = {
  alIniciarRonda: (e: Estado) => disparar(e, (def, ctx) => def.alIniciarRonda?.(ctx)),
  alGritar: (e: Estado, c: Carta) => disparar(e, (def, ctx) => def.alGritar?.(ctx, c)),
  alCantar: (e: Estado, d: DesgloseCanto) => disparar(e, (def, ctx) => def.alCantar?.(ctx, d)),
  alTerminarRonda: (e: Estado, gano: boolean) => disparar(e, (def, ctx) => def.alTerminarRonda?.(ctx, gano)),
  enTienda: (e: Estado, t: EstadoTienda) => disparar(e, (def, ctx) => def.enTienda?.(ctx, t)),
};
