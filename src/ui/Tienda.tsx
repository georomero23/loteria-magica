// Tienda entre rondas.

import { useState } from 'preact/hooks';
import { BALANCE } from '../data/balance.ts';
import { carta } from '../data/cartas.ts';
import { mejora, NOMBRE_TIPO } from '../data/patrones.ts';
import { precioVenta, valorPatron, type Accion, type Estado } from '../engine/index.ts';
import { CartaPoder, Celda, cifra } from './comun.tsx';

export function Tienda(p: { estado: Estado; despachar: (a: Accion) => void }) {
  const { estado: e, despachar } = p;
  const t = e.tienda!;
  const [celda, setCelda] = useState<number | null>(null);
  const [opcion, setOpcion] = useState<number | null>(null);
  const lleno = e.poderes.length >= BALANCE.maxPoderes;
  const siguiente = e.ronda.numero + 1;
  const m = t.mejora ? mejora(t.mejora.id) : null;
  const s = t.servicio;

  function comprarServicio() {
    if (celda === null) return;
    despachar(s?.tipo === 'cambio' ? { tipo: 'comprarServicio', celda, opcion: opcion ?? undefined } : { tipo: 'comprarServicio', celda });
    setCelda(null);
    setOpcion(null);
  }

  return (
    <div class="pantalla tienda">
      <header class="barra">
        <div class="barra-ronda">Tienda</div>
        <div class="pesos">${e.pesos}</div>
      </header>

      <section>
        <div class="seccion-titulo">
          <h2>Cartas de poder</h2>
          <button type="button" class="boton chico" disabled={t.resurtidosGratis === 0 && e.pesos < t.precioResurtir} onClick={() => despachar({ tipo: 'resurtir' })}>
            Resurtir {t.resurtidosGratis > 0 ? 'gratis' : `$${t.precioResurtir}`}
          </button>
        </div>
        <div class="ofertas">
          {t.poderes.map((o, i) =>
            o ? (
              <CartaPoder key={`${o.id}-${i}`} id={o.id}>
                <button type="button" class="boton comprar" disabled={lleno || e.pesos < o.precio} onClick={() => despachar({ tipo: 'comprarPoder', indice: i })}>
                  {lleno ? 'Sin espacio' : `Comprar $${o.precio}`}
                </button>
              </CartaPoder>
            ) : (
              <div key={i} class="carta-poder vendida">
                Vendida
              </div>
            ),
          )}
        </div>
      </section>

      <section>
        <h2>Mejora de patrón</h2>
        {m && t.mejora ? (
          <div class="carta-poder">
            <div class="carta-poder-cabeza">
              <span class="carta-poder-emoji">{m.emoji}</span>
              <strong>{m.nombre}</strong>
            </div>
            <ul class="mejora-lista">
              {m.tipos.map((tipo) => {
                const ahora = valorPatron(tipo, e.niveles[tipo]);
                const luego = valorPatron(tipo, e.niveles[tipo] + 1);
                return (
                  <li key={tipo}>
                    {NOMBRE_TIPO[tipo]} nv. {e.niveles[tipo] + 1} → {e.niveles[tipo] + 2}: <span class="fichas">{ahora.fichas}→{luego.fichas}</span> ×{' '}
                    <span class="mult">
                      {ahora.mult}→{luego.mult}
                    </span>
                  </li>
                );
              })}
            </ul>
            <button type="button" class="boton comprar" disabled={e.pesos < t.mejora.precio} onClick={() => despachar({ tipo: 'comprarMejora' })}>
              Comprar ${t.mejora.precio}
            </button>
          </div>
        ) : (
          <p class="vacio">Ya compraste la mejora de esta tienda.</p>
        )}
      </section>

      <section>
        <h2>Servicio de tabla</h2>
        {s ? (
          <div class="carta-poder">
            <div class="carta-poder-cabeza">
              <span class="carta-poder-emoji">{s.tipo === 'pulir' ? '✨' : '🔁'}</span>
              <strong>{s.tipo === 'pulir' ? 'Pulir celda' : 'Cambio permanente'}</strong>
            </div>
            <p>
              {s.tipo === 'pulir'
                ? `Suma +${s.valor} al valor de una celda para toda la partida. Elige la celda.`
                : 'Pon una de estas cartas en tu tabla para toda la partida. Elige la carta y la celda que reemplaza.'}
            </p>
            {s.tipo === 'cambio' && (
              <div class="opciones">
                {s.opciones.map((id, i) => (
                  <Celda key={id} idCarta={id} bono={0} elegible elegida={opcion === i} onTocar={() => setOpcion(i)} />
                ))}
              </div>
            )}
            <div class="tabla mini">
              {e.tabla.map((id, i) => (
                <Celda key={i} idCarta={id} bono={e.bonos[i] ?? 0} elegible elegida={celda === i} onTocar={() => setCelda(i)} />
              ))}
            </div>
            <button
              type="button"
              class="boton comprar"
              disabled={celda === null || (s.tipo === 'cambio' && opcion === null) || e.pesos < s.precio}
              onClick={comprarServicio}
            >
              {celda === null
                ? 'Elige una celda'
                : s.tipo === 'pulir'
                  ? `Pulir ${carta(e.tabla[celda]!).nombre} $${s.precio}`
                  : opcion === null
                    ? 'Elige la carta nueva'
                    : `Cambiar ${carta(e.tabla[celda]!).nombre} por ${carta(s.opciones[opcion]!).nombre} $${s.precio}`}
            </button>
          </div>
        ) : (
          <p class="vacio">Ya usaste el servicio de esta tienda.</p>
        )}
      </section>

      <section>
        <h2>
          Tus cartas de poder ({e.poderes.length} de {BALANCE.maxPoderes})
        </h2>
        {e.poderes.length === 0 ? (
          <p class="vacio">Compra una carta de poder para empezar tu build.</p>
        ) : (
          <>
            <p class="nota">Se aplican en este orden: la de arriba, primero.</p>
            <div class="ofertas">
              {e.poderes.map((eq, i) => (
                <CartaPoder key={eq.id} id={eq.id} equipado={eq}>
                  <div class="acciones-poder">
                    <button type="button" class="boton chico" disabled={i === 0} onClick={() => despachar({ tipo: 'moverPoder', desde: i, hacia: i - 1 })} aria-label="Subir">
                      ▲
                    </button>
                    <button type="button" class="boton chico" disabled={i === e.poderes.length - 1} onClick={() => despachar({ tipo: 'moverPoder', desde: i, hacia: i + 1 })} aria-label="Bajar">
                      ▼
                    </button>
                    <button type="button" class="boton chico vender" onClick={() => despachar({ tipo: 'venderPoder', indice: i })}>
                      Vender ${precioVenta(eq.id)}
                    </button>
                  </div>
                </CartaPoder>
              ))}
            </div>
          </>
        )}
      </section>

      <footer class="controles">
        <button type="button" class="boton principal" onClick={() => despachar({ tipo: 'siguienteRonda' })}>
          Jugar la ronda {siguiente} · meta {cifra(BALANCE.metas[siguiente - 1] ?? 0)}
        </button>
      </footer>
    </div>
  );
}
