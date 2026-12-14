import { describe, expect, it } from "vitest";
import { addBusinessHours } from "@/shared/domain/business-hours";
import type { CandidateCertificate, User } from "@/shared/domain/types";
import type { Database, MutationContext } from "@/shared/storage/database";
import { createSeedDatabase } from "@/shared/storage/seed";
import {
  CERTIFICATE_REVIEW_HOURS,
  MAX_CERTIFICATES,
  addCertificate,
  certificateFileError,
  removeCertificate,
  reviewCertificate,
  verificationDeadline,
} from "./certificates";
import { computeProfileCompletion } from "./domain";

const MB = 1024 * 1024;
// Lunes 14/12/2026 a las 10:00 de Ecuador (15:00Z): el plazo de 48 horas laborables vence el martes 22/12 a las 10:00.
const MONDAY = new Date("2026-12-14T15:00:00.000Z");
const VALENTINA = "u-cand-1";
const JORGE = "u-cand-2";

const PDF = { name: "curso-react.pdf", type: "application/pdf", size: 180_000 };
const PNG = { name: "diploma.png", type: "image/png", size: 1.5 * MB };
const JPG = { name: "certificado.jpg", type: "image/jpeg", size: 900_000 };

function ctx(now: Date = MONDAY): MutationContext {
  let counter = 0;
  return { now, newId: () => `id-${++counter}` };
}

function certificatesOf(db: Database, userId = VALENTINA): readonly CandidateCertificate[] {
  return db.candidates.find((item) => item.userId === userId)?.certificates ?? [];
}

function withUser(db: Database, user: Partial<User> & Pick<User, "id" | "role">): Database {
  const base = db.users.find((item) => item.id === VALENTINA) as User;
  return { ...db, users: [...db.users, { ...base, email: `${user.id}@demo.ec`, ...user }] };
}

function upload(db: Database, file: { name: string; type: string; size: number }, userId = VALENTINA) {
  return addCertificate(db, { userId, file }, ctx());
}

describe("certificateFileError (PDF de 5 MB o imagen JPG/PNG de 2 MB)", () => {
  it("acepta PDF, JPG y PNG dentro del tamaño", () => {
    expect(certificateFileError(PDF)).toBeNull();
    expect(certificateFileError(JPG)).toBeNull();
    expect(certificateFileError(PNG)).toBeNull();
    expect(certificateFileError({ name: "titulo.PDF", type: "", size: 5 * MB })).toBeNull();
  });

  it("explica el tamaño máximo de cada formato", () => {
    expect(certificateFileError({ ...PDF, size: 6 * MB })).toBe("El PDF pesa 6 MB; el máximo es 5 MB.");
    expect(certificateFileError({ ...PNG, size: 2.5 * MB })).toBe("La imagen pesa 2,5 MB; el máximo es 2 MB.");
  });

  it("rechaza un archivo vacío con su propio mensaje", () => {
    expect(certificateFileError({ ...PDF, size: 0 })).toBe("El archivo está vacío. Elige otro.");
    expect(certificateFileError({ ...JPG, size: 0 })).toBe("El archivo está vacío. Elige otro.");
  });

  it("exige que la extensión y el tipo del archivo coincidan", () => {
    const message = "La extensión del archivo no coincide con su formato. Guárdalo de nuevo como PDF, JPG o PNG.";
    // Una imagen renombrada a .pdf no recibe el límite de 5 MB de los PDF.
    expect(certificateFileError({ name: "foto.pdf", type: "image/png", size: 4 * MB })).toBe(message);
    expect(certificateFileError({ name: "titulo.png", type: "application/pdf", size: 1000 })).toBe(message);
    expect(certificateFileError({ name: "diploma.jpg", type: "image/png", size: 1000 })).toBe(message);
  });

  it("valida un File real del navegador, cuyos datos vienen de getters y no se copian con «...»", () => {
    const bigPng = new File([new Uint8Array(3 * MB)], "foto.png", { type: "image/png" });
    expect(certificateFileError(bigPng)).toBe("La imagen pesa 3 MB; el máximo es 2 MB.");
    expect(certificateFileError(new File([], "vacio.pdf", { type: "application/pdf" }))).toBe("El archivo está vacío. Elige otro.");
  });

  it("confía en la extensión solo cuando el navegador no informa el tipo", () => {
    expect(certificateFileError({ name: "diploma.PNG", type: "", size: 1000 })).toBeNull();
    expect(certificateFileError({ name: "foto.jpeg", type: "", size: 1000 })).toBeNull();
    expect(certificateFileError({ name: "foto.png", type: "", size: 3 * MB })).toBe("La imagen pesa 3 MB; el máximo es 2 MB.");
    expect(certificateFileError({ name: "certificado", type: "application/pdf", size: 1000 })).toBe(
      "Sube el certificado en PDF, JPG o PNG.",
    );
  });

  it("pide PDF, JPG o PNG para cualquier otro formato", () => {
    const message = "Sube el certificado en PDF, JPG o PNG.";
    expect(certificateFileError({ name: "animacion.gif", type: "image/gif", size: 40_000 })).toBe(message);
    expect(
      certificateFileError({
        name: "certificado.docx",
        type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        size: 40_000,
      }),
    ).toBe(message);
  });
});

