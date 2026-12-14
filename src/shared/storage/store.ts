"use client";

// Persistencia simulada en localStorage (alternativa recomendada por la rúbrica).
// Los componentes leen con useDatabase() y escriben con updateDatabase(); toda escritura es inmutable.

import { useSyncExternalStore } from "react";
import type { Result } from "@/shared/domain/result";
import { createSeedDatabase } from "./seed";
import {
  isDatabase,
  SIMULATED_IP,
  type Database,
  type MutationContext,
} from "./database";

// Sube SEED_VERSION cada vez que cambie seed.ts: los navegadores con datos viejos se reinician con la semilla nueva.
const SEED_VERSION = "2026-12-13.1";
const STORAGE_KEY = `empleo-uleam:db:${SEED_VERSION}`;
const SERVER_SNAPSHOT = createSeedDatabase();

let cache: Database | null = null;
export type StorageReadIssue = "invalid" | "unavailable" | null;
let storageReadIssue: StorageReadIssue = null;
const listeners = new Set<() => void>();

export class StorageWriteError extends Error {
  constructor() {
    super(
      "No se pudo guardar en este navegador. Libera espacio o desactiva el modo privado y vuelve a intentar.",
    );
    this.name = "StorageWriteError";
  }
}

function readFromStorage(): Database {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      storageReadIssue = null;
      return createSeedDatabase();
    }
    const parsed: unknown = raw ? JSON.parse(raw) : null;
    if (isDatabase(parsed)) {
      storageReadIssue = null;
      return parsed;
    }
    storageReadIssue = "invalid";
  } catch (error) {
    storageReadIssue = error instanceof SyntaxError ? "invalid" : "unavailable";
    console.error(
      "[store] Datos locales ilegibles; se restauran los datos de demostración.",
      error,
    );
  }
  return createSeedDatabase();
}

export function getDatabase(): Database {
  if (typeof window === "undefined") return SERVER_SNAPSHOT;
  cache ??= readFromStorage();
  return cache;
}

export function getStorageReadIssue(): StorageReadIssue {
  if (typeof window === "undefined") return null;
  getDatabase();
  return storageReadIssue;
}

function notify(): void {
  listeners.forEach((listener) => listener());
}

function persist(next: Database): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch (error) {
    console.error("[store] Falló la escritura en localStorage.", error);
    throw new StorageWriteError();
  }
  cache = next;
  storageReadIssue = null;
  notify();
}

export function updateDatabase(mutate: (db: Database) => Database): Database {
  const next = mutate(getDatabase());
  persist(next);
  return next;
}

export type StorageError = "almacenamiento";

// Guarda una base ya calculada por una regla pura; si el navegador no deja escribir, devuelve el error para mostrar qué hacer.
export function commitDatabase(next: Database): Result<Database, StorageError> {
  try {
    return { ok: true, value: updateDatabase(() => next) };
  } catch (error) {
    if (error instanceof StorageWriteError)
      return { ok: false, error: "almacenamiento" };
    throw error;
  }
}

export function resetDatabase(): void {
  const seed = createSeedDatabase();
  cache = seed;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
    storageReadIssue = null;
  } catch (error) {
    storageReadIssue = "unavailable";
    console.error("[store] Se usan datos ficticios solo en memoria.", error);
  }
  notify();
}

export function retryDatabaseRead(): void {
  cache = null;
  storageReadIssue = null;
  notify();
}

export function createMutationContext(): MutationContext & {
  readonly ip: string;
} {
  return {
    now: new Date(),
    newId: () => crypto.randomUUID(),
    ip: SIMULATED_IP,
  };
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  // Sincroniza pestañas: otra pestaña que escribe dispara el evento "storage".
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return;
    cache = readFromStorage();
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useDatabase(): Database {
  return useSyncExternalStore(subscribe, getDatabase, () => SERVER_SNAPSHOT);
}

export function useStorageReadIssue(): StorageReadIssue {
  return useSyncExternalStore(subscribe, getStorageReadIssue, () => null);
}

const noopSubscribe = () => () => {};

// false en el servidor y durante la hidratación; evita mostrar datos de la semilla como si fueran del usuario.
export function useIsHydrated(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}
