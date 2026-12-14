// Resultado de una regla de negocio: el valor nuevo o un error para presentar en la interfaz.
export type Result<T, E> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: E; readonly until?: string };
