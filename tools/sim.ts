// Simulador sin interfaz: juega miles de partidas con cada estrategia y reporta el balance.
// Uso: npm run sim -- [partidas=5000] [semilla=1] [json=archivo.json]
// Experimentos sin tocar balance.ts: [gritos=32] [metas=60,130,250,...] [estrategia=simple]

import { writeFileSync } from 'node:fs';
import { BALANCE } from '../src/data/balance.ts';
import { PODERES } from '../src/data/poderes.ts';
import { TIPOS_PATRON, type TipoPatron } from '../src/data/patrones.ts';
import { aplicarEnSitio, nuevaPartida } from '../src/engine/partida.ts';
import type { Accion, Estado } from '../src/engine/tipos.ts';
import { ESTRATEGIAS, type Estrategia } from './estrategias.ts';

/** Lee nombre=valor, --nombre=valor o --nombre valor. */
function argumento(nombre: string, porDefecto: string): string {
  const args = process.argv.slice(2);
  for (let i = 0; i < args.length; i++) {
    const a = args[i]!.replace(/^--/, '');
    if (a.startsWith(`${nombre}=`)) return a.slice(nombre.length + 1);
    if (a === nombre && args[i + 1]) return args[i + 1]!;
  }
  return porDefecto;
}

const PARTIDAS = Number(argumento('partidas', '5000'));
const SEMILLA = Number(argumento('semilla', '1'));
const JSON_SALIDA = argumento('json', '');
const SOLO = argumento('estrategia', '');

const experimento: string[] = [];
const gritos = argumento('gritos', '');
if (gritos) {
  BALANCE.gritosPorRonda = Number(gritos);
  experimento.push(`gritos=${gritos}`);
}
const metas = argumento('metas', '');
if (metas) {
  BALANCE.metas = metas.split(',').map(Number);
  experimento.push(`metas=${metas}`);
}

interface DatosRonda {
  llegan: number;
  ganan: number;
  puntos: number[];
  gritosSobrantes: number[];
  cantos: number[];
  gritoPrimerCanto: number[];
}

interface Resultado {
  estrategia: string;
  partidas: number;
  victorias: number;
  rondas: DatosRonda[];
  patronesPorCanto: number[];
  patronesPorTipo: Record<TipoPatron, number>;
  puntosPorCanto: number[];
  poderesEnVictorias: Record<string, number>;
  poderesEnPartidas: Record<string, number>;
  acciones: Record<string, number>;
  errores: number;
}

function vacio(estrategia: string): Resultado {
  return {
    estrategia,
    partidas: 0,
    victorias: 0,
    rondas: Array.from({ length: BALANCE.rondas }, () => ({ llegan: 0, ganan: 0, puntos: [], gritosSobrantes: [], cantos: [], gritoPrimerCanto: [] })),
    patronesPorCanto: [],
    patronesPorTipo: Object.fromEntries(TIPOS_PATRON.map((t) => [t, 0])) as Record<TipoPatron, number>,
    puntosPorCanto: [],
    poderesEnVictorias: {},
    poderesEnPartidas: {},
    acciones: {},
    errores: 0,
  };
}

function jugarPartida(semilla: number, est: Estrategia, res: Resultado): void {
  const e: Estado = nuevaPartida(semilla);
  res.partidas++;
  res.rondas[0]!.llegan++;
  let cantosRonda = 0;
  let primerCanto = -1;
  const poderesVistos = new Set<string>();

  const cerrarRonda = (gano: boolean) => {
    const d = res.rondas[e.ronda.numero - 1]!;
    if (gano) {
      d.ganan++;
      d.gritosSobrantes.push(e.ronda.gritosRestantes);
    }
    d.puntos.push(e.ronda.puntos);
    d.cantos.push(cantosRonda);
    if (primerCanto >= 0) d.gritoPrimerCanto.push(primerCanto);
    cantosRonda = 0;
    primerCanto = -1;
  };

  for (let paso = 0; paso < 50_000; paso++) {
    if (e.fase === 'victoria' || e.fase === 'derrota') break;
    const accion: Accion = e.fase === 'ronda' ? est.ronda(e) : est.tienda(e);
    try {
      aplicarEnSitio(e, accion);
    } catch {
      res.errores++;
      aplicarEnSitio(e, e.fase === 'ronda' ? (e.ronda.gritosRestantes > 0 ? { tipo: 'gritar' } : { tipo: 'rendirse' }) : { tipo: 'siguienteRonda' });
    }
    res.acciones[accion.tipo] = (res.acciones[accion.tipo] ?? 0) + 1;
    if (accion.tipo === 'siguienteRonda' && e.fase === 'ronda') res.rondas[e.ronda.numero - 1]!.llegan++;
    for (const p of e.poderes) poderesVistos.add(p.id);
    for (const ev of e.eventos) {
      if (ev.tipo === 'canto') {
        cantosRonda++;
        if (primerCanto < 0) primerCanto = e.ronda.gritosDados;
        res.patronesPorCanto.push(ev.desglose.patrones.length);
        res.puntosPorCanto.push(ev.desglose.puntos);
        for (const p of ev.desglose.patrones) res.patronesPorTipo[p.tipo]++;
      } else if (ev.tipo === 'rondaGanada') {
        cerrarRonda(true);
      } else if (ev.tipo === 'derrota') {
        cerrarRonda(false);
      }
    }
  }
  for (const id of poderesVistos) res.poderesEnPartidas[id] = (res.poderesEnPartidas[id] ?? 0) + 1;
  if (e.fase === 'victoria') {
    res.victorias++;
    for (const p of e.poderes) res.poderesEnVictorias[p.id] = (res.poderesEnVictorias[p.id] ?? 0) + 1;
  }
}

