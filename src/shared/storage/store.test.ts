import { afterEach, describe, expect, it, vi } from "vitest";
import { STORAGE_KEY, STORAGE_KEY_PREFIX } from "./storage-key";

// localStorage en memoria: sobrevive a una "recarga" (volver a importar el módulo) como el del navegador.
class MemoryStorage implements Storage {
  private readonly items = new Map<string, string>();
  get length(): number {
    return this.items.size;
  }
  clear(): void {
    this.items.clear();
  }
  getItem(key: string): string | null {
    return this.items.get(key) ?? null;
  }
  key(index: number): string | null {
    return Array.from(this.items.keys())[index] ?? null;
  }
  removeItem(key: string): void {
    this.items.delete(key);
  }
  setItem(key: string, value: string): void {
    this.items.set(key, value);
  }
}

const OLDER_KEY = `${STORAGE_KEY_PREFIX}2020-01-01.1`;
const NEWER_KEY = `${STORAGE_KEY_PREFIX}2999-01-01.1`;

// Cada llamada equivale a abrir o recargar la pestaña: el módulo arranca sin caché y lee el mismo almacenamiento.
async function openTab(storage: Storage) {
  vi.stubGlobal("window", {
    localStorage: storage,
    addEventListener() {},
    removeEventListener() {},
  });
  vi.resetModules();
  return import("./store");
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("aviso de reinicio de los datos de demostración", () => {
  it("en una primera visita no avisa nada", async () => {
    const store = await openTab(new MemoryStorage());
    expect(store.getDemoDataReset()).toBe(false);
  });

  it("al descartar una versión anterior, borra su clave y avisa", async () => {
    const storage = new MemoryStorage();
    storage.setItem(OLDER_KEY, "{}");
    const store = await openTab(storage);
    expect(store.getDemoDataReset()).toBe(true);
    expect(storage.getItem(OLDER_KEY)).toBeNull();
  });

  it("el aviso sigue al recargar hasta que la persona pulsa «Entendido»", async () => {
    const storage = new MemoryStorage();
    storage.setItem(OLDER_KEY, "{}");
    await openTab(storage).then((store) => store.getDemoDataReset());

    const reloaded = await openTab(storage);
    expect(reloaded.getDemoDataReset()).toBe(true);

    reloaded.dismissDemoDataReset();
    const afterDismiss = await openTab(storage);
    expect(afterDismiss.getDemoDataReset()).toBe(false);
  });

  it("restaurar los datos ficticios también cierra el aviso", async () => {
    const storage = new MemoryStorage();
    storage.setItem(OLDER_KEY, "{}");
    const store = await openTab(storage);
    store.getDemoDataReset();
    store.resetDatabase();
    expect((await openTab(storage)).getDemoDataReset()).toBe(false);
  });

  it("no borra ni avisa por datos de una versión más nueva", async () => {
    const storage = new MemoryStorage();
    storage.setItem(NEWER_KEY, "{}");
    const store = await openTab(storage);
    expect(store.getDemoDataReset()).toBe(false);
    expect(storage.getItem(NEWER_KEY)).toBe("{}");
    expect(storage.getItem(STORAGE_KEY)).toBeNull();
  });
});
