"use client";

// Casos de uso de F2 que conectan la UI con el dominio puro y el almacenamiento simulado.

import type { ActionResult } from "@/features/auth/actions";
import type { Id } from "@/shared/domain/types";
import {
  createMutationContext,
  getDatabase,
  updateDatabase,
} from "@/shared/storage/store";
import {
  decideCompany,
  startCompanyReview,
  submitCompany,
  type CompanyInput,
  type ReviewDecision,
} from "./domain";

export function sendCompany(ownerUserId: Id, input: CompanyInput): ActionResult {
  const result = submitCompany(getDatabase(), ownerUserId, input, createMutationContext());
  if (!result.ok) return result;
  updateDatabase(() => result.value.db);
  return { ok: true, value: undefined };
}

export function beginCompanyReview(companyId: Id, adminUserId: Id): ActionResult {
  const result = startCompanyReview(getDatabase(), companyId, adminUserId, createMutationContext());
  if (!result.ok) return result;
  updateDatabase(() => result.value);
  return { ok: true, value: undefined };
}

export function resolveCompany(
  companyId: Id,
  decision: ReviewDecision,
  reason: string,
  adminUserId: Id,
): ActionResult {
  const result = decideCompany(getDatabase(), { companyId, decision, reason }, adminUserId, createMutationContext());
  if (!result.ok) return result;
  updateDatabase(() => result.value);
  return { ok: true, value: undefined };
}

const MESSAGES: Readonly<Record<string, string>> = {
  no_autorizada: "Tu cuenta no puede realizar esta acción. Ingresa de nuevo con el rol correcto.",
  autorizacion_no_aceptada: "Para enviar el registro debes aceptar la autorización de tratamiento de datos.",
  ruc_registrado: "Ya existe una empresa registrada con ese RUC. Revisa el número o escribe a la Unidad de Empleabilidad.",
  no_editable: "Tu registro ya fue enviado y no se puede editar mientras se revisa.",
  empresa_inexistente: "No encontramos la empresa. Actualiza la página e inténtalo de nuevo.",
  transicion_invalida: "Esa decisión no se puede aplicar al estado actual de la empresa.",
  motivo_requerido: "Escribe un motivo de al menos 10 caracteres para que la empresa sepa qué corregir.",
};

export function companyMessage(code: string): string {
  return MESSAGES[code] ?? "No se pudo completar la acción. Inténtalo de nuevo.";
}
