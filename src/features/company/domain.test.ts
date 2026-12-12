import { describe, expect, it } from "vitest";
import type { User } from "@/shared/domain/types";
import {
  createEmptyDatabase,
  type Database,
  type MutationContext,
} from "@/shared/storage/database";
import {
  canEditCompany,
  decideCompany,
  startCompanyReview,
  submitCompany,
  type CompanyInput,
} from "./domain";

const NOW = new Date("2026-12-11T15:00:00Z");

function ctx(): MutationContext {
  let counter = 0;
  return { now: NOW, newId: () => `id-${++counter}` };
}

function user(id: string, role: User["role"]): User {
  return {
    id,
    role,
    email: `${id}@demo.ec`,
    firstNames: "Prueba",
    lastNames: "Ficticia",
    passwordHash: "x",
    status: "activa",
    createdAt: NOW.toISOString(),
    failedLoginAttempts: 0,
    lockedUntil: null,
  };
}

const DOC = { name: "doc.pdf", sizeBytes: 1000, uploadedAt: NOW.toISOString() };

const INPUT: CompanyInput = {
  organizationType: "pyme",
  ruc: "1391234567001",
  legalName: "Mariscos del Pacífico S.A.",
  tradeName: "Mariscos del Pacífico",
  sectors: ["Pesca y acuacultura"],
  size: "pequena",
  employees: 20,
  foundedYear: 2015,
  description: "Empresa ficticia de procesamiento de productos del mar.",
  website: "https://mariscos.example.ec",
  province: "Manabí",
  canton: "Manta",
  address: "Av. 4 de Noviembre y calle 12",
  phone: "052611222",
  institutionalEmail: "contacto@mariscos.example.ec",
  legalRepresentative: {
    documentNumber: "1311234569",
    fullName: "Rosa Mendoza",
    position: "Gerente general",
    email: "rosa@mariscos.example.ec",
    mobile: "0991234567",
  },
  documents: { ruc: DOC, appointment: DOC, representativeId: DOC },
  hasAcceptedAuthorization: true,
};

function baseDb(): Database {
  return {
    ...createEmptyDatabase(),
    users: [user("emp", "empresa"), user("emp2", "empresa"), user("adm", "admin"), user("cand", "candidato")],
  };
}

function submitted(): { db: Database; companyId: string } {
  const result = submitCompany(baseDb(), "emp", INPUT, ctx());
  if (!result.ok) throw new Error(result.error);
  return { db: result.value.db, companyId: result.value.company.id };
}

describe("submitCompany", () => {
  it("crea la empresa en estado pendiente con fecha de envío, consentimiento y bitácora", () => {
    const { db } = submitted();
    expect(db.companies).toHaveLength(1);
    expect(db.companies[0]).toMatchObject({ status: "pendiente", submittedAt: NOW.toISOString(), ownerUserId: "emp" });
    expect(db.consents.at(-1)?.type).toBe("tratamiento_datos");
    expect(db.audit.at(-1)?.action).toBe("empresa.registrada");
  });

  it("exige la autorización de datos sin premarcar", () => {
    const result = submitCompany(baseDb(), "emp", { ...INPUT, hasAcceptedAuthorization: false }, ctx());
    expect(result).toMatchObject({ ok: false, error: "autorizacion_no_aceptada" });
  });

  it("solo una cuenta de empresa activa puede registrar", () => {
    expect(submitCompany(baseDb(), "cand", INPUT, ctx())).toMatchObject({ ok: false, error: "no_autorizada" });
    expect(submitCompany(baseDb(), "nadie", INPUT, ctx())).toMatchObject({ ok: false, error: "no_autorizada" });
  });

  it("rechaza un RUC que ya pertenece a otra empresa", () => {
    const { db } = submitted();
    expect(submitCompany(db, "emp2", INPUT, ctx())).toMatchObject({ ok: false, error: "ruc_registrado" });
  });

  it("no permite editar una empresa ya enviada, salvo observada", () => {
    const { db } = submitted();
    expect(submitCompany(db, "emp", INPUT, ctx())).toMatchObject({ ok: false, error: "no_editable" });
    expect(canEditCompany(undefined)).toBe(true);
    expect(canEditCompany(db.companies[0])).toBe(false);
  });
});

describe("revisión de la administración", () => {
  it("pasa de pendiente a en revisión y luego aprueba", () => {
    const { db, companyId } = submitted();
    const started = startCompanyReview(db, companyId, "adm", ctx());
    if (!started.ok) throw new Error(started.error);
    const decided = decideCompany(started.value, { companyId, decision: "aprobada", reason: "" }, "adm", ctx());
    if (!decided.ok) throw new Error(decided.error);
    expect(decided.value.companies[0]?.status).toBe("aprobada");
    expect(decided.value.companies[0]?.reviews.at(-1)?.reviewerId).toBe("adm");
  });

  it("no deja decidir sin iniciar la revisión (pendiente no pasa a aprobada)", () => {
    const { db, companyId } = submitted();
    expect(decideCompany(db, { companyId, decision: "aprobada", reason: "" }, "adm", ctx())).toMatchObject({
      ok: false,
      error: "transicion_invalida",
    });
  });

  it("observar o rechazar exige un motivo de al menos 10 caracteres", () => {
    const { db, companyId } = submitted();
    const started = startCompanyReview(db, companyId, "adm", ctx());
    if (!started.ok) throw new Error(started.error);
    expect(decideCompany(started.value, { companyId, decision: "observada", reason: "corta" }, "adm", ctx())).toMatchObject({
      ok: false,
      error: "motivo_requerido",
    });
    const rejected = decideCompany(started.value, { companyId, decision: "rechazada", reason: "El RUC no coincide con el SRI." }, "adm", ctx());
    expect(rejected).toMatchObject({ ok: true });
  });

  it("solo la administración puede revisar", () => {
    const { db, companyId } = submitted();
    expect(startCompanyReview(db, companyId, "emp", ctx())).toMatchObject({ ok: false, error: "no_autorizada" });
    expect(decideCompany(db, { companyId, decision: "rechazada", reason: "Motivo suficiente" }, "emp", ctx())).toMatchObject({
      ok: false,
      error: "no_autorizada",
    });
  });

  it("una observada se corrige y reenvía: vuelve a en revisión conservando el historial", () => {
    const { db, companyId } = submitted();
    const started = startCompanyReview(db, companyId, "adm", ctx());
    if (!started.ok) throw new Error(started.error);
    const observed = decideCompany(started.value, { companyId, decision: "observada", reason: "Falta el nombramiento vigente." }, "adm", ctx());
    if (!observed.ok) throw new Error(observed.error);
    expect(canEditCompany(observed.value.companies[0])).toBe(true);
    const resent = submitCompany(observed.value, "emp", { ...INPUT, description: "Descripción corregida de la empresa ficticia." }, ctx());
    if (!resent.ok) throw new Error(resent.error);
    expect(resent.value.company.status).toBe("en_revision");
    expect(resent.value.company.id).toBe(companyId);
    expect(resent.value.company.reviews).toHaveLength(1);
    expect(resent.value.db.companies).toHaveLength(1);
  });
});
