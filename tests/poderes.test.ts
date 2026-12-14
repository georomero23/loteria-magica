import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/data/balance.ts';
import { tieneEtiqueta } from '../src/data/cartas.ts';
import { PODERES } from '../src/data/poderes.ts';
import { aplicar } from '../src/engine/partida.ts';
import { calcularCanto } from '../src/engine/puntuacion.ts';
import { estadoCon, forzarMazo, TABLA_1_16 } from './ayuda.ts';

const P = BALANCE.poderes;
const FILA_1 = [0, 1, 2, 3];
const TODAS = Array.from({ length: 16 }, (_, i) => i);

/** Gana la ronda en curso con un canto y pasa a la siguiente. */
function pasarRonda(e: ReturnType<typeof estadoCon>) {
  for (const i of FILA_1) e.ronda.celdas[i]!.marcada = true;
  e.ronda.meta = 1;
  return aplicar(aplicar(e, { tipo: 'cantar' }), { tipo: 'siguienteRonda' });
}

describe('registro de cartas de poder', () => {
  it('hay 10 cartas con id único, precio y descripción', () => {
    expect(PODERES).toHaveLength(10);
    expect(new Set(PODERES.map((p) => p.id)).size).toBe(10);
    for (const p of PODERES) {
      expect(p.precio).toBeGreaterThan(0);
      expect(p.descripcion(p.datosIniciales?.() ?? {}).length).toBeGreaterThan(10);
    }
  });
});

describe('El Valiente', () => {
  it(`suma ${P.valiente.multPorPersonaje} de multiplicador por cada personaje cantado`, () => {
    // Fila 1: El Gallo (animal), El Diablito, La Dama y El Catrín (personajes).
    const sin = calcularCanto(estadoCon({ marcadas: FILA_1 }))!;
    const con = calcularCanto(estadoCon({ marcadas: FILA_1, poderes: ['valiente'] }))!;
    expect(con.mult - sin.mult).toBe(3 * P.valiente.multPorPersonaje);
    expect(con.pasos.at(-1)!.texto).toBe('El Valiente (3 personajes)');
  });
});

describe('La Sirena', () => {
  it('una carta de agua del Gritón marca todas las cartas de agua de la tabla', () => {
    // Celdas 4 y 5: El Paraguas y La Sirena, las dos de agua. El Camarón (30) no está en la tabla.
    const e = estadoCon({ poderes: ['sirena'] });
    forzarMazo(e, [30]);
    const d = aplicar(e, { tipo: 'gritar' });
    expect(d.ronda.celdas.map((c, i) => (c.marcada ? i : -1)).filter((i) => i >= 0)).toEqual([4, 5]);
    expect(d.eventos).toContainEqual({ tipo: 'marca', celda: 4, carta: 5, origen: 'poder', poder: 'sirena' });
  });

  it('sin La Sirena no se marca nada', () => {
    const e = estadoCon();
    forzarMazo(e, [30]);
    expect(aplicar(e, { tipo: 'gritar' }).ronda.celdas.some((c) => c.marcada)).toBe(false);
  });
});

describe('El Sol', () => {
  it(`suma ${P.sol.fichasPorCielo} fichas por cada carta de cielo cantada`, () => {
    const tabla = [23, 35, 46, 1, ...TABLA_1_16.slice(4)]; // La Luna, La Estrella, El Sol, El Gallo
    const sin = calcularCanto(estadoCon({ tabla, marcadas: FILA_1 }))!;
    const con = calcularCanto(estadoCon({ tabla, marcadas: FILA_1, poderes: ['sol'] }))!;
    expect(con.fichas - sin.fichas).toBe(3 * P.sol.fichasPorCielo);
  });
});

describe('El Gallo', () => {
  it('el primer grito de cada ronda es una carta de la tabla', () => {
    for (let s = 1; s <= 30; s++) {
      const d = pasarRonda(estadoCon({ semilla: s, poderes: ['gallo'] }));
      expect(d.tabla).toContain(d.ronda.mazo[0]);
      const g = aplicar(d, { tipo: 'gritar' });
      expect(g.ronda.celdas.some((c) => c.marcada)).toBe(true);
    }
  });
});

