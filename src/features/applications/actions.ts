"use client";

// Casos de uso que conectan la UI de postulación y del ATS con el dominio puro y el almacenamiento simulado.

import type { Result } from "@/shared/domain/result";
import type { Id } from "@/shared/domain/types";
import type { Database, MutationContext } from "@/shared/storage/database";
import {
  createMutationContext,
  getDatabase,
  StorageWriteError,
  updateDatabase,
} from "@/shared/storage/store";
import {
  applyToJob,
  withdrawApplication,
  type ApplyError,
  type ApplyInput,
  type WithdrawError,
} from "./domain";
import {
  advanceApplication,
  confirmHire,
  discardApplication,
  hireCandidate,
  scheduleInterview,
  type AtsError,
  type HireInput,
  type SimpleStep,
} from "./ats";

export type StorageError = "almacenamiento";

function save(next: Database): Result<Database, StorageError> {
  try {
    return { ok: true, value: updateDatabase(() => next) };
  } catch (error) {
    if (error instanceof StorageWriteError)
      return { ok: false, error: "almacenamiento" };
    throw error;
  }
}

// Aplica una regla sobre la base actual y guarda el resultado solo si la regla lo acepta.
function run<E extends string>(
  rule: (db: Database, ctx: MutationContext) => Result<Database, E>,
): Result<null, E | StorageError> {
  const result = rule(getDatabase(), createMutationContext());
  if (!result.ok) return result;
  const saved = save(result.value);
  return saved.ok ? { ok: true, value: null } : saved;
}

export function submitApplication(
  input: ApplyInput,
): Result<Id, ApplyError | StorageError> {
  const result = applyToJob(getDatabase(), input, createMutationContext());
  if (!result.ok) return result;
  const saved = save(result.value.db);
  return saved.ok ? { ok: true, value: result.value.applicationId } : saved;
}

export function cancelApplication(
  applicationId: Id,
  candidateUserId: Id,
): Result<null, WithdrawError | StorageError> {
  return run((db, ctx) =>
    withdrawApplication(db, { applicationId, candidateUserId }, ctx),
  );
}

export function moveToStep(
  applicationId: Id,
  actorUserId: Id,
  to: SimpleStep,
): Result<null, AtsError | StorageError> {
  return run((db, ctx) =>
    advanceApplication(db, { applicationId, actorUserId, to }, ctx),
  );
}

export function bookInterview(input: {
  readonly applicationId: Id;
  readonly actorUserId: Id;
  readonly at: string;
  readonly mode: string;
  readonly place: string;
}): Result<null, AtsError | StorageError> {
  return run((db, ctx) => scheduleInterview(db, input, ctx));
}

export function rejectApplication(
  applicationId: Id,
  actorUserId: Id,
  reason: string,
): Result<null, AtsError | StorageError> {
  return run((db, ctx) =>
    discardApplication(db, { applicationId, actorUserId, reason }, ctx),
  );
}

export function registerHire(
  input: HireInput,
): Result<null, AtsError | StorageError> {
  return run((db, ctx) => hireCandidate(db, input, ctx));
}

export function acceptHire(
  applicationId: Id,
  candidateUserId: Id,
): Result<
  null,
  "postulacion_no_encontrada" | "contratacion_no_pendiente" | StorageError
> {
  return run((db, ctx) =>
    confirmHire(db, { applicationId, candidateUserId }, ctx),
  );
}
