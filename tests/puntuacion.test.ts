import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/data/balance.ts';
import { calcularCanto } from '../src/engine/puntuacion.ts';
import { estadoCon, valorCeldas } from './ayuda.ts';

const B = BALANCE.patrones;

describe('puntuación de un canto', () => {
  it('sin patrones no hay canto', () => {
    expect(calcularCanto(estadoCon({ marcadas: [0, 1, 2] }))).toBeNull();
  });

  it('una línea: (fichas base + valor de las cartas) × multiplicador', () => {
    const e = estadoCon({ marcadas: [0, 1, 2, 3] });
    const d = calcularCanto(e)!;
    const cartas = valorCeldas(e, [0, 1, 2, 3]);
    expect(d.fichas).toBe(B.linea.fichas + cartas);
    expect(d.mult).toBe(B.linea.mult);
    expect(d.puntos).toBe((B.linea.fichas + cartas) * B.linea.mult);
  });

  it('suma fichas y multiplicadores de todos los patrones y cuenta una vez cada carta', () => {
    const e = estadoCon({ marcadas: [0, 1, 2, 3, 4, 8, 12] });
    const d = calcularCanto(e)!;
    const cartas = valorCeldas(e, [0, 1, 2, 3, 4, 8, 12]);
    expect(d.patrones.map((p) => p.id).sort()).toEqual(['columna-1', 'fila-1']);
    expect(d.celdas).toEqual([0, 1, 2, 3, 4, 8, 12]);
    expect(d.fichas).toBe(2 * B.linea.fichas + cartas);
    expect(d.mult).toBe(2 * B.linea.mult);
    expect(d.puntos).toBe(d.fichas * d.mult);
  });

  it('el centro puntúa como centro y como cuadrito', () => {
    const e = estadoCon({ marcadas: [5, 6, 9, 10] });
    const d = calcularCanto(e)!;
    expect(d.fichas).toBe(B.centro.fichas + B.cuadrito.fichas + valorCeldas(e, [5, 6, 9, 10]));
    expect(d.mult).toBe(B.centro.mult + B.cuadrito.mult);
  });

  it('el bono de una celda se suma al valor de su carta', () => {
    const e = estadoCon({ marcadas: [0, 1, 2, 3] });
    const sinBono = calcularCanto(e)!;
    e.bonos[2] = 3;
    const conBono = calcularCanto(e)!;
    expect(conBono.fichas - sinBono.fichas).toBe(3);
  });

  it('el nivel de mejora sube fichas y multiplicador', () => {
    const e = estadoCon({ marcadas: [0, 1, 2, 3] });
    e.niveles.linea = 1;
    const d = calcularCanto(e)!;
    expect(d.fichas).toBe(B.linea.fichas + BALANCE.mejoraPorNivel.fichas + valorCeldas(e, [0, 1, 2, 3]));
    expect(d.mult).toBe(B.linea.mult + BALANCE.mejoraPorNivel.mult);
  });

  it('el desglose guarda cada paso con sus totales', () => {
    const e = estadoCon({ marcadas: [0, 1, 2, 3] });
    const d = calcularCanto(e)!;
    expect(d.pasos).toHaveLength(2);
    expect(d.pasos[0]).toMatchObject({ texto: 'Línea (fila 1)', fichas: B.linea.fichas, mult: B.linea.mult });
    expect(d.pasos[1]).toMatchObject({ texto: 'Cartas (4)', totalFichas: d.fichas, totalMult: d.mult });
  });

  it('no modifica el estado', () => {
    const e = estadoCon({ marcadas: [0, 1, 2, 3] });
    const antes = JSON.stringify(e);
    calcularCanto(e);
    expect(JSON.stringify(e)).toBe(antes);
  });
});
