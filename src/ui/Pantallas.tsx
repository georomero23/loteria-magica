// Pantallas sencillas: inicio, cobro de la ronda y fin de partida.

import { BALANCE } from '../data/balance.ts';
import { NOMBRE_TIPO, TIPOS_PATRON } from '../data/patrones.ts';
import type { Estado } from '../engine/index.ts';
import { cifra } from './comun.tsx';

export function Inicio(p: { guardada: Estado | null; onNueva: () => void; onContinuar: () => void }) {
  const enCurso = p.guardada && (p.guardada.fase === 'ronda' || p.guardada.fase === 'tienda');
  return (
    <div class="pantalla inicio">
      <h1>
        <span>🎴</span> Lotería Mágica
      </h1>
      <p class="lema">Completa patrones en tu tabla antes de que el Gritón se quede sin gritos.</p>
      <div class="botones-inicio">
        {enCurso && (
          <button type="button" class="boton principal" onClick={p.onContinuar}>
            Continuar partida · ronda {p.guardada!.ronda.numero}
          </button>
        )}
        <button type="button" class={enCurso ? 'boton' : 'boton principal'} onClick={p.onNueva}>
          Nueva partida
        </button>
      </div>
      <details class="como-jugar">
        <summary>Cómo se juega</summary>
        <ol>
          <li>Toca Gritar: el Gritón saca una carta. Si está en tu tabla, se marca con un frijol.</li>
          <li>Completa patrones: línea, diagonal, cuatro esquinas, cuadrito, centro o llena.</li>
          <li>Toca Cantar para puntuar todos los patrones completos: (fichas + valor de las cartas) × multiplicador.</li>
          <li>Al cantar, las celdas usadas se limpian y el Gritón rebaraja. Puedes cantar hasta 3 veces por ronda.</li>
          <li>Cada ronda tienes 2 cambios y 1 frijol de la suerte. Llega a la meta antes de que se acaben los gritos.</li>
          <li>Con los pesos que ganas, compra cartas de poder y mejoras en la tienda. Son {BALANCE.rondas} rondas.</li>
        </ol>
      </details>
      <p class="pie">Prototipo de la Fase 1. Arte provisional.</p>
    </div>
  );
}

export function Cobro(p: { estado: Estado; onSeguir: () => void }) {
  const c = p.estado.cobro!;
  return (
    <div class="velo" role="dialog" aria-label="Ronda ganada">
      <div class="dialogo">
        <h2>Ronda {p.estado.ronda.numero} ganada</h2>
        <table class="cobro">
          <tbody>
            <tr>
              <td>Base</td>
              <td>${c.base}</td>
            </tr>
            <tr>
              <td>Gritos que sobraron ({p.estado.ronda.gritosRestantes})</td>
              <td>${c.gritos}</td>
            </tr>
            <tr>
              <td>Interés</td>
              <td>${c.interes}</td>
            </tr>
            <tr class="total">
              <td>Total</td>
              <td>${c.total}</td>
            </tr>
          </tbody>
        </table>
        <button type="button" class="boton principal" onClick={p.onSeguir}>
          Ir a la tienda
        </button>
      </div>
    </div>
  );
}

export function Fin(p: { estado: Estado; onNueva: () => void }) {
  const e = p.estado;
  const gano = e.fase === 'victoria';
  const s = e.estadisticas;
  return (
    <div class="pantalla fin">
      <h1>{gano ? 'Ganaste la partida' : `Perdiste en la ronda ${e.ronda.numero}`}</h1>
      {!gano && e.motivoDerrota && <p class="lema">{e.motivoDerrota}</p>}
      <table class="cobro">
        <tbody>
          <tr>
            <td>Rondas ganadas</td>
            <td>
              {gano ? BALANCE.rondas : e.ronda.numero - 1} de {BALANCE.rondas}
            </td>
          </tr>
          <tr>
            <td>Cantos</td>
            <td>{s.cantos}</td>
          </tr>
          <tr>
            <td>Mejor canto</td>
            <td>{cifra(s.mejorCanto)}</td>
          </tr>
          <tr>
            <td>Puntos totales</td>
            <td>{cifra(s.puntosTotales)}</td>
          </tr>
          {TIPOS_PATRON.filter((t) => s.patrones[t] > 0).map((t) => (
            <tr key={t}>
              <td>{NOMBRE_TIPO[t]}</td>
              <td>{s.patrones[t]}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p class="pie">Partida #{e.semilla}</p>
      <button type="button" class="boton principal" onClick={p.onNueva}>
        Nueva partida
      </button>
    </div>
  );
}
