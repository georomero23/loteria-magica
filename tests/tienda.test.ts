import { describe, expect, it } from 'vitest';
import { BALANCE } from '../src/data/balance.ts';
import { mejora } from '../src/data/patrones.ts';
import { poder } from '../src/data/poderes.ts';
import { aplicar } from '../src/engine/partida.ts';
import { precioVenta } from '../src/engine/tienda.ts';
import type { Estado } from '../src/engine/tipos.ts';
import { estadoCon } from './ayuda.ts';

function enTienda(opciones: { pesos?: number; poderes?: string[]; semilla?: number } = {}): Estado {
  const e = estadoCon({ marcadas: [0, 1, 2, 3], poderes: opciones.poderes ?? [], semilla: opciones.semilla ?? 1 });
  e.ronda.meta = 1;
  const t = aplicar(e, { tipo: 'cantar' });
  t.pesos = opciones.pesos ?? 100;
  return t;
}

describe('tienda', () => {
  it('ofrece 3 cartas de poder distintas que no tienes, 1 mejora y 1 servicio', () => {
    for (let s = 1; s <= 20; s++) {
      const t = enTienda({ semilla: s, poderes: ['sol', 'gallo'] });
      const ids = t.tienda!.poderes.map((p) => p!.id);
      expect(ids).toHaveLength(BALANCE.poderesEnTienda);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids).not.toContain('sol');
      expect(ids).not.toContain('gallo');
      expect(t.tienda!.mejora).not.toBeNull();
      expect(t.tienda!.servicio).not.toBeNull();
    }
  });

  it('comprar una carta de poder cobra su precio y la equipa', () => {
    const t = enTienda();
    const oferta = t.tienda!.poderes[1]!;
    const d = aplicar(t, { tipo: 'comprarPoder', indice: 1 });
    expect(d.pesos).toBe(100 - oferta.precio);
    expect(d.poderes.map((p) => p.id)).toEqual([oferta.id]);
    expect(d.tienda!.poderes[1]).toBeNull();
    expect(() => aplicar(d, { tipo: 'comprarPoder', indice: 1 })).toThrow('no está a la venta');
  });

  it('no se compra sin pesos suficientes', () => {
    const t = enTienda({ pesos: 0 });
    expect(() => aplicar(t, { tipo: 'comprarPoder', indice: 0 })).toThrow('No te alcanzan los pesos');
  });

  it(`no se equipan más de ${BALANCE.maxPoderes} cartas de poder`, () => {
    const t = enTienda({ poderes: ['sol', 'gallo', 'rana', 'cotorro', 'chalupa'] });
    expect(() => aplicar(t, { tipo: 'comprarPoder', indice: 0 })).toThrow(`Ya tienes ${BALANCE.maxPoderes}`);
  });

  it('vender paga la mitad del precio', () => {
    const t = enTienda({ poderes: ['valiente', 'sol'] });
    const d = aplicar(t, { tipo: 'venderPoder', indice: 0 });
    expect(precioVenta('valiente')).toBe(Math.floor(poder('valiente').precio * BALANCE.ventaFraccion));
    expect(d.pesos).toBe(100 + precioVenta('valiente'));
    expect(d.poderes.map((p) => p.id)).toEqual(['sol']);
  });

  it('reordenar cambia el orden de las cartas de poder', () => {
    const t = enTienda({ poderes: ['valiente', 'sol', 'diablito'] });
    const d = aplicar(t, { tipo: 'moverPoder', desde: 2, hacia: 0 });
    expect(d.poderes.map((p) => p.id)).toEqual(['diablito', 'valiente', 'sol']);
  });

  it('la mejora sube un nivel los dos tipos de patrón de su grupo', () => {
    const t = enTienda();
    const m = mejora(t.tienda!.mejora!.id);
    const d = aplicar(t, { tipo: 'comprarMejora' });
    for (const tipo of m.tipos) expect(d.niveles[tipo]).toBe(1);
    expect(d.pesos).toBe(100 - BALANCE.precioMejora);
    expect(d.tienda!.mejora).toBeNull();
  });

  it('pulir sube el valor de una celda para siempre', () => {
    let t = enTienda();
    for (let s = 1; t.tienda!.servicio!.tipo !== 'pulir'; s++) t = enTienda({ semilla: s });
    const d = aplicar(t, { tipo: 'comprarServicio', celda: 6 });
    expect(d.bonos[6]).toBe(BALANCE.pulirValor);
    expect(d.pesos).toBe(100 - BALANCE.precioPulir);
  });

  it('el cambio permanente pone en la tabla una de las cartas ofrecidas', () => {
    let t = enTienda();
    for (let s = 1; t.tienda!.servicio!.tipo !== 'cambio'; s++) t = enTienda({ semilla: s });
    const s = t.tienda!.servicio!;
    if (s.tipo !== 'cambio') throw new Error('se esperaba un cambio');
    expect(s.opciones).toHaveLength(BALANCE.opcionesCambioPermanente);
    for (const id of s.opciones) expect(t.tabla).not.toContain(id);
    expect(() => aplicar(t, { tipo: 'comprarServicio', celda: 0 })).toThrow('Elige la carta nueva');
    const d = aplicar(t, { tipo: 'comprarServicio', celda: 0, opcion: 2 });
    expect(d.tabla[0]).toBe(s.opciones[2]);
    const siguiente = aplicar(d, { tipo: 'siguienteRonda' });
    expect(siguiente.ronda.celdas[0]!.carta).toBe(s.opciones[2]);
  });

  it('resurtir cobra, sube su precio y renueva las cartas de poder', () => {
    const t = enTienda();
    const d = aplicar(t, { tipo: 'resurtir' });
    expect(d.pesos).toBe(100 - BALANCE.resurtirPrecioBase);
    expect(d.tienda!.precioResurtir).toBe(BALANCE.resurtirPrecioBase + BALANCE.resurtirIncremento);
    expect(d.tienda!.poderes.every((p) => p !== null)).toBe(true);
    const d2 = aplicar(d, { tipo: 'resurtir' });
    expect(d2.pesos).toBe(d.pesos - BALANCE.resurtirPrecioBase - BALANCE.resurtirIncremento);
  });

  it('las acciones de tienda no proceden durante la ronda', () => {
    expect(() => aplicar(estadoCon(), { tipo: 'resurtir' })).toThrow('La tienda está cerrada');
  });
});