// ─ Reporte ─

const pct = (a: number, b: number) => (b === 0 ? '—' : `${((100 * a) / b).toFixed(1)} %`);
const prom = (xs: number[]) => (xs.length === 0 ? 0 : xs.reduce((s, x) => s + x, 0) / xs.length);
function mediana(xs: number[]): number {
  if (xs.length === 0) return 0;
  const o = [...xs].sort((a, b) => a - b);
  return o[Math.floor(o.length / 2)]!;
}
const n0 = (x: number) => Math.round(x).toLocaleString('en-US');
const n1 = (x: number) => x.toFixed(1);

function tabla(filas: (string | number)[][]): string {
  const anchos = filas[0]!.map((_, c) => Math.max(...filas.map((f) => String(f[c]).length)));
  return filas.map((f) => f.map((v, c) => (c === 0 ? String(v).padEnd(anchos[c]!) : String(v).padStart(anchos[c]!))).join('  ')).join('\n');
}

function reporte(res: Resultado): string {
  const lineas: string[] = [];
  lineas.push(`\n━━ Estrategia «${res.estrategia}»: ${n0(res.partidas)} partidas, ${pct(res.victorias, res.partidas)} ganadas ━━\n`);
  const filas: (string | number)[][] = [['Ronda', 'Meta', 'Llegan', 'Ganan', '% ganan', '% desde inicio', 'Puntos prom.', 'Puntos med.', 'Cantos', '2+ cantos', 'Grito 1er canto', 'Gritos sobrantes']];
  res.rondas.forEach((d, i) => {
    filas.push([
      i + 1,
      n0(BALANCE.metas[i]!),
      n0(d.llegan),
      n0(d.ganan),
      pct(d.ganan, d.llegan),
      pct(d.ganan, res.partidas),
      n0(prom(d.puntos)),
      n0(mediana(d.puntos)),
      n1(prom(d.cantos)),
      pct(d.cantos.filter((c) => c >= 2).length, d.cantos.length),
      n1(prom(d.gritoPrimerCanto)),
      n1(prom(d.gritosSobrantes)),
    ]);
  });
  lineas.push(tabla(filas));

  const total = res.patronesPorCanto.length;
  const dist = [1, 2, 3].map((k) => pct(res.patronesPorCanto.filter((x) => x === k).length, total));
  dist.push(pct(res.patronesPorCanto.filter((x) => x >= 4).length, total));
  lineas.push(`\nPatrones por canto (${n0(total)} cantos): promedio ${n1(prom(res.patronesPorCanto))} · 1: ${dist[0]} · 2: ${dist[1]} · 3: ${dist[2]} · 4 o más: ${dist[3]}`);
  lineas.push(`Puntos por canto: promedio ${n0(prom(res.puntosPorCanto))} · mediana ${n0(mediana(res.puntosPorCanto))} · máximo ${n0(Math.max(0, ...res.puntosPorCanto))}`);
  lineas.push(`Patrones cantados por tipo (cada 100 cantos): ${TIPOS_PATRON.map((t) => `${t} ${n1((100 * res.patronesPorTipo[t]) / Math.max(1, total))}`).join(' · ')}`);

  if (Object.keys(res.poderesEnPartidas).length > 0) {
    const f: (string | number)[][] = [['Carta de poder', 'Partidas con ella', '% de victorias con ella']];
    for (const p of PODERES) {
      const n = res.poderesEnPartidas[p.id] ?? 0;
      f.push([p.nombre, n0(n), pct(res.poderesEnVictorias[p.id] ?? 0, n)]);
    }
    lineas.push('\n' + tabla(f));
  }
  if (res.errores > 0) lineas.push(`\nAcciones inválidas de la estrategia: ${res.errores}`);
  return lineas.join('\n');
}

const inicio = performance.now();
const resultados: Resultado[] = [];
if (experimento.length > 0) console.log(`Experimento: ${experimento.join(' · ')}`);
for (const est of Object.values(ESTRATEGIAS).filter((x) => !SOLO || x.nombre === SOLO)) {
  const res = vacio(est.nombre);
  for (let i = 0; i < PARTIDAS; i++) jugarPartida(SEMILLA + i, est, res);
  resultados.push(res);
  console.log(reporte(res));
}
console.log(`\n${n0(PARTIDAS * resultados.length)} partidas en ${n1((performance.now() - inicio) / 1000)} s. Semillas ${SEMILLA} a ${SEMILLA + PARTIDAS - 1}.`);

if (JSON_SALIDA) {
  writeFileSync(JSON_SALIDA, JSON.stringify({ balance: BALANCE, resultados }, null, 2));
  console.log(`Reporte completo en ${JSON_SALIDA}`);
}
