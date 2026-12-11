import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./password";

describe("password hashing (A.1: hash con sal)", () => {
  it("verifies the original password against its hash", async () => {
    const hash = await hashPassword("Manta*2026ok");
    expect(await verifyPassword("Manta*2026ok", hash)).toBe(true);
  });

  it("rejects a different password", async () => {
    const hash = await hashPassword("Manta*2026ok");
    expect(await verifyPassword("Manta*2026oK", hash)).toBe(false);
  });

  it("never stores the plain password and salts each hash", async () => {
    const first = await hashPassword("Manta*2026ok");
    const second = await hashPassword("Manta*2026ok");
    expect(first).not.toContain("Manta*2026ok");
    expect(first).not.toBe(second);
  });

  it("rejects a malformed stored hash instead of throwing", async () => {
    expect(await verifyPassword("Manta*2026ok", "texto-sin-formato")).toBe(false);
  });
});
