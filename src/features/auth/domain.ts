// Reglas de F1 (registro y acceso) como funciones puras sobre la base simulada.
// La UI calcula el hash de la contraseña (asíncrono) y luego aplica estas funciones.

import type { Id, Role, Session, User } from "@/shared/domain/types";
import {
  appendAudit,
  type Database,
  type MutationContext,
} from "@/shared/storage/database";
import { normalizeEmail } from "@/shared/validation/rules";

export const MAX_FAILED_ATTEMPTS = 5;
export const LOCKOUT_MINUTES = 15;
export const VERIFICATION_HOURS = 24;
export const SESSION_DAYS = 7;
export const SECOND_FACTOR_MINUTES = 10;
const SECOND_FACTOR_ROLES: readonly Role[] = ["admin"];

const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

export interface AuthContext extends MutationContext {
  readonly ip: string;
}

export type Result<T, E extends string> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: E; readonly until?: string };

export interface RegistrationInput {
  readonly role: Role;
  readonly email: string;
  readonly firstNames: string;
  readonly lastNames: string;
  readonly passwordHash: string;
  readonly hasAcceptedTerms: boolean;
}

function addMs(date: Date, ms: number): string {
  return new Date(date.getTime() + ms).toISOString();
}

function replaceUser(
  db: Database,
  userId: Id,
  change: (user: User) => User,
): Database {
  return {
    ...db,
    users: db.users.map((user) => (user.id === userId ? change(user) : user)),
  };
}

function findByEmail(db: Database, email: string): User | undefined {
  const normalized = normalizeEmail(email);
  return db.users.find((user) => user.email === normalized);
}

function issueVerification(db: Database, userId: Id, ctx: AuthContext) {
  const token = ctx.newId();
  const verification = {
    token,
    userId,
    expiresAt: addMs(ctx.now, VERIFICATION_HOURS * HOUR_MS),
    usedAt: null,
  };
  return {
    db: { ...db, emailVerifications: [...db.emailVerifications, verification] },
    token,
  };
}

export function registerAccount(
  db: Database,
  input: RegistrationInput,
  ctx: AuthContext,
): Result<
  { db: Database; userId: Id; verificationToken: string },
  "terminos_no_aceptados" | "correo_registrado"
> {
  if (!input.hasAcceptedTerms)
    return { ok: false, error: "terminos_no_aceptados" };
  if (findByEmail(db, input.email))
    return { ok: false, error: "correo_registrado" };

  const now = ctx.now.toISOString();
  const user: User = {
    id: ctx.newId(),
    role: input.role,
    email: normalizeEmail(input.email),
    firstNames: input.firstNames.trim(),
    lastNames: input.lastNames.trim(),
    passwordHash: input.passwordHash,
    status: "pendiente_verificacion",
    createdAt: now,
    failedLoginAttempts: 0,
    lockedUntil: null,
  };
  const consents = (
    [
      ["terminos", db.settings.termsVersion],
      ["privacidad", db.settings.privacyVersion],
    ] as const
  ).map(([type, version]) => ({
    id: ctx.newId(),
    userId: user.id,
    type,
    version,
    grantedAt: now,
    ip: ctx.ip,
    revokedAt: null,
  }));

  const withUser: Database = {
    ...db,
    users: [...db.users, user],
    consents: [...db.consents, ...consents],
  };
  const { db: withToken, token } = issueVerification(withUser, user.id, ctx);
  const audited = appendAudit(
    withToken,
    {
      actorUserId: user.id,
      action: "cuenta.creada",
      detail: `Rol ${user.role}`,
    },
    ctx,
  );
  return {
    ok: true,
    value: { db: audited, userId: user.id, verificationToken: token },
  };
}

export function resendVerification(
  db: Database,
  email: string,
  ctx: AuthContext,
): Result<
  { db: Database; verificationToken: string },
  "correo_no_encontrado" | "ya_verificado"
> {
  const user = findByEmail(db, email);
  if (!user) return { ok: false, error: "correo_no_encontrado" };
  if (user.status !== "pendiente_verificacion")
    return { ok: false, error: "ya_verificado" };
  const { db: next, token } = issueVerification(db, user.id, ctx);
  return { ok: true, value: { db: next, verificationToken: token } };
}

