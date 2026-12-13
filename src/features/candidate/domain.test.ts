import { describe, expect, it } from "vitest";
import type { ConsentRecord, SkillLevel, User } from "@/shared/domain/types";
import {
  createEmptyDatabase,
  type Database,
  type MutationContext,
} from "@/shared/storage/database";
import { createSeedDatabase } from "@/shared/storage/seed";
import {
  computeProfileCompletion,
  currentVisibilityConsent,
  grantProfileVisibility,
  missingApplicationSections,
  profileInputs,
  revokeProfileVisibility,
  saveProfileSection,
  type ExperienceInput,
  type ProfileInputs,
  type SectionChange,
} from "./domain";

const NOW = new Date("2026-12-13T15:00:00Z");

function ctx(): MutationContext {
  let counter = 0;
  return { now: NOW, newId: () => `id-${++counter}` };
}

function user(id: string, role: User["role"], status: User["status"] = "activa"): User {
  return {
    id,
    role,
    email: `${id}@demo.ec`,
    firstNames: "Prueba",
    lastNames: "Ficticia",
    passwordHash: "x",
    status,
    createdAt: NOW.toISOString(),
    failedLoginAttempts: 0,
    lockedUntil: null,
  };
}

function consent(
  id: string,
  userId: string,
  version: string,
  type: ConsentRecord["type"] = "perfil_visible",
  revokedAt: string | null = null,
): ConsentRecord {
  return { id, userId, type, version, grantedAt: "2026-11-20T12:00:00.000Z", ip: "IP simulada (prototipo)", revokedAt };
}

function baseDb(): Database {
  return {
    ...createEmptyDatabase(),
    users: [
      user("cand", "candidato"),
      user("cand2", "candidato"),
      user("pend", "candidato", "pendiente_verificacion"),
      user("emp", "empresa"),
    ],
  };
}

const EXPERIENCE: ExperienceInput = {
  organization: "Cooperativa Costa Azul (ficticia)",
  position: "Practicante de desarrollo web",
  kind: "Prácticas preprofesionales",
  startDate: "03/02/2025",
  endDate: "30/07/2025",
  isCurrent: false,
  achievements: "Migré el formulario de solicitudes a React.",
};

const INPUTS: ProfileInputs = {
  personal: {
    cedula: "1301234561",
    birthDate: "14/03/2001",
    mobile: "0998765432",
    province: "Manabí",
    canton: "Manta",
    summary: "Ingeniera de Software graduada de la ULEAM con prácticas en desarrollo web y soporte de sistemas.",
    portfolioUrl: "https://portafolio.example.ec",
  },
  formacion: {
    career: "Ingeniería de Software",
    academicStatus: "graduado",
    degreeTitle: "Ingeniera de Software",
    graduationDate: "28/08/2026",
    languages: [{ language: "Inglés", level: "B1" }],
  },
  competencias: {
    technicalSkills: [{ skill: "React", level: "intermedio" }],
    softSkills: ["Trabajo en equipo"],
  },
  experiencia: { hasNoExperience: false, experiences: [EXPERIENCE] },
  disponibilidad: { availability: "inmediata", desiredJobTypes: ["Tiempo completo"] },
};

const CHANGES: readonly SectionChange[] = [
  { section: "personal", input: INPUTS.personal },
  { section: "formacion", input: INPUTS.formacion },
  { section: "competencias", input: INPUTS.competencias },
  { section: "experiencia", input: INPUTS.experiencia },
  { section: "disponibilidad", input: INPUTS.disponibilidad },
];

function saveAll(db: Database, changes: readonly SectionChange[], userId = "cand"): Database {
  return changes.reduce((current, change) => {
    const result = saveProfileSection(current, userId, change, ctx());
    if (!result.ok) throw new Error(`${change.section}: ${result.error}`);
    return result.value;
  }, db);
}

function profileOf(db: Database, userId = "cand") {
  return db.candidates.find((item) => item.userId === userId);
}

