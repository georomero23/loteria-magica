// Todos los números ajustables del juego. El simulador (npm run sim) mide su efecto.
// Los números que fijan las reglas v0 de CLAUDE.md cambian sólo con el OK del dueño del proyecto.

import type { TipoPatron } from './patrones.ts';

export interface ValorPatron {
  fichas: number;
  mult: number;
}

export const BALANCE = {
  // Reglas v0
  rondas: 8,
  gritosPorRonda: 24,
  cantosPorRonda: 3,
  cambiosPorRonda: 2,
  frijolesPorRonda: 1,
  pesosPorGritoSobrante: 1,
  interesCadaPesos: 5,
  interesTope: 5,
  poderesEnTienda: 3,
  maxPoderes: 5,

  // Meta de puntos de cada ronda (índice 0 = ronda 1)
  metas: [60, 140, 270, 480, 820, 1400, 2300, 3700] as readonly number[],

  // Economía
  pesosIniciales: 4,
  pesosBase: 4,
  resurtirPrecioBase: 2,
  resurtirIncremento: 1,
  ventaFraccion: 0.5,

  // Patrones: valor base y lo que suma cada nivel de mejora
  patrones: {
    linea: { fichas: 20, mult: 2 },
    diagonal: { fichas: 30, mult: 2 },
    esquinas: { fichas: 40, mult: 3 },
    cuadrito: { fichas: 15, mult: 2 },
    centro: { fichas: 25, mult: 2 },
    llena: { fichas: 300, mult: 10 },
  } as Record<TipoPatron, ValorPatron>,
  mejoraPorNivel: { fichas: 10, mult: 1 } as ValorPatron,
  precioMejora: 4,

  // Servicios de tabla
  precioCambioPermanente: 4,
  opcionesCambioPermanente: 3,
  precioPulir: 3,
  pulirValor: 3,

  // Cartas de poder: precio y efecto
  poderes: {
    valiente: { precio: 6, multPorPersonaje: 2 },
    sirena: { precio: 6 },
    sol: { precio: 5, fichasPorCielo: 15 },
    gallo: { precio: 4 },
    estrella: { precio: 3, porMultLlena: 2 },
    diablito: { precio: 7, porMult: 3, cantosMenos: 1 },
    cotorro: { precio: 5, gritosExtra: 3 },
    rana: { precio: 4, pesosPorAnimal: 1 },
    maceta: { precio: 6, multInicial: 1, multPorRonda: 1 },
    chalupa: { precio: 3, resurtidosGratis: 1 },
  },
};

export type Balance = typeof BALANCE;
