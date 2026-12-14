import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/data/balance.ts';
import { celdasDe, celdasQueCompletan, patronesCompletos, valorPatron } from '../src/engine/patrones.ts';
import type { CeldaRonda } from '../src/engine/tipos.ts';

function celdas(marcadas: number[]): CeldaRonda[] {
  return Array.from({ length: 16 }, (_, i) => ({ carta: i + 1, marcada: marcadas.includes(i) }));
}

const ids = (marcadas: number[]) => patronesCompletos(celdas(marcadas)).map((p) => p.id);

describe('detección de patrones', () => {
  it('sin marcas no hay patrones', () => {
    expect(ids([])).toEqual([]);
  });

  it('detecta cada fila y cada columna como línea', () => {
    expect(ids([0, 1, 2, 3])).toEqual(['fila-1']);
    expect(ids([12, 13, 14, 15])).toEqual(['fila-4']);
    expect(ids([1, 5, 9, 13])).toEqual(['columna-2']);
    expect(ids([3, 7, 11, 15])).toEqual(['columna-4']);
  });

  it('detecta las dos diagonales', () => {
    expect(ids([0, 5, 10, 15])).toEqual(['diagonal-1']);
    expect(ids([3, 6, 9, 12])).toEqual(['diagonal-2']);
  });

  it('detecta las cuatro esquinas', () => {
    expect(ids([0, 3, 12, 15])).toEqual(['esquinas']);
  });

  it('detecta cualquier cuadrito de 2×2', () => {
    expect(ids([0, 1, 4, 5])).toEqual(['cuadrito-1']);
    expect(ids([10, 11, 14, 15])).toEqual(['cuadrito-9']);
  });

  it('el centro también cuenta como cuadrito', () => {
    expect(ids([5, 6, 9, 10]).sort()).toEqual(['centro', 'cuadrito-5']);
  });

  it('tres celdas de una línea no bastan', () => {
    expect(ids([0, 1, 2])).toEqual([]);
  });

  it('la llena incluye todos los patrones', () => {
    const todas = Array.from({ length: 16 }, (_, i) => i);
    const lista = ids(todas);
    expect(lista).toContain('llena');
    expect(lista).toHaveLength(22);
  });

  it('detecta varios patrones a la vez', () => {
    // Fila 1 + columna 1, con la esquina en común.
    expect(ids([0, 1, 2, 3, 4, 8, 12]).sort()).toEqual(['columna-1', 'fila-1']);
  });
});

describe('celdas de los patrones', () => {
  it('cuenta una vez la celda compartida', () => {
    const ps = patronesCompletos(celdas([0, 1, 2, 3, 4, 8, 12]));
    expect(celdasDe(ps)).toEqual([0, 1, 2, 3, 4, 8, 12]);
  });

  it('dice qué celda completa cada patrón', () => {
    const mapa = celdasQueCompletan(celdas([0, 1, 2, 5, 10, 15]));
    expect(mapa.get(3)?.map((p) => p.id)).toEqual(['fila-1']);
    expect(mapa.get(4)?.map((p) => p.id)).toEqual(['cuadrito-1']);
    expect(mapa.has(7)).toBe(false);
  });
});

describe('valor de un patrón', () => {
  it('nivel 0 es el valor base y cada nivel suma lo de balance', () => {
    const base = BALANCE.patrones.linea;
    expect(valorPatron('linea', 0)).toEqual(base);
    expect(valorPatron('linea', 2)).toEqual({
      fichas: base.fichas + 2 * BALANCE.mejoraPorNivel.fichas,
      mult: base.mult + 2 * BALANCE.mejoraPorNivel.mult,
    });
  });
});