describe("computeProfileCompletion", () => {
  it("sin perfil: 0 % y las cinco secciones pendientes", () => {
    const completion = computeProfileCompletion(baseDb(), "cand", NOW);
    expect(completion.percent).toBe(0);
    expect(completion.missing).toEqual(["personal", "formacion", "competencias", "experiencia", "disponibilidad"]);
    expect(completion.isVisible).toBe(false);
  });

  it("cada sección guardada suma 20 %", () => {
    const db = saveAll(baseDb(), CHANGES.slice(0, 2));
    const completion = computeProfileCompletion(db, "cand", NOW);
    expect(completion.percent).toBe(40);
    expect(completion.missing).toEqual(["competencias", "experiencia", "disponibilidad"]);
    expect(completion.isComplete).toBe(false);
  });

  it("perfil con las cinco secciones: 100 %, completo pero no visible sin autorización", () => {
    const db = saveAll(baseDb(), CHANGES);
    const completion = computeProfileCompletion(db, "cand", NOW);
    expect(completion).toMatchObject({ percent: 100, missing: [], isComplete: true, isVisible: false });
  });

  it("«Todavía no tengo experiencia» completa la sección sin experiencias", () => {
    const db = saveAll(baseDb(), [
      ...CHANGES.slice(0, 3),
      { section: "experiencia", input: { hasNoExperience: true, experiences: [EXPERIENCE] } },
    ]);
    expect(profileOf(db)?.experiences).toEqual([]);
    expect(computeProfileCompletion(db, "cand", NOW).missing).toEqual(["disponibilidad"]);
  });

  it("la semilla deja a la candidata de demostración al 80 %, sin disponibilidad", () => {
    const db = createSeedDatabase();
    const completion = computeProfileCompletion(db, "u-cand-1", NOW);
    expect(completion.percent).toBe(80);
    expect(completion.missing).toEqual(["disponibilidad"]);
    expect(computeProfileCompletion(db, "u-cand-2", NOW).percent).toBe(100);
  });
});

describe("missingApplicationSections (lo mínimo para postular)", () => {
  it("sin perfil faltan las cuatro secciones básicas; la disponibilidad no se exige", () => {
    expect(missingApplicationSections(baseDb(), "cand", NOW)).toEqual(["personal", "formacion", "competencias", "experiencia"]);
  });

  it("con solo los datos personales faltan formación, competencias y experiencia", () => {
    const db = saveAll(baseDb(), CHANGES.slice(0, 1));
    expect(missingApplicationSections(db, "cand", NOW)).toEqual(["formacion", "competencias", "experiencia"]);
  });

  it("con las cuatro secciones básicas no falta nada, aunque el perfil esté al 80 %", () => {
    const db = saveAll(baseDb(), CHANGES.slice(0, 4));
    expect(computeProfileCompletion(db, "cand", NOW).percent).toBe(80);
    expect(missingApplicationSections(db, "cand", NOW)).toEqual([]);
    expect(missingApplicationSections(createSeedDatabase(), "u-cand-1", NOW)).toEqual([]);
  });
});

