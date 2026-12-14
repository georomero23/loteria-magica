// Tipos del motor. Todo Estado es serializable a JSON: sólo números, textos, booleanos, arreglos y objetos planos.

import type { Carta, Etiqueta } from '../data/cartas.ts';
import type { IdMejora, Patron, TipoPatron } from '../data/patrones.ts';
import type { EstadoRng } from './rng.ts';

export type Fase = 'ronda' | 'tienda' | 'victoria' | 'derrota';

export interface CeldaRonda {
  carta: number;
  marcada: boolean;
}

export interface EstadoRonda {
  numero: number;
  meta: number;
  puntos: number;
  /** Las 16 celdas de la ronda: la tabla más los cambios de esta ronda. */
  celdas: CeldaRonda[];
  /** Cartas por gritar, en orden. mazo[0] es el siguiente grito. */
  mazo: number[];
  /** Cartas que salieron desde el último barajeo. */
  salidas: number[];
  gritosRestantes: number;
  gritosDados: number;
  cantosRestantes: number;
  cambiosRestantes: number;
  frijolesRestantes: number;
  ultimaCarta: number | null;
}

export interface PasoCalculo {
  texto: string;
  emoji: string;
  fichas?: number;
  mult?: number;
  porMult?: number;
  totalFichas: number;
  totalMult: number;
}

export interface PatronCantado {
  id: string;
  nombre: string;
  tipo: TipoPatron;
}

export interface DesgloseCanto {
  patrones: PatronCantado[];
  /** Celdas que forman los patrones, sin repetir. */
  celdas: number[];
  pasos: PasoCalculo[];
  fichas: number;
  mult: number;
  puntos: number;
}

export interface PoderEquipado {
  id: string;
  datos: Record<string, number>;
}

export interface OfertaPoder {
  id: string;
  precio: number;
}

export interface OfertaMejora {
  id: IdMejora;
  precio: number;
}

export type OfertaServicio =
  | { tipo: 'pulir'; precio: number; valor: number }
  | { tipo: 'cambio'; precio: number; opciones: number[] };

export interface EstadoTienda {
  /** Un lugar por carta de poder; null cuando ya se compró. */
  poderes: (OfertaPoder | null)[];
  mejora: OfertaMejora | null;
  servicio: OfertaServicio | null;
  precioResurtir: number;
  resurtidosGratis: number;
}

export interface Cobro {
  base: number;
  gritos: number;
  interes: number;
  total: number;
}

export interface Estadisticas {
  cantos: number;
  mejorCanto: number;
  puntosTotales: number;
  patrones: Record<TipoPatron, number>;
}

export type OrigenMarca = 'grito' | 'poder' | 'frijol' | 'cambio';

export type Evento =
  | { tipo: 'grito'; carta: number }
  | { tipo: 'marca'; celda: number; carta: number; origen: OrigenMarca; poder?: string }
  | { tipo: 'cambio'; celda: number; antes: number; despues: number }
  | { tipo: 'canto'; desglose: DesgloseCanto }
  | { tipo: 'poder'; poder: string; texto: string }
  | { tipo: 'pesos'; cantidad: number; motivo: string }
  | { tipo: 'rondaGanada'; ronda: number; cobro: Cobro }
  | { tipo: 'derrota'; motivo: string }
  | { tipo: 'victoria' };

export interface Estado {
  version: 1;
  semilla: number;
  rng: EstadoRng;
  fase: Fase;
  pesos: number;
  /** Las 16 cartas de la tabla (la build). Índice = celda. */
  tabla: number[];
  /** Valor extra permanente de cada celda. */
  bonos: number[];
  /** Nivel de mejora de cada tipo de patrón. */
  niveles: Record<TipoPatron, number>;
  poderes: PoderEquipado[];
  ronda: EstadoRonda;
  tienda: EstadoTienda | null;
  /** Pesos que dio la última ronda ganada. */
  cobro: Cobro | null;
  motivoDerrota: string | null;
  estadisticas: Estadisticas;
  /** Lo que pasó en la última acción, para la interfaz. */
  eventos: Evento[];
}

export type Accion =
  | { tipo: 'gritar' }
  | { tipo: 'cantar' }
  | { tipo: 'cambiar'; celda: number }
  | { tipo: 'frijol'; celda: number }
  | { tipo: 'rendirse' }
  | { tipo: 'comprarPoder'; indice: number }
  | { tipo: 'comprarMejora' }
  | { tipo: 'comprarServicio'; celda: number; opcion?: number }
  | { tipo: 'venderPoder'; indice: number }
  | { tipo: 'moverPoder'; desde: number; hacia: number }
  | { tipo: 'resurtir' }
  | { tipo: 'siguienteRonda' };

// ─ Cartas de poder ─

/** Lo que un hook puede leer y hacer. El estado es el borrador de la acción en curso. */
export interface ContextoPoder {
  readonly estado: Estado;
  readonly poder: PoderEquipado;
  /** Marca una celda de la ronda. No hace nada si ya está marcada. */
  marcar(celda: number): void;
  /** Número en [0, 1) del flujo «juego». */
  azar(): number;
  sumarPesos(cantidad: number): void;
  /** Mensaje visible en la interfaz. */
  avisar(texto: string): void;
}

/** Cálculo en curso de un canto. Cada operación queda como paso del desglose. */
export interface Calculo {
  readonly fichas: number;
  readonly mult: number;
  sumarFichas(cantidad: number, texto: string): void;
  sumarMult(cantidad: number, texto: string): void;
  multiplicarMult(factor: number, texto: string): void;
}

export interface ContextoPuntos {
  readonly estado: Estado;
  readonly poder: PoderEquipado;
  /** Patrones que se cantan. */
  readonly patrones: readonly Patron[];
  /** Cartas de las celdas que forman los patrones, sin repetir. */
  readonly cartas: readonly Carta[];
  contar(etiqueta: Etiqueta): number;
}

export interface DefPoder {
  readonly id: string;
  readonly nombre: string;
  readonly emoji: string;
  readonly precio: number;
  descripcion(datos: Record<string, number>): string;
  datosIniciales?(): Record<string, number>;
  alIniciarRonda?(ctx: ContextoPoder): void;
  alGritar?(ctx: ContextoPoder, carta: Carta): void;
  alMarcar?(ctx: ContextoPoder, celda: number, carta: Carta): void;
  alCantar?(ctx: ContextoPoder, canto: DesgloseCanto): void;
  modificarPuntos?(calc: Calculo, ctx: ContextoPuntos): void;
  alTerminarRonda?(ctx: ContextoPoder, gano: boolean): void;
  enTienda?(ctx: ContextoPoder, tienda: EstadoTienda): void;
}
