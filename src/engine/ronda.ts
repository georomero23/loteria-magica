// Flujo de una ronda: gritar, cantar, cambios, frijol de la suerte y fin de ronda.

import { BALANCE } from '../data/balance.ts';
import { carta, IDS_CARTAS } from '../data/cartas.ts';
import { generarTienda } from './tienda.ts';
import { hooks, marcarCelda } from './efectos.ts';
import { celdasQueCompletan, patronesCompletos } from './patrones.ts';
import { calcularCanto } from './puntuacion.ts';
import { barajar, derivar, elegir } from './rng.ts';
import type { Estado, EstadoRonda } from './tipos.ts';
import { exigir } from './validar.ts';

export function crearRonda(e: Estado, numero: number): EstadoRonda {
  // El Gritón arranca cada ronda desde la semilla y el número de ronda.
  e.rng.griton = derivar(e.semilla, 100 + numero);
  return {
    numero,
    meta: BALANCE.metas[numero - 1] ?? BALANCE.metas[BALANCE.metas.length - 1]!,
    puntos: 0,
    celdas: e.tabla.map((c) => ({ carta: c, marcada: false })),
    mazo: barajar(e.rng, 'griton', IDS_CARTAS),
    salidas: [],
    gritosRestantes: BALANCE.gritosPorRonda,
    gritosDados: 0,
    cantosRestantes: BALANCE.cantosPorRonda,
    cambiosRestantes: BALANCE.cambiosPorRonda,
    frijolesRestantes: BALANCE.frijolesPorRonda,
    ultimaCarta: null,
  };
}

export function iniciarRonda(e: Estado, numero: number): void {
  e.ronda = crearRonda(e, numero);
  e.fase = 'ronda';
  hooks.alIniciarRonda(e);
}

function exigirRonda(e: Estado): void {
  exigir(e.fase === 'ronda', 'No hay una ronda en juego');
}

function exigirCeldaLibre(e: Estado, celda: number): void {
  const c = e.ronda.celdas[celda];
  exigir(c !== undefined, `La celda ${celda} no existe`);
  exigir(!c.marcada, 'La celda ya está marcada');
}

export function gritar(e: Estado): void {
  exigirRonda(e);
  const r = e.ronda;
  exigir(r.gritosRestantes > 0, 'Ya no quedan gritos');
  if (r.mazo.length === 0) {
    r.mazo = barajar(e.rng, 'griton', r.salidas);
    r.salidas = [];
  }
  const id = r.mazo.shift()!;
  r.salidas.push(id);
  r.gritosRestantes--;
  r.gritosDados++;
  r.ultimaCarta = id;
  e.eventos.push({ tipo: 'grito', carta: id });
  const celda = r.celdas.findIndex((c) => c.carta === id);
  if (celda >= 0) marcarCelda(e, celda, 'grito');
  hooks.alGritar(e, carta(id));
  revisarRonda(e);
}

export function cantar(e: Estado): void {
  exigirRonda(e);
  const r = e.ronda;
  exigir(r.cantosRestantes > 0, 'Ya no quedan cantos');
  const d = calcularCanto(e);
  exigir(d, 'No hay patrones completos');
  r.puntos += d.puntos;
  r.cantosRestantes--;
  for (const i of d.celdas) r.celdas[i]!.marcada = false;
  // Las cartas que salieron regresan al mazo y el Gritón rebaraja las 54.
  r.mazo = barajar(e.rng, 'griton', IDS_CARTAS);
  r.salidas = [];
  const s = e.estadisticas;
  s.cantos++;
  s.puntosTotales += d.puntos;
  s.mejorCanto = Math.max(s.mejorCanto, d.puntos);
  for (const p of d.patrones) s.patrones[p.tipo]++;
  e.eventos.push({ tipo: 'canto', desglose: d });
  hooks.alCantar(e, d);
  if (r.puntos >= r.meta) ganarRonda(e);
  else revisarRonda(e);
}

export function cambiar(e: Estado, celda: number): void {
  exigirRonda(e);
  const r = e.ronda;
  exigir(r.cambiosRestantes > 0, 'Ya no quedan cambios');
  exigirCeldaLibre(e, celda);
  const enTabla = new Set(r.celdas.map((c) => c.carta));
  const nueva = elegir(e.rng, 'juego', IDS_CARTAS.filter((id) => !enTabla.has(id)));
  const c = r.celdas[celda]!;
  const antes = c.carta;
  c.carta = nueva;
  r.cambiosRestantes--;
  e.eventos.push({ tipo: 'cambio', celda, antes, despues: nueva });
  // Si la carta nueva ya salió en este barajeo, se marca sola.
  if (r.salidas.includes(nueva)) marcarCelda(e, celda, 'cambio');
  revisarRonda(e);
}

export function usarFrijol(e: Estado, celda: number): void {
  exigirRonda(e);
  const r = e.ronda;
  exigir(r.frijolesRestantes > 0, 'Ya no quedan frijoles de la suerte');
  exigirCeldaLibre(e, celda);
  r.frijolesRestantes--;
  marcarCelda(e, celda, 'frijol');
  revisarRonda(e);
}

export function rendirse(e: Estado): void {
  exigirRonda(e);
  perder(e, 'Terminaste la ronda sin llegar a la meta.');
}

/** true si todavía existe una acción que puede sumar puntos en la ronda. */
export function quedaJugada(e: Estado): boolean {
  const r = e.ronda;
  if (r.cantosRestantes <= 0) return false;
  if (r.gritosRestantes > 0) return true;
  if (patronesCompletos(r.celdas).length > 0) return true;
  if (r.frijolesRestantes > 0 && celdasQueCompletan(r.celdas).size > 0) return true;
  if (r.cambiosRestantes > 0) {
    const enTabla = new Set(r.celdas.map((c) => c.carta));
    const hayLibre = r.celdas.some((c) => !c.marcada);
    const puedeMarcar = r.salidas.some((id) => !enTabla.has(id));
    if (hayLibre && puedeMarcar) return true;
  }
  return false;
}

function revisarRonda(e: Estado): void {
  if (e.fase !== 'ronda') return;
  if (e.ronda.cantosRestantes <= 0) perder(e, 'Se acabaron tus cantos sin llegar a la meta.');
  else if (!quedaJugada(e)) perder(e, 'Se acabaron los gritos sin llegar a la meta.');
}

function perder(e: Estado, motivo: string): void {
  e.fase = 'derrota';
  e.motivoDerrota = motivo;
  e.eventos.push({ tipo: 'derrota', motivo });
  hooks.alTerminarRonda(e, false);
}

function ganarRonda(e: Estado): void {
  const r = e.ronda;
  const interes = Math.min(Math.floor(e.pesos / BALANCE.interesCadaPesos), BALANCE.interesTope);
  const gritos = r.gritosRestantes * BALANCE.pesosPorGritoSobrante;
  const cobro = { base: BALANCE.pesosBase, gritos, interes, total: BALANCE.pesosBase + gritos + interes };
  e.pesos += cobro.total;
  e.cobro = cobro;
  e.eventos.push({ tipo: 'rondaGanada', ronda: r.numero, cobro });
  hooks.alTerminarRonda(e, true);
  if (r.numero >= BALANCE.rondas) {
    e.fase = 'victoria';
    e.eventos.push({ tipo: 'victoria' });
    return;
  }
  e.fase = 'tienda';
  const tienda = generarTienda(e);
  e.tienda = tienda;
  hooks.enTienda(e, tienda);
}
