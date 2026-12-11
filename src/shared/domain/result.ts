// Resultado de una regla de negocio: el valor nuevo o un código de error que la UI traduce a un mensaje.
export type Result<T, E extends string> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: E; readonly until?: string };