describe("addCertificate", () => {
  it("guarda solo los datos del archivo, en verificación y con plazo de 48 horas laborables", () => {
    const db = createSeedDatabase();
    const result = upload(db, PDF);
    if (!result.ok) throw new Error(result.error);

    expect(certificatesOf(db)).toHaveLength(1);
    const added = certificatesOf(result.value).at(-1);
    expect(added).toEqual({
      id: "id-1",
      name: "curso-react.pdf",
      sizeBytes: 180_000,
      uploadedAt: MONDAY.toISOString(),
      mimeType: "application/pdf",
      verification: { status: "en_verificacion", dueAt: "2026-12-22T15:00:00.000Z" },
    });
    expect(CERTIFICATE_REVIEW_HOURS).toBe(48);
    expect(result.value.audit.at(-1)).toMatchObject({
      action: "certificado.subido",
      actorUserId: VALENTINA,
      detail: "curso-react.pdf",
    });
  });

  it("cuenta el plazo desde la próxima apertura si se sube en fin de semana", () => {
    const saturday = new Date("2026-12-19T16:00:00.000Z");
    const result = addCertificate(createSeedDatabase(), { userId: VALENTINA, file: JPG }, ctx(saturday));
    if (!result.ok) throw new Error(result.error);
    expect(certificatesOf(result.value).at(-1)?.verification.dueAt).toBe(
      addBusinessHours(saturday, CERTIFICATE_REVIEW_HOURS).toISOString(),
    );
  });

  it("guarda el tipo según la extensión cuando el navegador no lo informa", () => {
    const pdf = upload(createSeedDatabase(), { name: "titulo.pdf", type: "", size: 1000 });
    if (!pdf.ok) throw new Error(pdf.error);
    expect(certificatesOf(pdf.value).at(-1)?.mimeType).toBe("application/pdf");
    const jpg = upload(createSeedDatabase(), { name: "diploma.JPEG", type: "", size: 1000 });
    if (!jpg.ok) throw new Error(jpg.error);
    expect(certificatesOf(jpg.value).at(-1)?.mimeType).toBe("image/jpeg");
  });

  it("no cambia el porcentaje de avance del perfil", () => {
    const db = createSeedDatabase();
    const result = upload(db, PNG);
    if (!result.ok) throw new Error(result.error);
    expect(computeProfileCompletion(result.value, VALENTINA, MONDAY)).toEqual(computeProfileCompletion(db, VALENTINA, MONDAY));
  });

  it.each([
    ["un PDF de más de 5 MB", { ...PDF, size: 5 * MB + 1 }],
    ["una imagen de más de 2 MB", { ...PNG, size: 2 * MB + 1 }],
    ["un GIF", { name: "animacion.gif", type: "image/gif", size: 1000 }],
    ["un documento de Word", { name: "certificado.docx", type: "application/msword", size: 1000 }],
    ["una imagen renombrada a .pdf", { name: "foto.pdf", type: "image/png", size: 4 * MB }],
    ["un PDF renombrado a .png", { name: "titulo.png", type: "application/pdf", size: 1000 }],
    ["un archivo vacío", { ...PDF, size: 0 }],
  ])("rechaza %s sin cambiar la base", (_, file) => {
    expect(upload(createSeedDatabase(), file)).toEqual({ ok: false, error: "archivo_invalido" });
  });

  it(`admite hasta ${MAX_CERTIFICATES} certificados por persona`, () => {
    let db = createSeedDatabase();
    for (let index = certificatesOf(db).length; index < MAX_CERTIFICATES; index += 1) {
      const result = upload(db, { ...PDF, name: `curso-${index}.pdf` });
      if (!result.ok) throw new Error(result.error);
      db = result.value;
    }
    expect(certificatesOf(db)).toHaveLength(MAX_CERTIFICATES);
    expect(upload(db, PDF)).toEqual({ ok: false, error: "limite_certificados" });
  });

  it("exige una cuenta de candidato activa", () => {
    const db = withUser(withUser(createSeedDatabase(), { id: "pend", role: "candidato", status: "pendiente_verificacion" }), {
      id: "emp",
      role: "empresa",
    });
    expect(upload(db, PDF, "emp")).toEqual({ ok: false, error: "no_autorizada" });
    expect(upload(db, PDF, "pend")).toEqual({ ok: false, error: "no_autorizada" });
    expect(upload(db, PDF, "nadie")).toEqual({ ok: false, error: "no_autorizada" });
  });

  it("exige que el candidato ya tenga perfil", () => {
    const db = withUser(createSeedDatabase(), { id: "nuevo", role: "candidato" });
    expect(upload(db, PDF, "nuevo")).toEqual({ ok: false, error: "perfil_inexistente" });
  });
});

