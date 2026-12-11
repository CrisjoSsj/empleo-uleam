import { describe, expect, it } from "vitest";
import { createEmptyDatabase, type Database } from "@/shared/storage/database";
import {
  LOCKOUT_MINUTES,
  MAX_FAILED_ATTEMPTS,
  confirmSecondFactor,
  getActiveSession,
  prepareLogin,
  recordLoginFailure,
  recordLoginSuccess,
  registerAccount,
  logout,
  verifyEmail,
  type AuthContext,
} from "./domain";

const START = new Date("2026-12-11T15:00:00Z");

function contextAt(date: Date): AuthContext {
  let counter = 0;
  return { now: date, newId: () => `id-${++counter}`, ip: "192.0.2.10" };
}

function minutesAfter(minutes: number): Date {
  return new Date(START.getTime() + minutes * 60_000);
}

const NEW_ACCOUNT = {
  role: "candidato",
  email: "valentina.zambrano@correo.ec",
  firstNames: "Valentina Alejandra",
  lastNames: "Zambrano Mendoza",
  passwordHash: "pbkdf2$1$c2FsdA==$aGFzaA==",
  hasAcceptedTerms: true,
} as const;

function registeredAndVerified(): { db: Database; userId: string } {
  const registered = registerAccount(
    createEmptyDatabase(),
    NEW_ACCOUNT,
    contextAt(START),
  );
  if (!registered.ok) throw new Error(registered.error);
  const verified = verifyEmail(
    registered.value.db,
    registered.value.verificationToken,
    contextAt(START),
  );
  if (!verified.ok) throw new Error(verified.error);
  return { db: verified.value, userId: registered.value.userId };
}

