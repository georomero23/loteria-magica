import { describe, expect, it } from 'vitest';
import { CARTAS, ETIQUETAS } from '../src/data/cartas.ts';
import { MEJORAS, PATRONES, TIPOS_PATRON } from '../src/data/patrones.ts';
import { BALANCE } from '../src/data/balance.ts';

describe('cartas', () => {
  it('son 54, con ids del 1 al 54 y nombres únicos', () => {
    expect(CARTAS).toHaveLength(54);
    expect(CARTAS.map((c) => c.id)).toEqual(Array.from({ length: 54 }, (_, i) => i + 1));
    expect(new Set(CARTAS.map((c) => c.nombre)).size).toBe(54);
  });

  it('cada carta vale de 1 a 10 y tiene al menos una etiqueta válida', () => {
    for (const c of CARTAS) {
      expect(c.valor).toBeGreaterThanOrEqual(1);
      expect(c.valor).toBeLessThanOrEqual(10);
      expect(Number.isInteger(c.valor)).toBe(true);
      expect(c.etiquetas.length).toBeGreaterThan(0);
      for (const e of c.etiquetas) expect(ETIQUETAS).toContain(e);
    }
  });

  it('cada etiqueta aparece en al menos 6 cartas', () => {
    for (const e of ETIQUETAS) {
      expect(CARTAS.filter((c) => c.etiquetas.includes(e)).length).toBeGreaterThanOrEqual(6);
    }
  });
});

describe('patrones', () => {
  it('hay 8 líneas, 2 diagonales, 1 de esquinas, 9 cuadritos, 1 centro y 1 llena', () => {
    const cuenta = (t: string) => PATRONES.filter((p) => p.tipo === t).length;
    expect(cuenta('linea')).toBe(8);
    expect(cuenta('diagonal')).toBe(2);
    expect(cuenta('esquinas')).toBe(1);
    expect(cuenta('cuadrito')).toBe(9);
    expect(cuenta('centro')).toBe(1);
    expect(cuenta('llena')).toBe(1);
  });

  it('cada patrón usa celdas válidas y sin repetir', () => {
    for (const p of PATRONES) {
      expect(new Set(p.celdas).size).toBe(p.celdas.length);
      for (const c of p.celdas) expect(c >= 0 && c < 16).toBe(true);
    }
  });

  it('las mejoras cubren los 6 tipos de patrón, cada uno una vez', () => {
    const tipos = MEJORAS.flatMap((m) => m.tipos).sort();
    expect(tipos).toEqual([...TIPOS_PATRON].sort());
  });
});

describe('balance', () => {
  it('tiene una meta creciente por ronda', () => {
    expect(BALANCE.metas).toHaveLength(BALANCE.rondas);
    for (let i = 1; i < BALANCE.metas.length; i++) {
      expect(BALANCE.metas[i]!).toBeGreaterThan(BALANCE.metas[i - 1]!);
    }
  });
});