describe("removeCertificate", () => {
  it("quita solo el certificado indicado y deja registro en la bitácora", () => {
    const added = upload(createSeedDatabase(), PDF);
    if (!added.ok) throw new Error(added.error);
    const result = removeCertificate(added.value, { userId: VALENTINA, certificateId: "cert-1" }, ctx());
    if (!result.ok) throw new Error(result.error);

    expect(certificatesOf(added.value).map((item) => item.id)).toEqual(["cert-1", "id-1"]);
    expect(certificatesOf(result.value).map((item) => item.id)).toEqual(["id-1"]);
    expect(result.value.audit.at(-1)).toMatchObject({
      action: "certificado.quitado",
      actorUserId: VALENTINA,
      detail: "titulo-ingenieria-software.pdf",
    });
  });

  it("no toca el certificado de otra persona", () => {
    const db = createSeedDatabase();
    expect(removeCertificate(db, { userId: JORGE, certificateId: "cert-1" }, ctx())).toEqual({
      ok: false,
      error: "certificado_inexistente",
    });
    expect(certificatesOf(db)).toHaveLength(1);
  });

  it("exige una cuenta de candidato activa con perfil", () => {
    const db = withUser(withUser(createSeedDatabase(), { id: "emp", role: "empresa" }), { id: "nuevo", role: "candidato" });
    expect(removeCertificate(db, { userId: "emp", certificateId: "cert-1" }, ctx())).toEqual({ ok: false, error: "no_autorizada" });
    expect(removeCertificate(db, { userId: "nuevo", certificateId: "cert-1" }, ctx())).toEqual({
      ok: false,
      error: "perfil_inexistente",
    });
  });
});

describe("verificationDeadline (plazo de la fase 4 del SOP)", () => {
  const pending = (dueAt: string): CandidateCertificate => ({
    id: "c",
    name: "curso.pdf",
    sizeBytes: 1000,
    uploadedAt: "2026-12-14T15:00:00.000Z",
    mimeType: "application/pdf",
    verification: { status: "en_verificacion", dueAt },
  });
  const DUE = "2026-12-22T15:00:00.000Z";

  it("mientras corre el plazo, dice hasta cuándo hay respuesta", () => {
    expect(verificationDeadline(pending(DUE), new Date("2026-12-22T14:59:00Z"))).toEqual({ dueAt: DUE, isOverdue: false });
    expect(verificationDeadline(pending(DUE), new Date(DUE))).toEqual({ dueAt: DUE, isOverdue: false });
  });

  it("después del plazo, sin respuesta, lo marca como vencido", () => {
    expect(verificationDeadline(pending(DUE), new Date("2026-12-22T15:00:01Z"))).toEqual({ dueAt: DUE, isOverdue: true });
  });

  it("no hay plazo que mostrar si el certificado ya se verificó u observó", () => {
    const resolved = (status: "verificado" | "observado") => ({ ...pending(DUE), verification: { status, dueAt: DUE } });
    expect(verificationDeadline(resolved("verificado"), new Date("2027-01-10T00:00:00Z"))).toBeNull();
    expect(verificationDeadline(resolved("observado"), new Date("2026-12-15T00:00:00Z"))).toBeNull();
  });
});

