import { describe, expect, it } from 'vitest';
import { aplicar, esValida, nuevaPartida, reproducir } from '../src/engine/partida.ts';
import { calcularCanto } from '../src/engine/puntuacion.ts';
import type { Accion, Estado } from '../src/engine/tipos.ts';
import { congelar, jugadorAlAzar } from './ayuda.ts';

/** Juega una partida completa con decisiones al azar (generador propio) y devuelve las acciones. */
function jugar(semilla: number, semillaJugador: number): { final: Estado; acciones: Accion[]; estados: Estado[] } {
  const r = jugadorAlAzar(semillaJugador);
  let e = nuevaPartida(semilla);
  const acciones: Accion[] = [];
  const estados: Estado[] = [e];
  for (let paso = 0; paso < 5_000 && (e.fase === 'ronda' || e.fase === 'tienda'); paso++) {
    let accion: Accion;
    if (e.fase === 'ronda') {
      const libre = e.ronda.celdas.findIndex((c) => !c.marcada);
      const x = r();
      if (calcularCanto(e) && (x < 0.4 || e.ronda.gritosRestantes === 0)) accion = { tipo: 'cantar' };
      else if (x < 0.45 && libre >= 0 && e.ronda.frijolesRestantes > 0) accion = { tipo: 'frijol', celda: libre };
      else if (x < 0.5 && libre >= 0 && e.ronda.cambiosRestantes > 0) accion = { tipo: 'cambiar', celda: libre };
      else if (e.ronda.gritosRestantes > 0) accion = { tipo: 'gritar' };
      else accion = { tipo: 'rendirse' };
    } else {
      const opciones: Accion[] = [
        { tipo: 'comprarPoder', indice: Math.floor(r() * 3) },
        { tipo: 'comprarMejora' },
        { tipo: 'comprarServicio', celda: Math.floor(r() * 16), opcion: 0 },
        { tipo: 'resurtir' },
        { tipo: 'venderPoder', indice: 0 },
      ];
      const intento = opciones[Math.floor(r() * opciones.length)]!;
      accion = r() < 0.5 && esValida(e, intento) ? intento : { tipo: 'siguienteRonda' };
    }
    e = aplicar(e, accion);
    acciones.push(accion);
    estados.push(e);
  }
  return { final: e, acciones, estados };
}

describe('determinismo por semilla', () => {
  it('misma semilla y mismas acciones dan la misma partida', () => {
    for (const semilla of [1, 2, 99, 2026]) {
      const a = jugar(semilla, 7);
      const b = reproducir(semilla, a.acciones);
      expect(b).toEqual(a.final);
    }
  });

  it('las partidas terminan en victoria o derrota', () => {
    for (let s = 1; s <= 20; s++) {
      expect(['victoria', 'derrota']).toContain(jugar(s, s).final.fase);
    }
  });

  it('semillas distintas dan tablas y mazos distintos', () => {
    const a = nuevaPartida(1);
    const b = nuevaPartida(2);
    expect(a.tabla).not.toEqual(b.tabla);
    expect(a.ronda.mazo).not.toEqual(b.ronda.mazo);
  });

  it('el primer barajeo de cada ronda depende sólo de la semilla y del número de ronda', () => {
    const a = nuevaPartida(5);
    const b = nuevaPartida(5);
    // Gastar el flujo de juego en una partida no cambia el mazo del Gritón.
    const a2 = aplicar(a, { tipo: 'cambiar', celda: 0 });
    expect(a2.ronda.mazo).toEqual(b.ronda.mazo);
  });
});

describe('estado puro y serializable', () => {
  it('aplicar no modifica el estado de entrada', () => {
    const { estados, acciones } = jugar(3, 3);
    for (let i = 0; i < acciones.length; i += 7) {
      const antes = congelar(structuredClone(estados[i]!));
      const json = JSON.stringify(antes);
      expect(() => aplicar(antes, acciones[i]!)).not.toThrow();
      expect(JSON.stringify(antes)).toBe(json);
    }
  });

  it('el estado sobrevive ida y vuelta a JSON y la partida sigue igual', () => {
    const { estados, acciones } = jugar(11, 4);
    const corte = Math.floor(acciones.length / 2);
    let original = estados[corte]!;
    let copia = JSON.parse(JSON.stringify(original)) as Estado;
    expect(copia).toEqual(original);
    for (const a of acciones.slice(corte)) {
      original = aplicar(original, a);
      copia = aplicar(copia, a);
    }
    expect(copia).toEqual(original);
  });

  it('una acción inválida lanza un error y no cambia nada', () => {
    const e = nuevaPartida(8);
    const json = JSON.stringify(e);
    expect(() => aplicar(e, { tipo: 'comprarMejora' })).toThrow('La tienda está cerrada');
    expect(JSON.stringify(e)).toBe(json);
  });
});
