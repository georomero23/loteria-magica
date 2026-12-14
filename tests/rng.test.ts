import { describe, expect, it } from 'vitest';
import { azar, barajar, crearRng, derivar, entero, mulberry32, semillaDeTexto } from '../src/engine/rng.ts';

describe('rng', () => {
  it('misma semilla da la misma secuencia', () => {
    const a = crearRng(42);
    const b = crearRng(42);
    const sa = Array.from({ length: 20 }, () => azar(a, 'juego'));
    const sb = Array.from({ length: 20 }, () => azar(b, 'juego'));
    expect(sa).toEqual(sb);
  });

  it('semillas distintas dan secuencias distintas', () => {
    const a = crearRng(1);
    const b = crearRng(2);
    expect(azar(a, 'juego')).not.toBe(azar(b, 'juego'));
  });

  it('los flujos son independientes', () => {
    const a = crearRng(7);
    const b = crearRng(7);
    azar(a, 'tienda');
    azar(a, 'tienda');
    expect(azar(a, 'griton')).toBe(azar(b, 'griton'));
  });

  it('el estado es un entero de 32 bits sin signo y los números están en [0, 1)', () => {
    let s = 123;
    for (let i = 0; i < 10_000; i++) {
      const [x, siguiente] = mulberry32(s);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(1);
      expect(Number.isInteger(siguiente) && siguiente >= 0 && siguiente < 2 ** 32).toBe(true);
      s = siguiente;
    }
  });

  it('entero se reparte de forma pareja', () => {
    const rng = crearRng(99);
    const cuentas = [0, 0, 0, 0];
    for (let i = 0; i < 40_000; i++) cuentas[entero(rng, 'juego', 4)]!++;
    for (const c of cuentas) expect(Math.abs(c - 10_000)).toBeLessThan(500);
  });

  it('barajar devuelve una permutación y no toca la lista original', () => {
    const rng = crearRng(5);
    const lista = Array.from({ length: 54 }, (_, i) => i + 1);
    const copia = [...lista];
    const b = barajar(rng, 'griton', lista);
    expect(lista).toEqual(copia);
    expect([...b].sort((x, y) => x - y)).toEqual(lista);
    expect(b).not.toEqual(lista);
  });

  it('derivar y semillaDeTexto son estables', () => {
    expect(derivar(1, 1)).toBe(derivar(1, 1));
    expect(derivar(1, 1)).not.toBe(derivar(1, 2));
    expect(semillaDeTexto('2026-12-14')).toBe(semillaDeTexto('2026-12-14'));
    expect(semillaDeTexto('2026-12-14')).not.toBe(semillaDeTexto('2026-12-15'));
  });
});
