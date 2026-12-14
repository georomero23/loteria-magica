// Raíz de la interfaz: lleva la partida, la guarda después de cada acción y elige la pantalla.

import { useEffect, useRef, useState } from 'preact/hooks';
import { aplicar, nuevaPartida, type Accion, type DesgloseCanto } from '../engine/index.ts';
import { Desglose } from './Desglose.tsx';
import { borrar, cargar, guardar, semillaNueva, type Guardado } from './guardado.ts';
import { Cobro, Fin, Inicio } from './Pantallas.tsx';
import { Ronda } from './Ronda.tsx';
import { Tienda } from './Tienda.tsx';

function mensajeDeError(err: unknown): string {
  const texto = err instanceof Error ? err.message : 'No se pudo hacer esa jugada.';
  return texto.endsWith('.') ? texto : `${texto}.`;
}

export function App() {
  const [partida, setPartida] = useState<Guardado | null>(() => cargar());
  const [enInicio, setEnInicio] = useState(true);
  const [desglose, setDesglose] = useState<DesgloseCanto | null>(null);
  const [verCobro, setVerCobro] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const actual = useRef(partida);
  actual.current = partida;

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 3500);
    return () => clearTimeout(t);
  }, [aviso]);

  function despachar(accion: Accion) {
    const g = actual.current;
    if (!g) return;
    try {
      const estado = aplicar(g.estado, accion);
      const nueva: Guardado = { ...g, acciones: [...g.acciones, accion], estado };
      actual.current = nueva;
      setPartida(nueva);
      guardar(nueva);
      for (const ev of estado.eventos) {
        if (ev.tipo === 'canto') setDesglose(ev.desglose);
        if (ev.tipo === 'rondaGanada') setVerCobro(true);
      }
    } catch (err) {
      setAviso(mensajeDeError(err));
    }
  }

  function nueva() {
    const semilla = semillaNueva();
    const g: Guardado = { version: 1, semilla, acciones: [], estado: nuevaPartida(semilla) };
    borrar();
    guardar(g);
    setPartida(g);
    setDesglose(null);
    setVerCobro(false);
    setEnInicio(false);
  }

  const e = partida?.estado ?? null;
  let pantalla;
  if (!e || enInicio) {
    pantalla = <Inicio guardada={e} onNueva={nueva} onContinuar={() => setEnInicio(false)} />;
  } else if (desglose) {
    pantalla = (
      <>
        <Ronda estado={e} despachar={despachar} onMenu={() => setEnInicio(true)} onAviso={setAviso} />
        <Desglose desglose={desglose} puntosRonda={e.ronda.puntos} meta={e.ronda.meta} onCerrar={() => setDesglose(null)} />
      </>
    );
  } else if (e.fase === 'ronda') {
    pantalla = <Ronda estado={e} despachar={despachar} onMenu={() => setEnInicio(true)} onAviso={setAviso} />;
  } else if (e.fase === 'tienda') {
    pantalla = (
      <>
        <Tienda estado={e} despachar={despachar} />
        {verCobro && e.cobro && <Cobro estado={e} onSeguir={() => setVerCobro(false)} />}
      </>
    );
  } else {
    pantalla = <Fin estado={e} onNueva={nueva} />;
  }

  return (
    <>
      {pantalla}
      {aviso && (
        <div class="aviso" role="status" onClick={() => setAviso(null)}>
          {aviso}
        </div>
      )}
    </>
  );
}
