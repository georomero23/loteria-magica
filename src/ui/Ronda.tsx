// Pantalla de ronda: el Gritón, la tabla, las cartas de poder y los controles.

import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { BALANCE } from '../data/balance.ts';
import { carta } from '../data/cartas.ts';
import { poder } from '../data/poderes.ts';
import { calcularCanto, celdasDe, celdasQueCompletan, patronesCompletos, type Accion, type Estado, type Evento } from '../engine/index.ts';
import { Celda, cifra } from './comun.tsx';

type Modo = 'normal' | 'cambio' | 'frijol';

const plural = (n: number, una: string, varias: string) => `${n} ${n === 1 ? una : varias}`;

function textoEvento(ev: Evento): string | null {
  switch (ev.tipo) {
    case 'marca':
      if (ev.origen === 'poder' && ev.poder) return `${poder(ev.poder).nombre} marcó ${carta(ev.carta).nombre}.`;
      if (ev.origen === 'cambio') return `${carta(ev.carta).nombre} ya había salido y se marcó.`;
      return null;
    case 'cambio':
      return `${carta(ev.antes).nombre} cambió por ${carta(ev.despues).nombre}.`;
    case 'poder':
      return `${poder(ev.poder).emoji} ${ev.texto.endsWith('.') ? ev.texto : `${ev.texto}.`}`;
    case 'pesos':
      return `+$${ev.cantidad} por ${ev.motivo}.`;
    default:
      return null;
  }
}

