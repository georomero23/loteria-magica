// Patrones de la tabla de 4×4. Las celdas van de 0 a 15, por filas:
//  0  1  2  3
//  4  5  6  7
//  8  9 10 11
// 12 13 14 15

export type TipoPatron = 'linea' | 'diagonal' | 'esquinas' | 'cuadrito' | 'centro' | 'llena';

export const TIPOS_PATRON: readonly TipoPatron[] = ['linea', 'diagonal', 'esquinas', 'cuadrito', 'centro', 'llena'];

export const NOMBRE_TIPO: Record<TipoPatron, string> = {
  linea: 'Línea',
  diagonal: 'Diagonal',
  esquinas: 'Cuatro esquinas',
  cuadrito: 'Cuadrito',
  centro: 'Centro',
  llena: 'Llena',
};

export interface Patron {
  readonly id: string;
  readonly tipo: TipoPatron;
  readonly nombre: string;
  readonly celdas: readonly number[];
}

function crearPatrones(): Patron[] {
  const lista: Patron[] = [];
  for (let f = 0; f < 4; f++) {
    lista.push({ id: `fila-${f + 1}`, tipo: 'linea', nombre: `Línea (fila ${f + 1})`, celdas: [0, 1, 2, 3].map((c) => f * 4 + c) });
  }
  for (let c = 0; c < 4; c++) {
    lista.push({ id: `columna-${c + 1}`, tipo: 'linea', nombre: `Línea (columna ${c + 1})`, celdas: [0, 1, 2, 3].map((f) => f * 4 + c) });
  }
  lista.push({ id: 'diagonal-1', tipo: 'diagonal', nombre: 'Diagonal ↘', celdas: [0, 5, 10, 15] });
  lista.push({ id: 'diagonal-2', tipo: 'diagonal', nombre: 'Diagonal ↙', celdas: [3, 6, 9, 12] });
  lista.push({ id: 'esquinas', tipo: 'esquinas', nombre: 'Cuatro esquinas', celdas: [0, 3, 12, 15] });
  let n = 1;
  for (let f = 0; f < 3; f++) {
    for (let c = 0; c < 3; c++) {
      const a = f * 4 + c;
      lista.push({ id: `cuadrito-${n}`, tipo: 'cuadrito', nombre: `Cuadrito ${n}`, celdas: [a, a + 1, a + 4, a + 5] });
      n++;
    }
  }
  lista.push({ id: 'centro', tipo: 'centro', nombre: 'Centro', celdas: [5, 6, 9, 10] });
  lista.push({ id: 'llena', tipo: 'llena', nombre: 'Llena', celdas: Array.from({ length: 16 }, (_, i) => i) });
  return lista;
}

export const PATRONES: readonly Patron[] = crearPatrones();

export type IdMejora = 'rayas' | 'cuadros' | 'orillas';

export interface Mejora {
  readonly id: IdMejora;
  readonly nombre: string;
  readonly emoji: string;
  readonly tipos: readonly TipoPatron[];
}

export const MEJORAS: readonly Mejora[] = [
  { id: 'rayas', nombre: 'Rayas', emoji: '📏', tipos: ['linea', 'diagonal'] },
  { id: 'cuadros', nombre: 'Cuadros', emoji: '🔲', tipos: ['cuadrito', 'centro'] },
  { id: 'orillas', nombre: 'Orillas', emoji: '🖼️', tipos: ['esquinas', 'llena'] },
];

export function mejora(id: IdMejora): Mejora {
  const m = MEJORAS.find((x) => x.id === id);
  if (!m) throw new Error(`No existe la mejora ${id}`);
  return m;
}