describe('La Estrella', () => {
  it(`la llena puntúa ×${P.estrella.porMultLlena}`, () => {
    const sin = calcularCanto(estadoCon({ marcadas: TODAS }))!;
    const con = calcularCanto(estadoCon({ marcadas: TODAS, poderes: ['estrella'] }))!;
    expect(con.mult).toBe(sin.mult * P.estrella.porMultLlena);
  });

  it('sin llena no hace nada', () => {
    const sin = calcularCanto(estadoCon({ marcadas: FILA_1 }))!;
    const con = calcularCanto(estadoCon({ marcadas: FILA_1, poderes: ['estrella'] }))!;
    expect(con.puntos).toBe(sin.puntos);
  });
});

describe('El Diablito', () => {
  it(`multiplica ×${P.diablito.porMult} el multiplicador`, () => {
    const sin = calcularCanto(estadoCon({ marcadas: FILA_1 }))!;
    const con = calcularCanto(estadoCon({ marcadas: FILA_1, poderes: ['diablito'] }))!;
    expect(con.mult).toBe(sin.mult * P.diablito.porMult);
  });

  it('quita cantos en cada ronda', () => {
    const d = pasarRonda(estadoCon({ poderes: ['diablito'] }));
    expect(d.ronda.cantosRestantes).toBe(BALANCE.cantosPorRonda - P.diablito.cantosMenos);
  });
});

describe('orden de las cartas de poder', () => {
  it('se aplican de izquierda a derecha', () => {
    const base = calcularCanto(estadoCon({ marcadas: FILA_1 }))!.mult;
    const suma = 3 * P.valiente.multPorPersonaje;
    const valienteYDiablito = calcularCanto(estadoCon({ marcadas: FILA_1, poderes: ['valiente', 'diablito'] }))!;
    const diablitoYValiente = calcularCanto(estadoCon({ marcadas: FILA_1, poderes: ['diablito', 'valiente'] }))!;
    expect(valienteYDiablito.mult).toBe((base + suma) * P.diablito.porMult);
    expect(diablitoYValiente.mult).toBe(base * P.diablito.porMult + suma);
  });
});

describe('El Cotorro', () => {
  it(`al cantar recuperas ${P.cotorro.gritosExtra} gritos`, () => {
    const e = estadoCon({ marcadas: FILA_1, poderes: ['cotorro'] });
    e.ronda.meta = 100_000;
    e.ronda.gritosRestantes = 5;
    expect(aplicar(e, { tipo: 'cantar' }).ronda.gritosRestantes).toBe(5 + P.cotorro.gritosExtra);
  });
});

describe('La Rana', () => {
  it(`ganas $${P.rana.pesosPorAnimal} al marcar una carta de animal`, () => {
    // Celda 0: El Gallo (animal). Celda 1: El Diablito (personaje).
    const e = estadoCon({ poderes: ['rana'] });
    expect(tieneEtiqueta(1, 'animal')).toBe(true);
    const d = aplicar(e, { tipo: 'frijol', celda: 0 });
    expect(d.pesos - e.pesos).toBe(P.rana.pesosPorAnimal);
    const e2 = estadoCon({ poderes: ['rana'] });
    expect(aplicar(e2, { tipo: 'frijol', celda: 1 }).pesos).toBe(e2.pesos);
  });
});

describe('La Maceta', () => {
  it('arranca con su multiplicador inicial y crece al pasar una ronda', () => {
    const sin = calcularCanto(estadoCon({ marcadas: FILA_1 }))!;
    const e = estadoCon({ marcadas: FILA_1, poderes: ['maceta'] });
    expect(calcularCanto(e)!.mult - sin.mult).toBe(P.maceta.multInicial);
    const d = pasarRonda(e);
    expect(d.poderes[0]!.datos.mult).toBe(P.maceta.multInicial + P.maceta.multPorRonda);
  });
});

describe('La Chalupa', () => {
  it('el primer resurtido de cada tienda es gratis', () => {
    const e = estadoCon({ marcadas: FILA_1, poderes: ['chalupa'] });
    e.ronda.meta = 1;
    const t = aplicar(e, { tipo: 'cantar' });
    expect(t.tienda!.resurtidosGratis).toBe(P.chalupa.resurtidosGratis);
    const r1 = aplicar(t, { tipo: 'resurtir' });
    expect(r1.pesos).toBe(t.pesos);
    const r2 = aplicar(r1, { tipo: 'resurtir' });
    expect(r2.pesos).toBe(t.pesos - BALANCE.resurtirPrecioBase);
  });
});
