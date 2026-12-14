// Desglose de un canto: cada paso del cálculo y el resultado fichas × multiplicador.

import type { DesgloseCanto } from '../engine/index.ts';
import { cifra } from './comun.tsx';

function cambio(p: DesgloseCanto['pasos'][number]): string {
  const partes: string[] = [];
  if (p.fichas !== undefined) partes.push(`+${cifra(p.fichas)} fichas`);
  if (p.mult !== undefined) partes.push(`+${cifra(p.mult)} mult`);
  if (p.porMult !== undefined) partes.push(`×${p.porMult} mult`);
  return partes.join(' · ');
}

export function Desglose(p: { desglose: DesgloseCanto; puntosRonda: number; meta: number; onCerrar: () => void }) {
  const d = p.desglose;
  return (
    <div class="velo" role="dialog" aria-label="Canto">
      <div class="dialogo desglose">
        <h2>Canto</h2>
        <ol class="pasos">
          {d.pasos.map((paso, i) => (
            <li key={i} style={{ animationDelay: `${i * 220}ms` }}>
              <span class="paso-emoji">{paso.emoji}</span>
              <span class="paso-texto">{paso.texto}</span>
              <span class="paso-cambio">{cambio(paso)}</span>
              <span class="paso-total">
                <span class="fichas">{cifra(paso.totalFichas)}</span> × <span class="mult">{cifra(paso.totalMult)}</span>
              </span>
            </li>
          ))}
        </ol>
        <div class="resultado" style={{ animationDelay: `${d.pasos.length * 220}ms` }}>
          <span class="fichas">{cifra(d.fichas)}</span>
          <span class="por">×</span>
          <span class="mult">{cifra(d.mult)}</span>
          <span class="igual">=</span>
          <strong>{cifra(d.puntos)}</strong>
        </div>
        <p class="avance">
          Ronda: {cifra(p.puntosRonda)} de {cifra(p.meta)} puntos
        </p>
        <button type="button" class="boton principal" onClick={p.onCerrar}>
          Aceptar
        </button>
      </div>
    </div>
  );
}