describe("registerAccount (F1, A.2)", () => {
  it("creates the account pending email verification", () => {
    const result = registerAccount(
      createEmptyDatabase(),
      NEW_ACCOUNT,
      contextAt(START),
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const user = result.value.db.users.find(
      (u) => u.id === result.value.userId,
    );
    expect(user?.status).toBe("pendiente_verificacion");
    expect(user?.role).toBe("candidato");
  });

  it("records terms and privacy consent with the text version, time and IP", () => {
    const db = createEmptyDatabase();
    const result = registerAccount(db, NEW_ACCOUNT, contextAt(START));
    if (!result.ok) throw new Error(result.error);
    const consents = result.value.db.consents;
    expect(consents.map((c) => c.type).sort()).toEqual([
      "privacidad",
      "terminos",
    ]);
    expect(consents.find((c) => c.type === "terminos")?.version).toBe(
      db.settings.termsVersion,
    );
    expect(
      consents.every(
        (c) => c.grantedAt === START.toISOString() && c.ip === "192.0.2.10",
      ),
    ).toBe(true);
  });

  it("refuses to register without accepting the terms", () => {
    const result = registerAccount(
      createEmptyDatabase(),
      { ...NEW_ACCOUNT, hasAcceptedTerms: false },
      contextAt(START),
    );
    expect(result).toEqual({ ok: false, error: "terminos_no_aceptados" });
  });

  it("refuses a duplicate email regardless of letter case", () => {
    const first = registerAccount(
      createEmptyDatabase(),
      NEW_ACCOUNT,
      contextAt(START),
    );
    if (!first.ok) throw new Error(first.error);
    const second = registerAccount(
      first.value.db,
      { ...NEW_ACCOUNT, email: "Valentina.Zambrano@correo.ec" },
      contextAt(START),
    );
    expect(second).toEqual({ ok: false, error: "correo_registrado" });
  });

  it("writes an audit entry", () => {
    const result = registerAccount(
      createEmptyDatabase(),
      NEW_ACCOUNT,
      contextAt(START),
    );
    if (!result.ok) throw new Error(result.error);
    expect(result.value.db.audit.at(-1)?.action).toBe("cuenta.creada");
  });
});

describe("verifyEmail (F1: verificación simulada con vigencia)", () => {
  it("activates the account with a valid token", () => {
    const { db, userId } = registeredAndVerified();
    expect(db.users.find((u) => u.id === userId)?.status).toBe("activa");
  });

  it("rejects an expired token after 24 hours", () => {
    const registered = registerAccount(
      createEmptyDatabase(),
      NEW_ACCOUNT,
      contextAt(START),
    );
    if (!registered.ok) throw new Error(registered.error);
    const late = verifyEmail(
      registered.value.db,
      registered.value.verificationToken,
      contextAt(minutesAfter(24 * 60 + 1)),
    );
    expect(late).toEqual({ ok: false, error: "enlace_vencido" });
  });

  it("rejects a token used twice", () => {
    const registered = registerAccount(
      createEmptyDatabase(),
      NEW_ACCOUNT,
      contextAt(START),
    );
    if (!registered.ok) throw new Error(registered.error);
    const once = verifyEmail(
      registered.value.db,
      registered.value.verificationToken,
      contextAt(START),
    );
    if (!once.ok) throw new Error(once.error);
    expect(
      verifyEmail(
        once.value,
        registered.value.verificationToken,
        contextAt(START),
      ),
    ).toEqual({
      ok: false,
      error: "enlace_usado",
    });
  });
});

describe("login (F1)", () => {
  it("uses the same error for an unknown email as for a wrong password", () => {
    const { db } = registeredAndVerified();
    expect(prepareLogin(db, "nadie@correo.ec", START)).toEqual({
      ok: false,
      error: "credenciales",
    });
  });

  it("blocks login until the email is verified", () => {
    const registered = registerAccount(
      createEmptyDatabase(),
      NEW_ACCOUNT,
      contextAt(START),
    );
    if (!registered.ok) throw new Error(registered.error);
    expect(prepareLogin(registered.value.db, NEW_ACCOUNT.email, START)).toEqual(
      {
        ok: false,
        error: "correo_sin_verificar",
      },
    );
  });

  it(`locks the account for ${LOCKOUT_MINUTES} minutes after ${MAX_FAILED_ATTEMPTS} failed attempts`, () => {
    const base = registeredAndVerified();
    const userId = base.userId;
    let db = base.db;
    for (let attempt = 0; attempt < MAX_FAILED_ATTEMPTS; attempt++) {
      db = recordLoginFailure(db, userId, contextAt(START));
    }
    expect(
      prepareLogin(db, NEW_ACCOUNT.email, minutesAfter(LOCKOUT_MINUTES - 1)),
    ).toMatchObject({
      ok: false,
      error: "cuenta_bloqueada",
    });
    expect(
      prepareLogin(db, NEW_ACCOUNT.email, minutesAfter(LOCKOUT_MINUTES)).ok,
    ).toBe(true);
  });

  it("does not lock after one attempt fewer than the limit", () => {
    const base = registeredAndVerified();
    const userId = base.userId;
    let db = base.db;
    for (let attempt = 0; attempt < MAX_FAILED_ATTEMPTS - 1; attempt++) {
      db = recordLoginFailure(db, userId, contextAt(START));
    }
    expect(prepareLogin(db, NEW_ACCOUNT.email, START).ok).toBe(true);
  });

  it("opens a session for a candidate and resets failed attempts", () => {
    const { db, userId } = registeredAndVerified();
    const failed = recordLoginFailure(db, userId, contextAt(START));
    const result = recordLoginSuccess(failed, userId, contextAt(START));
    expect(result.needsSecondFactor).toBe(false);
    expect(getActiveSession(result.db, START)?.userId).toBe(userId);
    expect(
      result.db.users.find((u) => u.id === userId)?.failedLoginAttempts,
    ).toBe(0);
  });

  it("asks an administrator for a 6-digit second factor before opening the session", () => {
    const registered = registerAccount(
      createEmptyDatabase(),
      { ...NEW_ACCOUNT, role: "admin" },
      contextAt(START),
    );
    if (!registered.ok) throw new Error(registered.error);
    const verified = verifyEmail(
      registered.value.db,
      registered.value.verificationToken,
      contextAt(START),
    );
    if (!verified.ok) throw new Error(verified.error);

    const result = recordLoginSuccess(
      verified.value,
      registered.value.userId,
      contextAt(START),
    );
    expect(result.needsSecondFactor).toBe(true);
    expect(getActiveSession(result.db, START)).toBeNull();

    const code = result.db.pendingSecondFactor?.code ?? "";
    expect(code).toMatch(/^\d{6}$/);
    expect(
      confirmSecondFactor(
        result.db,
        "000000" === code ? "111111" : "000000",
        contextAt(START),
      ).ok,
    ).toBe(false);
    const confirmed = confirmSecondFactor(result.db, code, contextAt(START));
    expect(
      confirmed.ok && getActiveSession(confirmed.value, START)?.userId,
    ).toBe(registered.value.userId);
  });

  it("ends the session on logout", () => {
    const { db, userId } = registeredAndVerified();
    const loggedIn = recordLoginSuccess(db, userId, contextAt(START)).db;
    expect(
      getActiveSession(logout(loggedIn, contextAt(START)), START),
    ).toBeNull();
  });

  it("treats an expired session as no session", () => {
    const { db, userId } = registeredAndVerified();
    const loggedIn = recordLoginSuccess(db, userId, contextAt(START)).db;
    expect(getActiveSession(loggedIn, minutesAfter(60 * 24 * 8))).toBeNull();
  });
});