export function Ronda(p: { estado: Estado; despachar: (a: Accion) => void; onMenu: () => void; onAviso: (t: string) => void }) {
  const { estado: e, despachar } = p;
  const r = e.ronda;
  const [modo, setModo] = useState<Modo>('normal');
  const [seguido, setSeguido] = useState(false);
  const listosAlEmpezar = useRef(0);

  const completos = useMemo(() => patronesCompletos(r.celdas), [r.celdas]);
  const celdasListas = useMemo(() => new Set(celdasDe(completos)), [completos]);
  const casi = useMemo(() => celdasQueCompletan(r.celdas), [r.celdas]);
  const canto = useMemo(() => calcularCanto(e), [e]);
  const recientes = new Set(e.eventos.flatMap((ev) => (ev.tipo === 'marca' ? [ev.celda] : [])));
  const avisos = e.eventos.map(textoEvento).filter((t): t is string => t !== null);

  // Seguido: el Gritón grita solo y se detiene cuando aparece un patrón nuevo.
  useEffect(() => {
    if (!seguido) return;
    if (e.fase !== 'ronda' || r.gritosRestantes <= 0 || completos.length > listosAlEmpezar.current) {
      setSeguido(false);
      return;
    }
    const t = setTimeout(() => despachar({ tipo: 'gritar' }), 650);
    return () => clearTimeout(t);
  }, [seguido, e]);

  useEffect(() => {
    if (modo === 'cambio' && r.cambiosRestantes === 0) setModo('normal');
    if (modo === 'frijol' && r.frijolesRestantes === 0) setModo('normal');
  }, [modo, r.cambiosRestantes, r.frijolesRestantes]);

  function accion(a: Accion) {
    setSeguido(false);
    despachar(a);
  }

  function tocarCelda(i: number) {
    if (modo === 'cambio') accion({ tipo: 'cambiar', celda: i });
    else if (modo === 'frijol') accion({ tipo: 'frijol', celda: i });
    setModo('normal');
  }

  function alternarSeguido() {
    if (seguido) return setSeguido(false);
    listosAlEmpezar.current = completos.length;
    setModo('normal');
    setSeguido(true);
  }

  const ultima = r.ultimaCarta !== null ? carta(r.ultimaCarta) : null;
  const ultimaEnTabla = r.ultimaCarta !== null && r.celdas.some((c) => c.carta === r.ultimaCarta);
  const avance = Math.min(1, r.puntos / r.meta);
  const historial = r.salidas.slice(-7, -1).reverse();
  const eligiendo = modo !== 'normal';

  return (
    <div class="pantalla ronda">
      <header class="barra">
        <button type="button" class="menu" onClick={p.onMenu} aria-label="Menú">
          ☰
        </button>
        <div class="barra-ronda">
          Ronda {r.numero} de {BALANCE.rondas}
        </div>
        <div class="barra-puntos">
          <div class="progreso">
            <div class="progreso-lleno" style={{ width: `${avance * 100}%` }} />
          </div>
          <span>
            {cifra(r.puntos)} / {cifra(r.meta)}
          </span>
        </div>
        <div class="pesos">${e.pesos}</div>
      </header>

      <div class="contadores">
        <span>📣 {plural(r.gritosRestantes, 'grito', 'gritos')}</span>
        <span>🎤 {plural(r.cantosRestantes, 'canto', 'cantos')}</span>
      </div>

      <section class="griton" aria-live="polite">
        {ultima ? (
          <>
            <span class="griton-emoji">{ultima.emoji}</span>
            <div class="griton-texto">
              <strong>{ultima.nombre}</strong>
              <span class={ultimaEnTabla ? 'si' : 'no'}>{ultimaEnTabla ? 'Está en tu tabla.' : 'No está en tu tabla.'}</span>
            </div>
          </>
        ) : (
          <div class="griton-texto">
            <strong>El Gritón está listo.</strong>
            <span>Toca Gritar para sacar la primera carta.</span>
          </div>
        )}
        <div class="historial" aria-label="Cartas anteriores">
          {historial.map((id) => (
            <span key={id} title={carta(id).nombre}>
              {carta(id).emoji}
            </span>
          ))}
        </div>
      </section>

      {eligiendo ? (
        <p class="instruccion">
          {modo === 'cambio' ? 'Toca una celda sin frijol para cambiar su carta en esta ronda.' : 'Toca la celda donde quieres poner el frijol de la suerte.'}
          <button type="button" class="enlace" onClick={() => setModo('normal')}>
            Cancelar
          </button>
        </p>
      ) : (
        <p class="instruccion avisos">{avisos.join(' ') || ' '}</p>
      )}

      <div class="tabla">
        {r.celdas.map((c, i) => (
          <Celda
            key={i}
            idCarta={c.carta}
            bono={e.bonos[i] ?? 0}
            marcada={c.marcada}
            lista={celdasListas.has(i)}
            sugerida={modo === 'frijol' && casi.has(i)}
            elegible={eligiendo && !c.marcada}
            reciente={recientes.has(i)}
            onTocar={eligiendo && !c.marcada ? () => tocarCelda(i) : undefined}
          />
        ))}
      </div>

      <div class="fila-poderes">
        {e.poderes.length === 0 ? (
          <span class="vacio">Compra cartas de poder en la tienda.</span>
        ) : (
          e.poderes.map((eq) => {
            const def = poder(eq.id);
            return (
              <button type="button" key={eq.id} class="chip-poder" onClick={() => p.onAviso(`${def.emoji} ${def.nombre}: ${def.descripcion(eq.datos)}`)}>
                {def.emoji}
              </button>
            );
          })
        )}
      </div>

      <footer class="controles">
        <button type="button" class="boton cantar" disabled={!canto || r.cantosRestantes === 0} onClick={() => accion({ tipo: 'cantar' })}>
          {canto ? (
            <>
              <span>Cantar · {plural(canto.patrones.length, 'patrón', 'patrones')}</span>
              <span class="cantar-calculo">
                <span class="fichas">{cifra(canto.fichas)}</span> × <span class="mult">{cifra(canto.mult)}</span> = {cifra(canto.puntos)}
              </span>
            </>
          ) : (
            <span>Cantar · completa un patrón</span>
          )}
        </button>
        <div class="fila-controles">
          {r.gritosRestantes > 0 ? (
            <>
              <button type="button" class="boton gritar" onClick={() => accion({ tipo: 'gritar' })}>
                Gritar
              </button>
              <button type="button" class={seguido ? 'boton seguido activo' : 'boton seguido'} onClick={alternarSeguido}>
                {seguido ? 'Detener' : 'Seguido'}
              </button>
            </>
          ) : (
            <button type="button" class="boton terminar" onClick={() => accion({ tipo: 'rendirse' })}>
              Terminar ronda
            </button>
          )}
          <button
            type="button"
            class={modo === 'cambio' ? 'boton herramienta activo' : 'boton herramienta'}
            disabled={r.cambiosRestantes === 0}
            onClick={() => {
              setSeguido(false);
              setModo(modo === 'cambio' ? 'normal' : 'cambio');
            }}
          >
            🔄 Cambio <small>{r.cambiosRestantes}</small>
          </button>
          <button
            type="button"
            class={modo === 'frijol' ? 'boton herramienta activo' : 'boton herramienta'}
            disabled={r.frijolesRestantes === 0}
            onClick={() => {
              setSeguido(false);
              setModo(modo === 'frijol' ? 'normal' : 'frijol');
            }}
          >
            🫘 Frijol <small>{r.frijolesRestantes}</small>
          </button>
        </div>
      </footer>
    </div>
  );
}
