// Clave de la base local en localStorage. Vive aparte de store.ts para que las pruebas E2E la importen sin cargar
// React ni la semilla: así, cuando una rama sube SEED_VERSION, ninguna prueba queda apuntando a una clave vieja.

// Sube SEED_VERSION cada vez que cambie seed.ts: los navegadores con datos viejos se reinician con la semilla nueva.
export const SEED_VERSION = "2026-12-13.2";
export const STORAGE_KEY_PREFIX = "empleo-uleam:db:";
export const STORAGE_KEY = `${STORAGE_KEY_PREFIX}${SEED_VERSION}`;

// Versión «AAAA-MM-DD.N»: la fecha se compara como texto y N como número, para que «.10» sea posterior a «.2».
function parseVersion(version: string): { readonly date: string; readonly number: number } | null {
  const match = /^(\d{4}-\d{2}-\d{2})\.(\d+)$/.exec(version);
  const [, date, number] = match ?? [];
  return date && number ? { date, number: Number(number) } : null;
}

// true solo si la clave guarda datos de una versión anterior a `current`. Las versiones más nuevas (por ejemplo,
// otra rama abierta en el mismo navegador) y las claves con otro formato no se tocan.
export function isOlderStorageKey(key: string, current: string = SEED_VERSION): boolean {
  if (!key.startsWith(STORAGE_KEY_PREFIX)) return false;
  const version = parseVersion(key.slice(STORAGE_KEY_PREFIX.length));
  const reference = parseVersion(current);
  if (!version || !reference) return false;
  return version.date < reference.date || (version.date === reference.date && version.number < reference.number);
}
