// Generador de números aleatorios con semilla (mulberry32).
// El estado de cada flujo es un entero de 32 bits sin signo y vive dentro del estado del juego.
// Math.random está prohibido en src/engine (CLAUDE.md, sección 3.3).

/** Flujos independientes: el Gritón, la tienda y el resto del juego. */
export type FlujoRng = 'griton' | 'tienda' | 'juego';

export type EstadoRng = Record<FlujoRng, number>;

/** Avanza mulberry32 un paso. Devuelve [número en [0, 1), nuevo estado]. */
export function mulberry32(estado: number): [number, number] {
  const a = (estado + 0x6d2b79f5) >>> 0;
  let t = Math.imul(a ^ (a >>> 15), a | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, a];
}

/** Deriva una semilla nueva de una semilla base y un número (finalizador de murmur3). */
export function derivar(semilla: number, n: number): number {
  let h = (semilla ^ Math.imul(n + 1, 0x9e3779b9)) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

/** Convierte un texto (por ejemplo, una fecha) en semilla con FNV-1a. */
export function semillaDeTexto(texto: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export function crearRng(semilla: number): EstadoRng {
  return { griton: derivar(semilla, 0), tienda: derivar(semilla, 1), juego: derivar(semilla, 2) };
}

/** Número en [0, 1). Avanza el flujo. */
export function azar(rng: EstadoRng, flujo: FlujoRng): number {
  const [x, siguiente] = mulberry32(rng[flujo]);
  rng[flujo] = siguiente;
  return x;
}

/** Entero en [0, max). */
export function entero(rng: EstadoRng, flujo: FlujoRng, max: number): number {
  return Math.floor(azar(rng, flujo) * max);
}

/** Devuelve una copia barajada (Fisher-Yates). */
export function barajar<T>(rng: EstadoRng, flujo: FlujoRng, lista: readonly T[]): T[] {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) {
    const j = entero(rng, flujo, i + 1);
    const tmp = a[i]!;
    a[i] = a[j]!;
    a[j] = tmp;
  }
  return a;
}

export function elegir<T>(rng: EstadoRng, flujo: FlujoRng, lista: readonly T[]): T {
  if (lista.length === 0) throw new Error('No se puede elegir de una lista vacía');
  return lista[entero(rng, flujo, lista.length)]!;
}
