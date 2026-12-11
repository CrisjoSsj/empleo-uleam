"use client";

// Casos de uso que conectan la UI de postulación con el dominio puro y el almacenamiento simulado.

import type { Result } from "@/shared/domain/result";
import type { Id } from "@/shared/domain/types";
import type { Database } from "@/shared/storage/database";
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
  const result = withdrawApplication(
    getDatabase(),
    { applicationId, candidateUserId },
    createMutationContext(),
  );
  if (!result.ok) return result;
  const saved = save(result.value);
  return saved.ok ? { ok: true, value: null } : saved;
}
