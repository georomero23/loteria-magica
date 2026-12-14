// Guarda la partida en curso en localStorage: la semilla, las acciones y el estado.

import type { Accion, Estado } from '../engine/index.ts';

const CLAVE = 'loteria-magica:partida';

export interface Guardado {
  version: 1;
  semilla: number;
  acciones: Accion[];
  estado: Estado;
}

export function cargar(): Guardado | null {
  try {
    const texto = localStorage.getItem(CLAVE);
    if (!texto) return null;
    const g = JSON.parse(texto) as Guardado;
    if (g?.version !== 1 || g.estado?.version !== 1) return null;
    return g;
  } catch {
    return null;
  }
}

export function guardar(g: Guardado): void {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(g));
  } catch {
    // Sin espacio o sin permiso: la partida sigue en memoria.
  }
}

export function borrar(): void {
  try {
    localStorage.removeItem(CLAVE);
  } catch {
    // Nada que borrar.
  }
}

/** Semilla nueva para una partida. La interfaz sí puede usar el azar del navegador. */
export function semillaNueva(): number {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0]!;
}
