export class AccionInvalida extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = 'AccionInvalida';
  }
}

export function exigir(condicion: unknown, mensaje: string): asserts condicion {
  if (!condicion) throw new AccionInvalida(mensaje);
}