export function verifyEmail(
  db: Database,
  token: string,
  ctx: AuthContext,
): Result<Database, "enlace_invalido" | "enlace_vencido" | "enlace_usado"> {
  const verification = db.emailVerifications.find(
    (item) => item.token === token,
  );
  if (!verification) return { ok: false, error: "enlace_invalido" };
  if (verification.usedAt) return { ok: false, error: "enlace_usado" };
  if (new Date(verification.expiresAt) < ctx.now)
    return { ok: false, error: "enlace_vencido" };

  const usedAt = ctx.now.toISOString();
  const marked: Database = {
    ...db,
    emailVerifications: db.emailVerifications.map((item) =>
      item.token === token ? { ...item, usedAt } : item,
    ),
  };
  const activated = replaceUser(marked, verification.userId, (user) => ({
    ...user,
    status: "activa",
  }));
  return {
    ok: true,
    value: appendAudit(
      activated,
      {
        actorUserId: verification.userId,
        action: "correo.verificado",
        detail: "",
      },
      ctx,
    ),
  };
}

export function prepareLogin(
  db: Database,
  email: string,
  now: Date,
): Result<
  User,
  | "credenciales"
  | "correo_sin_verificar"
  | "cuenta_bloqueada"
  | "cuenta_suspendida"
> {
  const user = findByEmail(db, email);
  if (!user) return { ok: false, error: "credenciales" };
  if (user.lockedUntil && new Date(user.lockedUntil) > now) {
    return { ok: false, error: "cuenta_bloqueada", until: user.lockedUntil };
  }
  if (user.status === "suspendida")
    return { ok: false, error: "cuenta_suspendida" };
  if (user.status === "pendiente_verificacion")
    return { ok: false, error: "correo_sin_verificar" };
  return { ok: true, value: user };
}

export function recordLoginFailure(
  db: Database,
  userId: Id,
  ctx: MutationContext,
): Database {
  const updated = replaceUser(db, userId, (user) => {
    const attempts = user.failedLoginAttempts + 1;
    const isLocked = attempts >= MAX_FAILED_ATTEMPTS;
    return {
      ...user,
      failedLoginAttempts: isLocked ? 0 : attempts,
      lockedUntil: isLocked
        ? addMs(ctx.now, LOCKOUT_MINUTES * MINUTE_MS)
        : user.lockedUntil,
    };
  });
  return appendAudit(
    updated,
    { actorUserId: userId, action: "acceso.fallido", detail: "" },
    ctx,
  );
}

function openSession(db: Database, userId: Id, ctx: MutationContext): Database {
  const session: Session = {
    userId,
    startedAt: ctx.now.toISOString(),
    expiresAt: addMs(ctx.now, SESSION_DAYS * DAY_MS),
  };
  const withSession: Database = { ...db, session, pendingSecondFactor: null };
  return appendAudit(
    withSession,
    { actorUserId: userId, action: "sesion.iniciada", detail: "" },
    ctx,
  );
}

function sixDigitCode(): string {
  return String(
    crypto.getRandomValues(new Uint32Array(1))[0]! % 1_000_000,
  ).padStart(6, "0");
}

export function recordLoginSuccess(
  db: Database,
  userId: Id,
  ctx: MutationContext,
): { readonly db: Database; readonly needsSecondFactor: boolean } {
  const reset = replaceUser(db, userId, (user) => ({
    ...user,
    failedLoginAttempts: 0,
    lockedUntil: null,
  }));
  const user = reset.users.find((item) => item.id === userId);
  if (user && SECOND_FACTOR_ROLES.includes(user.role)) {
    const pendingSecondFactor = {
      userId,
      code: sixDigitCode(),
      expiresAt: addMs(ctx.now, SECOND_FACTOR_MINUTES * MINUTE_MS),
    };
    return { db: { ...reset, pendingSecondFactor }, needsSecondFactor: true };
  }
  return { db: openSession(reset, userId, ctx), needsSecondFactor: false };
}

export function confirmSecondFactor(
  db: Database,
  code: string,
  ctx: MutationContext,
): Result<Database, "codigo_incorrecto" | "codigo_vencido"> {
  const pending = db.pendingSecondFactor;
  if (!pending || new Date(pending.expiresAt) < ctx.now)
    return { ok: false, error: "codigo_vencido" };
  if (pending.code !== code.trim())
    return { ok: false, error: "codigo_incorrecto" };
  return { ok: true, value: openSession(db, pending.userId, ctx) };
}

export function logout(db: Database, ctx: MutationContext): Database {
  if (!db.session) return db;
  const actor = db.session.userId;
  return appendAudit(
    { ...db, session: null },
    { actorUserId: actor, action: "sesion.cerrada", detail: "" },
    ctx,
  );
}

export function getActiveSession(db: Database, now: Date): Session | null {
  if (!db.session) return null;
  return new Date(db.session.expiresAt) > now ? db.session : null;
}

export function getSessionUser(db: Database, now: Date): User | null {
  const session = getActiveSession(db, now);
  return session
    ? (db.users.find((user) => user.id === session.userId) ?? null)
    : null;
}
