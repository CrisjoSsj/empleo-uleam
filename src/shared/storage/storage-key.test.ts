import { describe, expect, it } from "vitest";
import { isOlderStorageKey, STORAGE_KEY_PREFIX } from "./storage-key";

const key = (version: string) => `${STORAGE_KEY_PREFIX}${version}`;
const CURRENT = "2026-12-13.2";

describe("isOlderStorageKey (solo se borran datos de semillas anteriores)", () => {
  it("marca como anteriores una fecha previa o un número menor del mismo día", () => {
    expect(isOlderStorageKey(key("2026-12-12.9"), CURRENT)).toBe(true);
    expect(isOlderStorageKey(key("2026-12-13.1"), CURRENT)).toBe(true);
  });

  it("compara el número como número: .10 es posterior a .2", () => {
    expect(isOlderStorageKey(key("2026-12-13.10"), CURRENT)).toBe(false);
    expect(isOlderStorageKey(key("2026-12-13.2"), "2026-12-13.10")).toBe(true);
  });

  it("conserva la versión actual y las más nuevas", () => {
    expect(isOlderStorageKey(key(CURRENT), CURRENT)).toBe(false);
    expect(isOlderStorageKey(key("2026-12-14.1"), CURRENT)).toBe(false);
  });

  it("no toca claves de otro formato ni de otra aplicación", () => {
    expect(isOlderStorageKey(key("vieja"), CURRENT)).toBe(false);
    expect(isOlderStorageKey("empleo-uleam:aviso-reinicio", CURRENT)).toBe(false);
    expect(isOlderStorageKey("otra-app:db:2020-01-01.1", CURRENT)).toBe(false);
  });
});
