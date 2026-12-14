// Cartas de poder. Agregar una carta es agregar un objeto a PODERES; el motor no cambia.
// Los números de cada carta viven en BALANCE.poderes.

import type { DefPoder } from '../engine/tipos.ts';
import { BALANCE } from './balance.ts';
import { tieneEtiqueta } from './cartas.ts';

const P = BALANCE.poderes;

const plural = (n: number, una: string, varias: string) => (n === 1 ? una : varias);

export const PODERES: readonly DefPoder[] = [
  {
    id: 'valiente',
    nombre: 'El Valiente',
    emoji: '🗡️',
    precio: P.valiente.precio,
    descripcion: () => `+${P.valiente.multPorPersonaje} de multiplicador por cada personaje en los patrones que cantas.`,
    modificarPuntos(calc, ctx) {
      const n = ctx.contar('personaje');
      if (n > 0) calc.sumarMult(n * P.valiente.multPorPersonaje, `El Valiente (${n} ${plural(n, 'personaje', 'personajes')})`);
    },
  },
  {
    id: 'sirena',
    nombre: 'La Sirena',
    emoji: '🧜',
    precio: P.sirena.precio,
    descripcion: () => 'Cuando el Gritón canta una carta de agua, se marcan todas tus cartas de agua.',
    alGritar(ctx, carta) {
      if (!carta.etiquetas.includes('agua')) return;
      ctx.estado.ronda.celdas.forEach((c, i) => {
        if (!c.marcada && tieneEtiqueta(c.carta, 'agua')) ctx.marcar(i);
      });
    },
  },
  {
    id: 'sol',
    nombre: 'El Sol',
    emoji: '☀️',
    precio: P.sol.precio,
    descripcion: () => `+${P.sol.fichasPorCielo} fichas por cada carta de cielo en los patrones que cantas.`,
    modificarPuntos(calc, ctx) {
      const n = ctx.contar('cielo');
      if (n > 0) calc.sumarFichas(n * P.sol.fichasPorCielo, `El Sol (${n} ${plural(n, 'carta', 'cartas')} de cielo)`);
    },
  },
  {
    id: 'gallo',
    nombre: 'El Gallo',
    emoji: '🐓',
    precio: P.gallo.precio,
    descripcion: () => 'El primer grito de cada ronda siempre es una carta de tu tabla.',
    alIniciarRonda(ctx) {
      const r = ctx.estado.ronda;
      const elegida = r.celdas[Math.floor(ctx.azar() * r.celdas.length)]!.carta;
      r.mazo = [elegida, ...r.mazo.filter((id) => id !== elegida)];
      ctx.avisar('El primer grito es una carta de tu tabla.');
    },
  },
  {
    id: 'estrella',
    nombre: 'La Estrella',
    emoji: '⭐',
    precio: P.estrella.precio,
    descripcion: () => `La llena puntúa ×${P.estrella.porMultLlena}.`,
    modificarPuntos(calc, ctx) {
      if (ctx.patrones.some((p) => p.tipo === 'llena')) calc.multiplicarMult(P.estrella.porMultLlena, 'La Estrella (llena)');
    },
  },
  {
    id: 'diablito',
    nombre: 'El Diablito',
    emoji: '😈',
    precio: P.diablito.precio,
    descripcion: () => `×${P.diablito.porMult} al multiplicador, pero tienes ${P.diablito.cantosMenos} ${plural(P.diablito.cantosMenos, 'canto', 'cantos')} menos por ronda.`,
    alIniciarRonda(ctx) {
      const r = ctx.estado.ronda;
      r.cantosRestantes = Math.max(1, r.cantosRestantes - P.diablito.cantosMenos);
    },
    modificarPuntos(calc) {
      calc.multiplicarMult(P.diablito.porMult, 'El Diablito');
    },
  },
  {
    id: 'cotorro',
    nombre: 'El Cotorro',
    emoji: '🦜',
    precio: P.cotorro.precio,
    descripcion: () => `Cada vez que cantas, recuperas ${P.cotorro.gritosExtra} gritos.`,
    alCantar(ctx) {
      ctx.estado.ronda.gritosRestantes += P.cotorro.gritosExtra;
      ctx.avisar(`+${P.cotorro.gritosExtra} gritos`);
    },
  },
  {
    id: 'rana',
    nombre: 'La Rana',
    emoji: '🐸',
    precio: P.rana.precio,
    descripcion: () => `Ganas $${P.rana.pesosPorAnimal} cada vez que se marca una carta de animal.`,
    alMarcar(ctx, _celda, carta) {
      if (carta.etiquetas.includes('animal')) ctx.sumarPesos(P.rana.pesosPorAnimal);
    },
  },
  {
    id: 'maceta',
    nombre: 'La Maceta',
    emoji: '🪴',
    precio: P.maceta.precio,
    descripcion: (datos) => `+${datos.mult ?? P.maceta.multInicial} de multiplicador. Crece +${P.maceta.multPorRonda} cada ronda que pasas.`,
    datosIniciales: () => ({ mult: P.maceta.multInicial }),
    modificarPuntos(calc, ctx) {
      const m = ctx.poder.datos.mult ?? 0;
      if (m > 0) calc.sumarMult(m, 'La Maceta');
    },
    alTerminarRonda(ctx, gano) {
      if (!gano) return;
      ctx.poder.datos.mult = (ctx.poder.datos.mult ?? 0) + P.maceta.multPorRonda;
      ctx.avisar(`La Maceta creció a +${ctx.poder.datos.mult}`);
    },
  },
  {
    id: 'chalupa',
    nombre: 'La Chalupa',
    emoji: '🛶',
    precio: P.chalupa.precio,
    descripcion: () => 'El primer resurtido de cada tienda es gratis.',
    enTienda(_ctx, tienda) {
      tienda.resurtidosGratis += P.chalupa.resurtidosGratis;
    },
  },
];

const POR_ID = new Map<string, DefPoder>(PODERES.map((p) => [p.id, p]));

/** Devuelve la carta de poder con ese id. Lanza un error si no existe. */
export function poder(id: string): DefPoder {
  const p = POR_ID.get(id);
  if (!p) throw new Error(`No existe la carta de poder ${id}`);
  return p;
}