describe("reviewCertificate (fase 4 del SOP: la Unidad verifica u observa)", () => {
  const ADMIN = "u-admin-1";
  const REASON = "El nombre del certificado no coincide con la cédula registrada.";

  function pendingCertificate() {
    const result = upload(createSeedDatabase(), PDF);
    if (!result.ok) throw new Error(result.error);
    const certificate = certificatesOf(result.value).find((item) => item.name === PDF.name);
    if (!certificate) throw new Error("certificado no creado");
    return { db: result.value, certificateId: certificate.id };
  }

  function review(
    db: Database,
    certificateId: string,
    overrides: Partial<Parameters<typeof reviewCertificate>[1]> = {},
  ) {
    return reviewCertificate(
      db,
      { reviewerUserId: ADMIN, candidateUserId: VALENTINA, certificateId, decision: "verificado", note: "", ...overrides },
      ctx(),
    );
  }

  it("una administradora activa lo verifica y queda en la bitácora con el archivo y la persona", () => {
    const { db, certificateId } = pendingCertificate();
    const result = review(db, certificateId);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(certificatesOf(result.value).find((item) => item.id === certificateId)?.verification.status).toBe("verificado");
    const entry = result.value.audit.at(-1);
    expect(entry).toMatchObject({ actorUserId: ADMIN, action: "certificado.verificado" });
    expect(entry?.detail).toContain(PDF.name);
    expect(entry?.detail).toContain("Valentina Alejandra Zambrano Mendoza");
  });

  it("al observarlo guarda el motivo para la candidata y también en la bitácora", () => {
    const { db, certificateId } = pendingCertificate();
    const result = review(db, certificateId, { decision: "observado", note: `  ${REASON}  ` });
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const verification = certificatesOf(result.value).find((item) => item.id === certificateId)?.verification;
    expect(verification).toMatchObject({ status: "observado", note: REASON });
    expect(result.value.audit.at(-1)?.detail).toContain(REASON);
  });

  it("exige un motivo útil para observar y no cambia nada si falta", () => {
    const { db, certificateId } = pendingCertificate();
    expect(review(db, certificateId, { decision: "observado", note: "corto" })).toEqual({
      ok: false,
      error: "observacion_invalida",
    });
  });

  it("solo una administradora activa puede resolver", () => {
    const { db, certificateId } = pendingCertificate();
    expect(review(db, certificateId, { reviewerUserId: VALENTINA })).toEqual({ ok: false, error: "no_autorizada" });
    expect(review(db, certificateId, { reviewerUserId: "u-emp-1" })).toEqual({ ok: false, error: "no_autorizada" });
    const withInactiveAdmin = withUser(db, { id: "u-admin-2", role: "admin", status: "suspendida" });
    expect(review(withInactiveAdmin, certificateId, { reviewerUserId: "u-admin-2" })).toEqual({
      ok: false,
      error: "no_autorizada",
    });
  });

  it("no resuelve dos veces ni certificados de otra persona", () => {
    const { db, certificateId } = pendingCertificate();
    const first = review(db, certificateId);
    if (!first.ok) throw new Error(first.error);
    expect(review(first.value, certificateId, { decision: "observado", note: REASON })).toEqual({
      ok: false,
      error: "certificado_resuelto",
    });
    expect(review(db, certificateId, { candidateUserId: JORGE })).toEqual({ ok: false, error: "certificado_inexistente" });
  });
});
