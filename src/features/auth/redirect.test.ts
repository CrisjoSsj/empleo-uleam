import { describe, expect, it } from "vitest";
import { safeNextPath } from "./redirect";

const ORIGIN = "https://empleo-uleam.example";

describe("safeNextPath (evita redirecciones abiertas)", () => {
  it("keeps an internal path with query and hash", () => {
    expect(safeNextPath("/candidato?tab=1#x", ORIGIN)).toBe("/candidato?tab=1#x");
  });

  it.each(["/.//evil.com", "/a/..//evil.com", "//evil.com", "/\\evil.com", "/\\/evil.com", "https://evil.com/candidato", "javascript:alert(1)", "candidato"])(
    "rejects %s",
    (next) => {
      expect(safeNextPath(next, ORIGIN)).toBeNull();
    },
  );

  it("returns null when there is no next path", () => {
    expect(safeNextPath(null, ORIGIN)).toBeNull();
  });
});
