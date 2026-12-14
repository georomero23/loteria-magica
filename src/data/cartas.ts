// Las 54 cartas. Los nombres tradicionales son provisionales (CLAUDE.md, sección 4).
// Reemplazos originales: 25 El Dormilón, 26 El Bailarín, 38 El Astrónomo.

export type Etiqueta = 'personaje' | 'animal' | 'naturaleza' | 'agua' | 'cielo' | 'objeto';

export const ETIQUETAS: readonly Etiqueta[] = ['personaje', 'animal', 'naturaleza', 'agua', 'cielo', 'objeto'];

export const NOMBRE_ETIQUETA: Record<Etiqueta, string> = {
  personaje: 'Personaje',
  animal: 'Animal',
  naturaleza: 'Naturaleza',
  agua: 'Agua',
  cielo: 'Cielo',
  objeto: 'Objeto',
};

export interface Carta {
  readonly id: number;
  readonly nombre: string;
  readonly emoji: string;
  readonly valor: number;
  readonly etiquetas: readonly Etiqueta[];
}

export const CARTAS: readonly Carta[] = [
  { id: 1, nombre: 'El Gallo', emoji: '🐓', valor: 4, etiquetas: ['animal'] },
  { id: 2, nombre: 'El Diablito', emoji: '😈', valor: 9, etiquetas: ['personaje'] },
  { id: 3, nombre: 'La Dama', emoji: '💃', valor: 6, etiquetas: ['personaje'] },
  { id: 4, nombre: 'El Catrín', emoji: '🎩', valor: 7, etiquetas: ['personaje'] },
  { id: 5, nombre: 'El Paraguas', emoji: '☂️', valor: 3, etiquetas: ['objeto', 'agua'] },
  { id: 6, nombre: 'La Sirena', emoji: '🧜', valor: 8, etiquetas: ['personaje', 'agua'] },
  { id: 7, nombre: 'La Escalera', emoji: '🪜', valor: 2, etiquetas: ['objeto'] },
  { id: 8, nombre: 'La Botella', emoji: '🍾', valor: 3, etiquetas: ['objeto'] },
  { id: 9, nombre: 'El Barril', emoji: '🛢️', valor: 4, etiquetas: ['objeto'] },
  { id: 10, nombre: 'El Árbol', emoji: '🌳', valor: 5, etiquetas: ['naturaleza'] },
  { id: 11, nombre: 'El Melón', emoji: '🍈', valor: 3, etiquetas: ['naturaleza'] },
  { id: 12, nombre: 'El Valiente', emoji: '🗡️', valor: 8, etiquetas: ['personaje'] },
  { id: 13, nombre: 'El Gorrito', emoji: '🧢', valor: 2, etiquetas: ['objeto'] },
  { id: 14, nombre: 'La Muerte', emoji: '💀', valor: 10, etiquetas: ['personaje'] },
  { id: 15, nombre: 'La Pera', emoji: '🍐', valor: 2, etiquetas: ['naturaleza'] },
  { id: 16, nombre: 'La Bandera', emoji: '🚩', valor: 6, etiquetas: ['objeto'] },
  { id: 17, nombre: 'El Bandolón', emoji: '🪕', valor: 5, etiquetas: ['objeto'] },
  { id: 18, nombre: 'El Violoncello', emoji: '🎻', valor: 6, etiquetas: ['objeto'] },
  { id: 19, nombre: 'La Garza', emoji: '🦩', valor: 5, etiquetas: ['animal', 'agua'] },
  { id: 20, nombre: 'El Pájaro', emoji: '🐦', valor: 4, etiquetas: ['animal', 'cielo'] },
  { id: 21, nombre: 'La Mano', emoji: '✋', valor: 1, etiquetas: ['objeto'] },
  { id: 22, nombre: 'La Bota', emoji: '👢', valor: 2, etiquetas: ['objeto'] },
  { id: 23, nombre: 'La Luna', emoji: '🌙', valor: 7, etiquetas: ['cielo'] },
  { id: 24, nombre: 'El Cotorro', emoji: '🦜', valor: 5, etiquetas: ['animal'] },
  { id: 25, nombre: 'El Dormilón', emoji: '😴', valor: 3, etiquetas: ['personaje'] },
  { id: 26, nombre: 'El Bailarín', emoji: '🕺', valor: 5, etiquetas: ['personaje'] },
  { id: 27, nombre: 'El Corazón', emoji: '❤️', valor: 7, etiquetas: ['objeto'] },
  { id: 28, nombre: 'La Sandía', emoji: '🍉', valor: 4, etiquetas: ['naturaleza'] },
  { id: 29, nombre: 'El Tambor', emoji: '🥁', valor: 3, etiquetas: ['objeto'] },
  { id: 30, nombre: 'El Camarón', emoji: '🦐', valor: 6, etiquetas: ['animal', 'agua'] },
  { id: 31, nombre: 'Las Jaras', emoji: '🏹', valor: 4, etiquetas: ['objeto'] },
  { id: 32, nombre: 'El Músico', emoji: '🎺', valor: 6, etiquetas: ['personaje'] },
  { id: 33, nombre: 'La Araña', emoji: '🕷️', valor: 3, etiquetas: ['animal'] },
  { id: 34, nombre: 'El Soldado', emoji: '🪖', valor: 7, etiquetas: ['personaje'] },
  { id: 35, nombre: 'La Estrella', emoji: '⭐', valor: 8, etiquetas: ['cielo'] },
  { id: 36, nombre: 'El Cazo', emoji: '🥘', valor: 2, etiquetas: ['objeto'] },
  { id: 37, nombre: 'El Mundo', emoji: '🌎', valor: 9, etiquetas: ['cielo'] },
  { id: 38, nombre: 'El Astrónomo', emoji: '🔭', valor: 6, etiquetas: ['personaje', 'cielo'] },
  { id: 39, nombre: 'El Nopal', emoji: '🌵', valor: 3, etiquetas: ['naturaleza'] },
  { id: 40, nombre: 'El Alacrán', emoji: '🦂', valor: 6, etiquetas: ['animal'] },
  { id: 41, nombre: 'La Rosa', emoji: '🌹', valor: 5, etiquetas: ['naturaleza'] },
  { id: 42, nombre: 'La Calavera', emoji: '☠️', valor: 4, etiquetas: ['objeto'] },
  { id: 43, nombre: 'La Campana', emoji: '🔔', valor: 5, etiquetas: ['objeto'] },
  { id: 44, nombre: 'El Cantarito', emoji: '🏺', valor: 4, etiquetas: ['objeto', 'agua'] },
  { id: 45, nombre: 'El Venado', emoji: '🦌', valor: 7, etiquetas: ['animal', 'naturaleza'] },
  { id: 46, nombre: 'El Sol', emoji: '☀️', valor: 10, etiquetas: ['cielo'] },
  { id: 47, nombre: 'La Corona', emoji: '👑', valor: 9, etiquetas: ['objeto'] },
  { id: 48, nombre: 'La Chalupa', emoji: '🛶', valor: 5, etiquetas: ['personaje', 'agua'] },
  { id: 49, nombre: 'El Pino', emoji: '🌲', valor: 4, etiquetas: ['naturaleza'] },
  { id: 50, nombre: 'El Pescado', emoji: '🐟', valor: 3, etiquetas: ['animal', 'agua'] },
  { id: 51, nombre: 'La Palma', emoji: '🌴', valor: 6, etiquetas: ['naturaleza'] },
  { id: 52, nombre: 'La Maceta', emoji: '🪴', valor: 2, etiquetas: ['naturaleza', 'objeto'] },
  { id: 53, nombre: 'El Arpa', emoji: '🎵', valor: 7, etiquetas: ['objeto'] },
  { id: 54, nombre: 'La Rana', emoji: '🐸', valor: 1, etiquetas: ['animal', 'agua'] },
];

const POR_ID = new Map<number, Carta>(CARTAS.map((c) => [c.id, c]));

/** Devuelve la carta con ese id. Lanza un error si no existe. */
export function carta(id: number): Carta {
  const c = POR_ID.get(id);
  if (!c) throw new Error(`No existe la carta ${id}`);
  return c;
}

export function tieneEtiqueta(id: number, etiqueta: Etiqueta): boolean {
  return carta(id).etiquetas.includes(etiqueta);
}

export const IDS_CARTAS: readonly number[] = CARTAS.map((c) => c.id);