describe("saveProfileSection", () => {
  it("crea el perfil de un candidato que no lo tenía, sin tocar la base original", () => {
    const db = baseDb();
    const result = saveProfileSection(db, "cand", CHANGES[0]!, ctx());
    if (!result.ok) throw new Error(result.error);
    expect(db.candidates).toHaveLength(0);
    expect(db.audit).toHaveLength(0);
    expect(result.value.candidates).toHaveLength(1);
    expect(profileOf(result.value)).toMatchObject({
      userId: "cand",
      cedula: "1301234561",
      portfolioUrl: "https://portafolio.example.ec",
      academicStatus: null,
      availability: null,
      updatedAt: NOW.toISOString(),
    });
    expect(result.value.audit.at(-1)).toMatchObject({ action: "perfil.creado", actorUserId: "cand", detail: "Datos personales" });
  });

  it("actualiza de forma inmutable y conserva las demás secciones", () => {
    const before = saveAll(baseDb(), CHANGES.slice(0, 3));
    const snapshot = profileOf(before);
    const result = saveProfileSection(
      before,
      "cand",
      { section: "personal", input: { ...INPUTS.personal, mobile: "0991112233", portfolioUrl: "  " } },
      ctx(),
    );
    if (!result.ok) throw new Error(result.error);
    expect(profileOf(before)).toBe(snapshot);
    expect(profileOf(before)?.mobile).toBe("0998765432");
    expect(profileOf(result.value)).toMatchObject({ mobile: "0991112233", portfolioUrl: null, career: "Ingeniería de Software" });
    expect(profileOf(result.value)?.technicalSkills).toEqual([{ skill: "React", level: "intermedio" }]);
    expect(result.value.audit.at(-1)?.action).toBe("perfil.actualizado");
  });

  it("guarda «Trabajo aquí actualmente» con fecha de fin vacía (null)", () => {
    const db = saveAll(baseDb(), [
      { section: "experiencia", input: { hasNoExperience: false, experiences: [{ ...EXPERIENCE, isCurrent: true, endDate: "fecha vieja" }] } },
    ]);
    expect(profileOf(db)?.experiences[0]?.endDate).toBeNull();
  });

  it("la fecha de graduación solo se guarda si la persona ya se graduó", () => {
    const db = saveAll(baseDb(), [
      { section: "formacion", input: { ...INPUTS.formacion, academicStatus: "estudiante_ultimo_nivel", degreeTitle: "", graduationDate: "" } },
    ]);
    expect(profileOf(db)).toMatchObject({ academicStatus: "estudiante_ultimo_nivel", graduationDate: null, degreeTitle: "" });
  });

  it.each<[string, SectionChange]>([
    ["cédula con dígito verificador incorrecto", { section: "personal", input: { ...INPUTS.personal, cedula: "1301234562" } }],
    ["celular que no empieza con 09", { section: "personal", input: { ...INPUTS.personal, mobile: "0812345678" } }],
    ["fecha de nacimiento inexistente", { section: "personal", input: { ...INPUTS.personal, birthDate: "31/02/2001" } }],
    ["fecha de nacimiento en el futuro", { section: "personal", input: { ...INPUTS.personal, birthDate: "01/01/2027" } }],
    ["menor de 15 años", { section: "personal", input: { ...INPUTS.personal, birthDate: "14/12/2011" } }],
    ["portafolio sin https", { section: "personal", input: { ...INPUTS.personal, portfolioUrl: "http://portafolio.example.ec" } }],
    ["cantón fuera del catálogo de Manabí", { section: "personal", input: { ...INPUTS.personal, canton: "Quito" } }],
    ["resumen demasiado corto", { section: "personal", input: { ...INPUTS.personal, summary: "Hola" } }],
    ["carrera que no es de la ULEAM", { section: "formacion", input: { ...INPUTS.formacion, career: "Astronomía" } }],
    ["graduado sin fecha de graduación", { section: "formacion", input: { ...INPUTS.formacion, graduationDate: "" } }],
    ["fecha de graduación en el futuro", { section: "formacion", input: { ...INPUTS.formacion, graduationDate: "28/08/2027" } }],
    ["el mismo idioma dos veces", { section: "formacion", input: { ...INPUTS.formacion, languages: [{ language: "Inglés", level: "B1" }, { language: "Inglés", level: "C1" }] } }],
    ["idioma con nivel fuera del catálogo", { section: "formacion", input: { ...INPUTS.formacion, languages: [{ language: "Inglés", level: "Experto" }] } }],
    ["sin competencias técnicas", { section: "competencias", input: { ...INPUTS.competencias, technicalSkills: [] } }],
    ["sin habilidades blandas", { section: "competencias", input: { ...INPUTS.competencias, softSkills: [] } }],
    ["competencia técnica con nivel fuera del catálogo", { section: "competencias", input: { ...INPUTS.competencias, technicalSkills: [{ skill: "React", level: "experto" as string as SkillLevel }] } }],
    ["competencia escrita como texto libre", { section: "competencias", input: { ...INPUTS.competencias, technicalSkills: [{ skill: "Programar", level: "avanzado" }] } }],
    ["rango de fechas incoherente", { section: "experiencia", input: { hasNoExperience: false, experiences: [{ ...EXPERIENCE, startDate: "01/08/2025", endDate: "30/07/2025" }] } }],
    ["experiencia que empieza en el futuro", { section: "experiencia", input: { hasNoExperience: false, experiences: [{ ...EXPERIENCE, startDate: "01/01/2027", isCurrent: true, endDate: "" }] } }],
    ["experiencia que termina en el futuro", { section: "experiencia", input: { hasNoExperience: false, experiences: [{ ...EXPERIENCE, endDate: "30/07/2027" }] } }],
    ["sin experiencias ni «Todavía no tengo experiencia»", { section: "experiencia", input: { hasNoExperience: false, experiences: [] } }],
    ["tipo de experiencia fuera del catálogo", { section: "experiencia", input: { hasNoExperience: false, experiences: [{ ...EXPERIENCE, kind: "Otro" }] } }],
    ["sin disponibilidad", { section: "disponibilidad", input: { ...INPUTS.disponibilidad, availability: "" } }],
    ["sin tipo de empleo deseado", { section: "disponibilidad", input: { ...INPUTS.disponibilidad, desiredJobTypes: [] } }],
  ])("rechaza %s y no cambia la base", (_, change) => {
    const db = baseDb();
    expect(saveProfileSection(db, "cand", change, ctx())).toEqual({ ok: false, error: "datos_invalidos" });
  });

  it("acepta como fecha de nacimiento el día en que la persona cumple 15 años", () => {
    const db = saveAll(baseDb(), [{ section: "personal", input: { ...INPUTS.personal, birthDate: "13/12/2011" } }]);
    expect(profileOf(db)?.birthDate).toBe("13/12/2011");
  });

  it("rechaza una cédula que ya usa otro candidato", () => {
    const db = saveAll(baseDb(), [CHANGES[0]!], "cand2");
    expect(saveProfileSection(db, "cand", CHANGES[0]!, ctx())).toEqual({ ok: false, error: "cedula_registrada" });
  });

  it("rechaza la cédula repetida aunque llegue con espacios alrededor", () => {
    const db = saveAll(baseDb(), [CHANGES[0]!], "cand2");
    const change: SectionChange = { section: "personal", input: { ...INPUTS.personal, cedula: "  1301234561 " } };
    expect(saveProfileSection(db, "cand", change, ctx())).toEqual({ ok: false, error: "cedula_registrada" });
  });

  it("solo un candidato con cuenta activa guarda su perfil", () => {
    const db = baseDb();
    expect(saveProfileSection(db, "emp", CHANGES[0]!, ctx())).toEqual({ ok: false, error: "no_autorizada" });
    expect(saveProfileSection(db, "pend", CHANGES[0]!, ctx())).toEqual({ ok: false, error: "no_autorizada" });
    expect(saveProfileSection(db, "nadie", CHANGES[0]!, ctx())).toEqual({ ok: false, error: "no_autorizada" });
  });
});

