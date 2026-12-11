"use client";

// Casos de uso de F1 que conectan la UI con el dominio puro y el almacenamiento simulado.

import type { Role, User } from "@/shared/domain/types";
import { hashPassword, verifyPassword } from "@/shared/security/password";
import {
  createMutationContext,
  getDatabase,
  updateDatabase,
} from "@/shared/storage/store";
import {
  confirmSecondFactor,
  logout,
  prepareLogin,
  recordLoginFailure,
  recordLoginSuccess,
  registerAccount,
  resendVerification,
  verifyEmail,
} from "./domain";

export type ActionResult<T = void> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: string; readonly until?: string };

export interface RegisterForm {
  readonly role: Role;
  readonly email: string;
  readonly firstNames: string;
  readonly lastNames: string;
  readonly password: string;
  readonly hasAcceptedTerms: boolean;
}

export async function registerUser(
  form: RegisterForm,
): Promise<ActionResult<{ email: string }>> {
  const passwordHash = await hashPassword(form.password);
  const result = registerAccount(
    getDatabase(),
    { ...form, passwordHash },
    createMutationContext(),
  );
  if (!result.ok) return result;
  const db = updateDatabase(() => result.value.db);
  const user = db.users.find((item) => item.id === result.value.userId);
  return { ok: true, value: { email: user?.email ?? form.email } };
}

export function confirmEmail(token: string): ActionResult<{ email: string }> {
  const result = verifyEmail(getDatabase(), token, createMutationContext());
  if (!result.ok) return result;
  const db = updateDatabase(() => result.value);
  const userId = db.emailVerifications.find(
    (item) => item.token === token,
  )?.userId;
  const email = db.users.find((user) => user.id === userId)?.email ?? "";
  return { ok: true, value: { email } };
}

export function resendEmail(email: string): ActionResult {
  const result = resendVerification(
    getDatabase(),
    email,
    createMutationContext(),
  );
  if (!result.ok) return result;
  updateDatabase(() => result.value.db);
  return { ok: true, value: undefined };
}

export type LoginOutcome =
  | { readonly kind: "signed_in"; readonly user: User }
  | { readonly kind: "needs_code"; readonly code: string };

export async function signIn(
  email: string,
  password: string,
): Promise<ActionResult<LoginOutcome>> {
  const prepared = prepareLogin(getDatabase(), email, new Date());
  if (!prepared.ok) return prepared;

  const user = prepared.value;
  const isValid = await verifyPassword(password, user.passwordHash);
  if (!isValid) {
    const db = updateDatabase((current) =>
      recordLoginFailure(current, user.id, createMutationContext()),
    );
    const lockedUntil = db.users.find(
      (item) => item.id === user.id,
    )?.lockedUntil;
    return lockedUntil && new Date(lockedUntil) > new Date()
      ? { ok: false, error: "cuenta_bloqueada", until: lockedUntil }
      : { ok: false, error: "credenciales" };
  }

  const success = recordLoginSuccess(getDatabase(), user.id, createMutationContext());
  const db = updateDatabase(() => success.db);
  const outcome: LoginOutcome = success.needsSecondFactor
    ? { kind: "needs_code", code: db.pendingSecondFactor?.code ?? "" }
    : { kind: "signed_in", user };
  return { ok: true, value: outcome };
}

export function submitSecondFactor(code: string): ActionResult<User> {
  const result = confirmSecondFactor(
    getDatabase(),
    code,
    createMutationContext(),
  );
  if (!result.ok) return result;
  const db = updateDatabase(() => result.value);
  const user = db.users.find((item) => item.id === db.session?.userId);
  return user
    ? { ok: true, value: user }
    : { ok: false, error: "codigo_vencido" };
}

export function signOut(): void {
  updateDatabase((db) => logout(db, createMutationContext()));
}
