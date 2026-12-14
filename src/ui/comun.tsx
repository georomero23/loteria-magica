// Piezas compartidas: celda de la tabla, carta de poder y formato de cifras.

import type { ComponentChildren } from 'preact';
import { carta, type Etiqueta } from '../data/cartas.ts';
import { poder } from '../data/poderes.ts';
import type { PoderEquipado } from '../engine/index.ts';

export const ICONO_ETIQUETA: Record<Etiqueta, string> = {
  personaje: '👤',
  animal: '🐾',
  naturaleza: '🌿',
  agua: '💧',
  cielo: '☁️',
  objeto: '🔧',
};

export const cifra = (n: number) => Math.round(n).toLocaleString('es-MX');

interface CeldaProps {
  idCarta: number;
  bono: number;
  marcada?: boolean;
  lista?: boolean;
  sugerida?: boolean;
  elegible?: boolean;
  elegida?: boolean;
  reciente?: boolean;
  onTocar?: () => void;
}

export function Celda(p: CeldaProps) {
  const c = carta(p.idCarta);
  const clases = ['celda', p.marcada && 'marcada', p.lista && 'lista', p.sugerida && 'sugerida', p.elegible && 'elegible', p.elegida && 'elegida', p.reciente && 'reciente']
    .filter(Boolean)
    .join(' ');
  return (
    <button type="button" class={clases} onClick={p.onTocar} disabled={!p.onTocar} aria-label={`${c.nombre}, valor ${c.valor + p.bono}${p.marcada ? ', marcada' : ''}`}>
      <span class="celda-etiquetas">{c.etiquetas.map((e) => ICONO_ETIQUETA[e]).join('')}</span>
      <span class={p.bono > 0 ? 'celda-valor con-bono' : 'celda-valor'}>{c.valor + p.bono}</span>
      <span class="celda-emoji">{c.emoji}</span>
      <span class="celda-nombre">{c.nombre}</span>
      {p.marcada && <span class="frijol">🫘</span>}
    </button>
  );
}

export function CartaPoder(p: { equipado?: PoderEquipado; id: string; children?: ComponentChildren }) {
  const def = poder(p.id);
  return (
    <div class="carta-poder">
      <div class="carta-poder-cabeza">
        <span class="carta-poder-emoji">{def.emoji}</span>
        <strong>{def.nombre}</strong>
      </div>
      <p>{def.descripcion(p.equipado?.datos ?? def.datosIniciales?.() ?? {})}</p>
      {p.children}
    </div>
  );
}
