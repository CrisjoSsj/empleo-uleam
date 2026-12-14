"use client";

import { getSessionUser } from "@/features/auth/domain";
import type { Id, JobDecision } from "@/shared/domain/types";
import { createMutationContext, getDatabase, StorageWriteError, updateDatabase } from "@/shared/storage/store";
import { decideJob, manageJob, saveJob, type JobCompanyAction, type JobInput, type JobResult, type JobSaveAction } from "./publication";

function runJobAction(action: (db: ReturnType<typeof getDatabase>, userId: Id, ctx: ReturnType<typeof createMutationContext>) => JobResult): JobResult {
  const db = getDatabase();
  const ctx = createMutationContext();
  const user = getSessionUser(db, ctx.now);
  if (!user) return { ok: false, error: { message: "Tu sesión terminó. Ingresa de nuevo para continuar." } };
  const result = action(db, user.id, ctx);
  if (!result.ok) return result;
  try {
    updateDatabase(() => result.value.db);
    return result;
  } catch (error) {
    if (error instanceof StorageWriteError) return { ok: false, error: { message: error.message } };
    throw error;
  }
}

export function saveJobPublication(input: JobInput, action: JobSaveAction, jobId?: Id) {
  return runJobAction((db, userId, ctx) => saveJob(db, { input, action, ...(jobId && { jobId }) }, userId, ctx));
}

export function reviewJobPublication(jobId: Id, decision: JobDecision, reason: string) {
  return runJobAction((db, userId, ctx) => decideJob(db, { jobId, decision, reason }, userId, ctx));
}

export function changeJobPublication(jobId: Id, status: JobCompanyAction) {
  return runJobAction((db, userId, ctx) => manageJob(db, jobId, status, userId, ctx));
}
