// Clave de la base local en localStorage. Vive aparte de store.ts para que las pruebas E2E la importen sin cargar
// React ni la semilla: así, cuando una rama sube SEED_VERSION, ninguna prueba queda apuntando a una clave vieja.

// Sube SEED_VERSION cada vez que cambie seed.ts: los navegadores con datos viejos se reinician con la semilla nueva.
export const SEED_VERSION = "2026-12-13.2";
export const STORAGE_KEY_PREFIX = "empleo-uleam:db:";
export const STORAGE_KEY = `${STORAGE_KEY_PREFIX}${SEED_VERSION}`;