describe("profileInputs", () => {
  it("devuelve los datos guardados para retomar el formulario", () => {
    const db = saveAll(baseDb(), CHANGES);
    expect(profileInputs(profileOf(db))).toEqual(INPUTS);
  });

  it("sin perfil devuelve campos vacíos con Manabí como provincia", () => {
    const inputs = profileInputs(undefined);
    expect(inputs.personal).toMatchObject({ cedula: "", province: "Manabí", canton: "" });
    expect(inputs.experiencia).toEqual({ hasNoExperience: false, experiences: [] });
  });
});

describe("visibilidad del perfil (consentimiento perfil_visible)", () => {
  it("guarda la autorización con versión, fecha e IP simulada, y el perfil completo pasa a visible", () => {
    const db = saveAll(baseDb(), CHANGES);
    const result = grantProfileVisibility(db, "cand", ctx());
    if (!result.ok) throw new Error(result.error);
    expect(db.consents).toHaveLength(0);
    expect(currentVisibilityConsent(result.value, "cand")).toMatchObject({
      type: "perfil_visible",
      version: db.settings.privacyVersion,
      grantedAt: NOW.toISOString(),
      ip: "IP simulada (prototipo)",
      revokedAt: null,
    });
    expect(computeProfileCompletion(result.value, "cand", NOW).isVisible).toBe(true);
    expect(result.value.audit.at(-1)?.action).toBe("perfil.visibilidad_autorizada");
  });

  it("autorizar dos veces no duplica el registro", () => {
    const db = saveAll(baseDb(), CHANGES);
    const first = grantProfileVisibility(db, "cand", ctx());
    if (!first.ok) throw new Error(first.error);
    const second = grantProfileVisibility(first.value, "cand", ctx());
    if (!second.ok) throw new Error(second.error);
    expect(second.value).toBe(first.value);
  });

  it("un perfil incompleto con autorización sigue sin ser visible", () => {
    const db = saveAll(baseDb(), CHANGES.slice(0, 4));
    const result = grantProfileVisibility(db, "cand", ctx());
    if (!result.ok) throw new Error(result.error);
    expect(computeProfileCompletion(result.value, "cand", NOW)).toMatchObject({ percent: 80, isVisible: false });
  });

  it("retirar la autorización marca revokedAt y conserva el registro", () => {
    const granted = grantProfileVisibility(saveAll(baseDb(), CHANGES), "cand", ctx());
    if (!granted.ok) throw new Error(granted.error);
    const later = { now: new Date("2026-12-14T10:00:00Z"), newId: () => "id-revoke" };
    const revoked = revokeProfileVisibility(granted.value, "cand", later);
    if (!revoked.ok) throw new Error(revoked.error);
    expect(revoked.value.consents).toHaveLength(1);
    expect(revoked.value.consents[0]?.revokedAt).toBe("2026-12-14T10:00:00.000Z");
    expect(granted.value.consents[0]?.revokedAt).toBeNull();
    expect(currentVisibilityConsent(revoked.value, "cand")).toBeNull();
    expect(computeProfileCompletion(revoked.value, "cand", NOW).isVisible).toBe(false);
    expect(revoked.value.audit.at(-1)?.action).toBe("perfil.visibilidad_retirada");
  });

  it("volver a autorizar después de retirar crea un registro nuevo y conserva el retirado", () => {
    const granted = grantProfileVisibility(saveAll(baseDb(), CHANGES), "cand", ctx());
    if (!granted.ok) throw new Error(granted.error);
    const revoked = revokeProfileVisibility(granted.value, "cand", ctx());
    if (!revoked.ok) throw new Error(revoked.error);
    const later = { now: new Date("2026-12-20T09:00:00Z"), newId: () => "id-otra-vez" };
    const again = grantProfileVisibility(revoked.value, "cand", later);
    if (!again.ok) throw new Error(again.error);
    expect(again.value.consents).toHaveLength(2);
    expect(again.value.consents[0]?.revokedAt).not.toBeNull();
    expect(currentVisibilityConsent(again.value, "cand")).toMatchObject({
      id: "id-otra-vez",
      grantedAt: "2026-12-20T09:00:00.000Z",
      revokedAt: null,
    });
    expect(computeProfileCompletion(again.value, "cand", NOW).isVisible).toBe(true);
  });

  it("una autorización de otra versión de la política no cuenta: hay que volver a autorizar", () => {
    const granted = grantProfileVisibility(saveAll(baseDb(), CHANGES), "cand", ctx());
    if (!granted.ok) throw new Error(granted.error);
    const newPolicy: Database = { ...granted.value, settings: { ...granted.value.settings, privacyVersion: "2.0 (enero de 2027)" } };
    expect(currentVisibilityConsent(newPolicy, "cand")).toBeNull();
    expect(computeProfileCompletion(newPolicy, "cand", NOW)).toMatchObject({ isComplete: true, isVisible: false });
    expect(revokeProfileVisibility(newPolicy, "cand", ctx())).toEqual({ ok: false, error: "sin_autorizacion_vigente" });

    const regranted = grantProfileVisibility(newPolicy, "cand", ctx());
    if (!regranted.ok) throw new Error(regranted.error);
    expect(regranted.value.consents).toHaveLength(2);
    expect(currentVisibilityConsent(regranted.value, "cand")?.version).toBe("2.0 (enero de 2027)");
    expect(computeProfileCompletion(regranted.value, "cand", NOW).isVisible).toBe(true);
  });

  it("retirar cierra todas las autorizaciones de visibilidad abiertas de la persona, también las de versiones anteriores, y nada más", () => {
    const db = saveAll(baseDb(), CHANGES);
    const version = db.settings.privacyVersion;
    const withConsents: Database = {
      ...db,
      consents: [
        consent("c-old", "cand", "0.9 (noviembre de 2026)"),
        consent("c-closed", "cand", "0.8 (octubre de 2026)", "perfil_visible", "2026-11-01T00:00:00.000Z"),
        consent("c-privacy", "cand", version, "privacidad"),
        consent("c-current", "cand", version),
        consent("c-other-user", "cand2", version),
      ],
    };
    const later = { now: new Date("2026-12-14T10:00:00Z"), newId: () => "id-revoke" };
    const revoked = revokeProfileVisibility(withConsents, "cand", later);
    if (!revoked.ok) throw new Error(revoked.error);
    const revokedAt = (id: string) => revoked.value.consents.find((item) => item.id === id)?.revokedAt;
    expect(revokedAt("c-old")).toBe("2026-12-14T10:00:00.000Z");
    expect(revokedAt("c-current")).toBe("2026-12-14T10:00:00.000Z");
    expect(revokedAt("c-closed")).toBe("2026-11-01T00:00:00.000Z");
    expect(revokedAt("c-privacy")).toBeNull();
    expect(revokedAt("c-other-user")).toBeNull();
    expect(revoked.value.audit.at(-1)).toMatchObject({ action: "perfil.visibilidad_retirada", detail: `Versión ${version}` });
  });

  it("no se retira una autorización que no existe", () => {
    expect(revokeProfileVisibility(saveAll(baseDb(), CHANGES), "cand", ctx())).toEqual({ ok: false, error: "sin_autorizacion_vigente" });
  });

  it("exige un perfil creado y una cuenta de candidato", () => {
    expect(grantProfileVisibility(baseDb(), "cand", ctx())).toEqual({ ok: false, error: "perfil_inexistente" });
    expect(grantProfileVisibility(baseDb(), "emp", ctx())).toEqual({ ok: false, error: "no_autorizada" });
    expect(revokeProfileVisibility(baseDb(), "emp", ctx())).toEqual({ ok: false, error: "no_autorizada" });
  });
});
