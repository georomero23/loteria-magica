// Tienda entre rondas: cartas de poder, mejora de patrón, servicio de tabla y resurtido.

import { BALANCE } from '../data/balance.ts';
import { IDS_CARTAS } from '../data/cartas.ts';
import { mejora, MEJORAS } from '../data/patrones.ts';
import { poder, PODERES } from '../data/poderes.ts';
import { barajar, elegir, entero } from './rng.ts';
import type { Estado, EstadoTienda, OfertaMejora, OfertaPoder, OfertaServicio } from './tipos.ts';
import { exigir } from './validar.ts';

function ofertasDePoderes(e: Estado): OfertaPoder[] {
  const equipados = new Set(e.poderes.map((p) => p.id));
  const disponibles = PODERES.filter((p) => !equipados.has(p.id)).map((p) => p.id);
  return barajar(e.rng, 'tienda', disponibles)
    .slice(0, BALANCE.poderesEnTienda)
    .map((id) => ({ id, precio: poder(id).precio }));
}

function ofertaDeMejora(e: Estado): OfertaMejora {
  return { id: elegir(e.rng, 'tienda', MEJORAS).id, precio: BALANCE.precioMejora };
}

function ofertaDeServicio(e: Estado): OfertaServicio {
  if (entero(e.rng, 'tienda', 2) === 0) {
    return { tipo: 'pulir', precio: BALANCE.precioPulir, valor: BALANCE.pulirValor };
  }
  const enTabla = new Set(e.tabla);
  const opciones = barajar(e.rng, 'tienda', IDS_CARTAS.filter((id) => !enTabla.has(id))).slice(0, BALANCE.opcionesCambioPermanente);
  return { tipo: 'cambio', precio: BALANCE.precioCambioPermanente, opciones };
}

export function generarTienda(e: Estado): EstadoTienda {
  return {
    poderes: ofertasDePoderes(e),
    mejora: ofertaDeMejora(e),
    servicio: ofertaDeServicio(e),
    precioResurtir: BALANCE.resurtirPrecioBase,
    resurtidosGratis: 0,
  };
}

/** Pesos que recibes al vender una carta de poder. */
export function precioVenta(id: string): number {
  return Math.max(1, Math.floor(poder(id).precio * BALANCE.ventaFraccion));
}

function exigirTienda(e: Estado): EstadoTienda {
  exigir(e.fase === 'tienda' && e.tienda !== null, 'La tienda está cerrada');
  return e.tienda;
}

function pagar(e: Estado, precio: number): void {
  exigir(e.pesos >= precio, 'No te alcanzan los pesos');
  e.pesos -= precio;
}

export function comprarPoder(e: Estado, indice: number): void {
  const t = exigirTienda(e);
  const oferta = t.poderes[indice];
  exigir(oferta, 'Esa carta de poder no está a la venta');
  exigir(e.poderes.length < BALANCE.maxPoderes, `Ya tienes ${BALANCE.maxPoderes} cartas de poder`);
  exigir(!e.poderes.some((p) => p.id === oferta.id), 'Ya tienes esa carta de poder');
  pagar(e, oferta.precio);
  const def = poder(oferta.id);
  e.poderes.push({ id: def.id, datos: def.datosIniciales?.() ?? {} });
  t.poderes[indice] = null;
}

export function comprarMejora(e: Estado): void {
  const t = exigirTienda(e);
  exigir(t.mejora, 'No hay mejora a la venta');
  pagar(e, t.mejora.precio);
  for (const tipo of mejora(t.mejora.id).tipos) e.niveles[tipo]++;
  t.mejora = null;
}

export function comprarServicio(e: Estado, celda: number, opcion?: number): void {
  const t = exigirTienda(e);
  const s = t.servicio;
  exigir(s, 'No hay servicio a la venta');
  exigir(Number.isInteger(celda) && celda >= 0 && celda < e.tabla.length, `La celda ${celda} no existe`);
  if (s.tipo === 'cambio') {
    exigir(opcion !== undefined, 'Elige la carta nueva');
    const nueva = s.opciones[opcion];
    exigir(nueva !== undefined, 'Esa opción no existe');
    exigir(!e.tabla.includes(nueva), 'Esa carta ya está en tu tabla');
    pagar(e, s.precio);
    e.tabla[celda] = nueva;
  } else {
    pagar(e, s.precio);
    e.bonos[celda] = (e.bonos[celda] ?? 0) + s.valor;
  }
  t.servicio = null;
}

export function venderPoder(e: Estado, indice: number): void {
  exigirTienda(e);
  const equipado = e.poderes[indice];
  exigir(equipado, 'No tienes esa carta de poder');
  e.pesos += precioVenta(equipado.id);
  e.poderes.splice(indice, 1);
}

export function moverPoder(e: Estado, desde: number, hacia: number): void {
  exigirTienda(e);
  exigir(desde >= 0 && desde < e.poderes.length && hacia >= 0 && hacia < e.poderes.length, 'Posición inválida');
  const [p] = e.poderes.splice(desde, 1);
  e.poderes.splice(hacia, 0, p!);
}

export function resurtir(e: Estado): void {
  const t = exigirTienda(e);
  if (t.resurtidosGratis > 0) {
    t.resurtidosGratis--;
  } else {
    pagar(e, t.precioResurtir);
    t.precioResurtir += BALANCE.resurtirIncremento;
  }
  t.poderes = ofertasDePoderes(e);
}
