import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/data/balance.ts';
import { aplicar, nuevaPartida } from '../src/engine/partida.ts';
import { calcularCanto } from '../src/engine/puntuacion.ts';
import { estadoCon, forzarMazo } from './ayuda.ts';

describe('inicio de partida', () => {
  it('arranca en la ronda 1 con los números de balance', () => {
    const e = nuevaPartida(123);
    expect(e.fase).toBe('ronda');
    expect(e.pesos).toBe(BALANCE.pesosIniciales);
    expect(e.tabla).toHaveLength(16);
    expect(new Set(e.tabla).size).toBe(16);
    const r = e.ronda;
    expect(r.numero).toBe(1);
    expect(r.meta).toBe(BALANCE.metas[0]);
    expect(r.mazo).toHaveLength(54);
    expect(r.gritosRestantes).toBe(BALANCE.gritosPorRonda);
    expect(r.cantosRestantes).toBe(BALANCE.cantosPorRonda);
    expect(r.cambiosRestantes).toBe(BALANCE.cambiosPorRonda);
    expect(r.frijolesRestantes).toBe(BALANCE.frijolesPorRonda);
  });
});

describe('gritar', () => {
  it('revela la carta de arriba del mazo y gasta un grito', () => {
    const e = estadoCon();
    forzarMazo(e, [40]);
    const d = aplicar(e, { tipo: 'gritar' });
    expect(d.ronda.ultimaCarta).toBe(40);
    expect(d.ronda.salidas).toEqual([40]);
    expect(d.ronda.mazo).toHaveLength(53);
    expect(d.ronda.gritosRestantes).toBe(BALANCE.gritosPorRonda - 1);
    expect(d.ronda.celdas.some((c) => c.marcada)).toBe(false);
  });

  it('marca sola la celda si la carta está en la tabla', () => {
    const e = estadoCon();
    forzarMazo(e, [7]);
    const d = aplicar(e, { tipo: 'gritar' });
    expect(d.ronda.celdas[6]!.marcada).toBe(true);
    expect(d.eventos).toContainEqual({ tipo: 'marca', celda: 6, carta: 7, origen: 'grito' });
  });
});

describe('cantar', () => {
  it('suma los puntos, limpia sólo las celdas usadas y rebaraja las 54 cartas', () => {
    const e = estadoCon({ marcadas: [0, 1, 2, 3, 9] });
    e.ronda.meta = 100_000;
    e.ronda.salidas = [1, 2, 3, 4, 10, 30];
    e.ronda.mazo = e.ronda.mazo.filter((id) => !e.ronda.salidas.includes(id));
    const esperado = calcularCanto(e)!.puntos;
    const d = aplicar(e, { tipo: 'cantar' });
    expect(d.ronda.puntos).toBe(esperado);
    expect(d.ronda.cantosRestantes).toBe(BALANCE.cantosPorRonda - 1);
    expect([0, 1, 2, 3].map((i) => d.ronda.celdas[i]!.marcada)).toEqual([false, false, false, false]);
    expect(d.ronda.celdas[9]!.marcada).toBe(true);
    expect(d.ronda.mazo).toHaveLength(54);
    expect(d.ronda.salidas).toEqual([]);
    expect(d.eventos[0]).toMatchObject({ tipo: 'canto' });
  });

  it('no se puede cantar sin patrones completos', () => {
    const e = estadoCon({ marcadas: [0, 1, 2] });
    expect(() => aplicar(e, { tipo: 'cantar' })).toThrow('No hay patrones completos');
  });

  it('al llegar a la meta se gana la ronda y se cobran base, gritos e interés', () => {
    const e = estadoCon({ marcadas: [0, 1, 2, 3] });
    e.ronda.meta = 1;
    e.ronda.gritosRestantes = 7;
    e.pesos = 13;
    const d = aplicar(e, { tipo: 'cantar' });
    expect(d.fase).toBe('tienda');
    const interes = Math.min(Math.floor(13 / BALANCE.interesCadaPesos), BALANCE.interesTope);
    expect(d.cobro).toEqual({
      base: BALANCE.pesosBase,
      gritos: 7 * BALANCE.pesosPorGritoSobrante,
      interes,
      total: BALANCE.pesosBase + 7 * BALANCE.pesosPorGritoSobrante + interes,
    });
    expect(d.pesos).toBe(13 + d.cobro!.total);
    expect(d.tienda).not.toBeNull();
  });

  it('el interés tiene tope', () => {
    const e = estadoCon({ marcadas: [0, 1, 2, 3] });
    e.ronda.meta = 1;
    e.pesos = 500;
    const d = aplicar(e, { tipo: 'cantar' });
    expect(d.cobro!.interes).toBe(BALANCE.interesTope);
  });

  it('si se acaban los cantos sin llegar a la meta, se pierde', () => {
    const e = estadoCon({ marcadas: [0, 1, 2, 3] });
    e.ronda.meta = 100_000;
    e.ronda.cantosRestantes = 1;
    const d = aplicar(e, { tipo: 'cantar' });
    expect(d.fase).toBe('derrota');
  });

  it('ganar la ronda 8 gana la partida', () => {
    const e = estadoCon({ marcadas: [0, 1, 2, 3] });
    e.ronda.numero = BALANCE.rondas;
    e.ronda.meta = 1;
    const d = aplicar(e, { tipo: 'cantar' });
    expect(d.fase).toBe('victoria');
  });
});

