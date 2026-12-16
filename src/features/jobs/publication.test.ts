import { describe, expect, it } from "vitest";
import { createSeedDatabase } from "@/shared/storage/seed";
import { isJobOpen } from "./labels";
import { decideJob, manageJob, saveJob, type JobInput } from "./publication";

const input: JobInput = {
  title: "Analista de soporte de demostración",
  area: "Tecnología",
  kind: "empleo",
  openings: "2",
  description: "Apoyar al equipo ficticio con la atención y el registro de incidencias.",
  careers: ["Ingeniería de Software"],
  minEducation: "Último nivel",
  minExperience: "Sin experiencia",
  skills: [{ skill: "JavaScript", level: "basico", isMandatory: false }],
  mode: "hibrido",
  canton: "Manta",
  contractType: "Plazo fijo",
  schedule: "Tiempo completo",
  salaryMin: "482.00",
  salaryMax: "650.25",
  isSalaryHidden: false,
  opensOn: "15/12/2026",
  closesOn: "20/12/2026",
  confirmsPublication: true,
};

function fixture() {
  const db = createSeedDatabase();
  const owner = db.companies.find((company) => company.status === "aprobada")!.ownerUserId;
  const pending = db.companies.find((company) => company.status === "pendiente")!.ownerUserId;
  const admin = db.users.find((user) => user.role === "admin")!.id;
  let counter = 0;
  const ctx = { now: new Date("2026-12-13T15:00:00Z"), newId: () => `test-job-${++counter}` };
  return { db, owner, pending, admin, ctx };
}

describe("publicación y curaduría de vacantes", () => {
  it("rechaza operaciones de una empresa pendiente y de otro rol", () => {
    const { db, pending, admin, ctx } = fixture();
    expect(saveJob(db, { input, action: "enviar" }, pending, ctx)).toMatchObject({ ok: false });
    expect(saveJob(db, { input, action: "guardar" }, admin, ctx)).toMatchObject({ ok: false });
  });

  it("valida montos, fechas y texto en el dominio", () => {
    const { db, owner, ctx } = fixture();
    expect(saveJob(db, { input: { ...input, description: "<b>Datos</b>", salaryMin: "100", salaryMax: "650.001", closesOn: input.opensOn }, action: "enviar" }, owner, ctx)).toMatchObject({
      ok: false,
      error: { fields: { description: expect.stringContaining("etiquetas"), salaryMin: expect.stringContaining("SBU"), salaryMax: expect.stringContaining("2 decimales"), closesOn: expect.stringContaining("posterior") } },
    });
    expect(saveJob(db, { input: { ...input, confirmsPublication: false }, action: "enviar" }, owner, ctx)).toMatchObject({ ok: false, error: { fields: { confirmsPublication: expect.any(String) } } });
  });

  it("guarda el borrador, envía, permite corregir observaciones y publica solo desde la apertura", () => {
    const { db, owner, admin, ctx } = fixture();
    const draft = saveJob(db, { input, action: "guardar" }, owner, ctx);
    expect(draft).toMatchObject({ ok: true, value: { job: { status: "borrador" } } });
    if (!draft.ok) throw new Error("No se guardó el borrador");
    const jobId = draft.value.job.id;
    const submitted = saveJob(draft.value.db, { jobId, input, action: "enviar" }, owner, ctx);
    if (!submitted.ok) throw new Error("No se envió el borrador");
    expect(submitted.value.job).toMatchObject({ status: "en_revision", publicationConfirmation: { version: expect.any(String), at: ctx.now.toISOString() } });
    expect(decideJob(submitted.value.db, { jobId, decision: "observada", reason: "" }, admin, ctx)).toMatchObject({ ok: false, error: { fields: { reason: expect.any(String) } } });
    expect(decideJob(submitted.value.db, { jobId, decision: "publicada", reason: "Datos verificados" }, owner, ctx)).toMatchObject({ ok: false });
    const observed = decideJob(submitted.value.db, { jobId, decision: "observada", reason: "Detalla la jornada laboral" }, admin, ctx);
    if (!observed.ok) throw new Error("No se observó la vacante");
    expect(observed.value.job.reviews?.[0]).toMatchObject({ reason: "Detalla la jornada laboral", reviewerId: admin });
    const returned = saveJob(observed.value.db, { jobId, input: { ...input, schedule: "Horario rotativo" }, action: "enviar" }, owner, ctx);
    if (!returned.ok) throw new Error("No se reenvió la vacante");
    const published = decideJob(returned.value.db, { jobId, decision: "publicada", reason: "Jornada corregida y verificada" }, admin, ctx);
    if (!published.ok) throw new Error("No se publicó la vacante");
    expect(published.value.job.reviews).toHaveLength(2);
    expect(isJobOpen(published.value.job, ctx.now)).toBe(false);
    expect(isJobOpen(published.value.job, new Date("2026-12-15T05:00:00Z"))).toBe(true);
    expect(isJobOpen(published.value.job, new Date("2026-12-21T05:00:00Z"))).toBe(false);
    const paused = manageJob(published.value.db, jobId, "pausada", owner, ctx);
    if (!paused.ok) throw new Error("No se pausó la vacante");
    expect(manageJob(paused.value.db, jobId, "publicada", owner, ctx)).toMatchObject({ ok: true, value: { job: { status: "publicada" } } });
  });

  it("rechaza la vacante de forma definitiva y guarda el motivo", () => {
    const { db, owner, admin, ctx } = fixture();
    const submitted = saveJob(db, { input, action: "enviar" }, owner, ctx);
    if (!submitted.ok) throw new Error("No se envió la vacante");
    const jobId = submitted.value.job.id;
    const rejected = decideJob(submitted.value.db, { jobId, decision: "rechazada", reason: "La vacante está duplicada" }, admin, ctx);
    if (!rejected.ok) throw new Error("No se rechazó la vacante");
    expect(rejected.value.job).toMatchObject({ status: "rechazada", publishedAt: null, reviews: [{ reason: "La vacante está duplicada" }] });
    expect(saveJob(rejected.value.db, { jobId, input, action: "enviar" }, owner, ctx)).toMatchObject({ ok: false });
  });

  it("al cerrar una vacante resuelve las postulaciones abiertas y conserva las contrataciones", () => {
    const { db, ctx } = fixture();
    const application = db.applications.find((item) => item.status === "enviada")!;
    const job = db.jobs.find(({ id }) => application.jobId === id)!;
    const owner = db.companies.find(({ id }) => job.companyId === id)!.ownerUserId;
    const hire = { ...application, id: "contratacion-test", status: "contratada" as const };
    const result = manageJob({ ...db, applications: [...db.applications, hire] }, job.id, "cerrada", owner, ctx);
    if (!result.ok) throw new Error("No se cerró la vacante");
    expect(result.value.job.status).toBe("cerrada");
    expect(result.value.db.applications.find(({ id }) => id === application.id)).toMatchObject({
      status: "descartada", discardReason: "La vacante se cerró sin contratación",
      history: expect.arrayContaining([expect.objectContaining({ from: "enviada", to: "descartada", byUserId: owner })]),
    });
    expect(result.value.db.applications.find(({ id }) => id === hire.id)).toBe(hire);
  });
});