describe('herramientas', () => {
  it('el frijol de la suerte marca la celda elegida una sola vez por ronda', () => {
    const e = estadoCon();
    const d = aplicar(e, { tipo: 'frijol', celda: 5 });
    expect(d.ronda.celdas[5]!.marcada).toBe(true);
    expect(d.ronda.frijolesRestantes).toBe(BALANCE.frijolesPorRonda - 1);
    expect(() => aplicar(d, { tipo: 'frijol', celda: 6 })).toThrow();
  });

  it('el frijol no se usa en una celda marcada', () => {
    const e = estadoCon({ marcadas: [5] });
    expect(() => aplicar(e, { tipo: 'frijol', celda: 5 })).toThrow('ya está marcada');
  });

  it('un cambio pone una carta que no está en la tabla, sólo durante la ronda', () => {
    const e = estadoCon();
    const d = aplicar(e, { tipo: 'cambiar', celda: 0 });
    const nueva = d.ronda.celdas[0]!.carta;
    expect(nueva).not.toBe(1);
    expect(e.tabla).not.toContain(nueva);
    expect(d.tabla[0]).toBe(1);
    expect(d.ronda.cambiosRestantes).toBe(BALANCE.cambiosPorRonda - 1);
  });

  it('si la carta nueva ya salió en este barajeo, la celda se marca sola', () => {
    const e = estadoCon();
    // Todas las cartas fuera de la tabla ya salieron: la nueva siempre está en salidas.
    e.ronda.salidas = Array.from({ length: 38 }, (_, i) => i + 17);
    const d = aplicar(e, { tipo: 'cambiar', celda: 0 });
    expect(d.ronda.celdas[0]!.marcada).toBe(true);
  });

  it('si la carta nueva no ha salido, la celda queda sin marcar', () => {
    const e = estadoCon();
    e.ronda.salidas = [];
    const d = aplicar(e, { tipo: 'cambiar', celda: 0 });
    expect(d.ronda.celdas[0]!.marcada).toBe(false);
  });

  it('los cambios se acaban', () => {
    let e = estadoCon();
    for (let i = 0; i < BALANCE.cambiosPorRonda; i++) e = aplicar(e, { tipo: 'cambiar', celda: i });
    expect(() => aplicar(e, { tipo: 'cambiar', celda: 10 })).toThrow('Ya no quedan cambios');
  });
});

describe('fin de ronda', () => {
  it('se pierde cuando se acaban los gritos y no queda jugada', () => {
    const e = estadoCon();
    e.ronda.gritosRestantes = 1;
    e.ronda.cambiosRestantes = 0;
    e.ronda.frijolesRestantes = 0;
    forzarMazo(e, [50]);
    const d = aplicar(e, { tipo: 'gritar' });
    expect(d.fase).toBe('derrota');
  });

  it('con 0 gritos todavía se puede cantar', () => {
    const e = estadoCon({ marcadas: [0, 1, 2, 3] });
    e.ronda.gritosRestantes = 1;
    forzarMazo(e, [50]);
    const d = aplicar(e, { tipo: 'gritar' });
    expect(d.fase).toBe('ronda');
    expect(d.ronda.gritosRestantes).toBe(0);
    expect(aplicar(d, { tipo: 'cantar' }).ronda.cantosRestantes).toBe(BALANCE.cantosPorRonda - 1);
  });

  it('rendirse termina la partida', () => {
    expect(aplicar(estadoCon(), { tipo: 'rendirse' }).fase).toBe('derrota');
  });

  it('después de la tienda la siguiente ronda arranca con la tabla permanente', () => {
    const e = estadoCon({ marcadas: [0, 1, 2, 3] });
    e.ronda.meta = 1;
    let d = aplicar(e, { tipo: 'cambiar', celda: 10 });
    d = aplicar(d, { tipo: 'cantar' });
    expect(d.fase).toBe('tienda');
    d = aplicar(d, { tipo: 'siguienteRonda' });
    expect(d.fase).toBe('ronda');
    expect(d.ronda.numero).toBe(2);
    expect(d.ronda.meta).toBe(BALANCE.metas[1]);
    expect(d.ronda.celdas.map((c) => c.carta)).toEqual(d.tabla);
    expect(d.ronda.celdas.every((c) => !c.marcada)).toBe(true);
  });

  it('las acciones de ronda no proceden en la tienda', () => {
    const e = estadoCon({ marcadas: [0, 1, 2, 3] });
    e.ronda.meta = 1;
    const d = aplicar(e, { tipo: 'cantar' });
    expect(() => aplicar(d, { tipo: 'gritar' })).toThrow('No hay una ronda en juego');
  });
});
