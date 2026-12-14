import { describe, expect, it } from "vitest";
import type { CandidateProfile, Job, RequiredSkill } from "@/shared/domain/types";
import type { Database } from "@/shared/storage/database";
import { createSeedDatabase } from "@/shared/storage/seed";
import {
  compareSkills,
  grantMatchingConsent,
  hasActiveMatchingConsent,
  listJobMatches,
  MATCHING_CONSENT_VERSION,
  matchJob,
  revokeMatchingConsent,
  toMatchInput,
} from "./domain";

const CANDIDATE = "u-cand-1";
const NOW = new Date("2026-12-13T15:00:00.000Z");

function context(now = NOW) {
  let next = 0;
  return { now, newId: () => `id-${now.getTime()}-${(next += 1)}`, ip: "IP simulada" };
}

function granted(db: Database = createSeedDatabase()): Database {
  const result = grantMatchingConsent(db, { userId: CANDIDATE, hasConsent: true }, context());
  if (!result.ok) throw new Error(result.error);
  return result.value;
}

function findJob(db: Database, id: string): Job {
  const job = db.jobs.find((item) => item.id === id);
  if (!job) throw new Error(`Falta la vacante ${id}`);
  return job;
}

function withProfile(db: Database, change: Partial<CandidateProfile>): Database {
  return {
    ...db,
    candidates: db.candidates.map((item) => (item.userId === CANDIDATE ? { ...item, ...change } : item)),
  };
}

describe("compareSkills", () => {
  const required: readonly RequiredSkill[] = [
    { skill: "React", level: "intermedio", isMandatory: true },
    { skill: "SQL", level: "avanzado", isMandatory: true },
    { skill: "Power BI", level: "basico", isMandatory: false },
  ];

  it("explains each required skill as met, lower level or missing", () => {
    const result = compareSkills(
      { technicalSkills: [{ skill: "React", level: "avanzado" }, { skill: "SQL", level: "basico" }] },
      required,
    );
    expect(result.items).toEqual([
      { skill: "React", requiredLevel: "intermedio", candidateLevel: "avanzado", isMandatory: true, status: "cumple" },
      { skill: "SQL", requiredLevel: "avanzado", candidateLevel: "basico", isMandatory: true, status: "nivel_menor" },
      { skill: "Power BI", requiredLevel: "basico", candidateLevel: null, isMandatory: false, status: "falta" },
    ]);
  });

  it("counts met skills separately for mandatory and desirable ones", () => {
    const result = compareSkills({ technicalSkills: [{ skill: "React", level: "intermedio" }] }, required);
    expect(result.mandatory).toEqual({ met: 1, total: 2 });
    expect(result.desirable).toEqual({ met: 0, total: 1 });
  });
});

describe("protected attributes", () => {
  it("keeps only technical skills in the match input, even when the profile carries sensitive fields", () => {
    const profile = {
      ...createSeedDatabase().candidates[0]!,
      sex: "femenino",
      ethnicity: "montubia",
      disability: "visual",
      technicalSkills: [{ skill: "React", level: "intermedio" as const, age: 25 }],
    };
    expect(toMatchInput(profile)).toEqual({ technicalSkills: [{ skill: "React", level: "intermedio" }] });
  });

  it("gives the same result and order when personal data changes", () => {
    const db = granted();
    const changed: Database = {
      ...withProfile(db, {
        cedula: "0999999999",
        birthDate: "01/01/1960",
        mobile: "0911111111",
        province: "Pichincha",
        canton: "Quito",
        summary: "Otro resumen",
        career: "Turismo",
        academicStatus: "estudiante_ultimo_nivel",
        graduationDate: null,
        degreeTitle: "",
        experiences: [],
        hasNoExperience: true,
        softSkills: [],
        languages: [],
        desiredJobTypes: [],
        certificates: [],
        ...{ sex: "masculino", ethnicity: "afroecuatoriana", disability: "auditiva" },
      }),
      users: db.users.map((user) =>
        user.id === CANDIDATE ? { ...user, firstNames: "Otro", lastNames: "Nombre", email: "otro@demo.ec" } : user,
      ),
    };
    expect(listJobMatches(changed, CANDIDATE, NOW)).toEqual(listJobMatches(db, CANDIDATE, NOW));
  });
});

describe("matching consent (uso_ia)", () => {
  it("is not active until the candidate grants it", () => {
    expect(hasActiveMatchingConsent(createSeedDatabase(), CANDIDATE)).toBe(false);
  });

  it("rejects the request when the box is not checked", () => {
    const result = grantMatchingConsent(createSeedDatabase(), { userId: CANDIDATE, hasConsent: false }, context());
    expect(result).toEqual({ ok: false, error: "consentimiento_requerido" });
  });

  it("only accepts candidates", () => {
    const company = createSeedDatabase().users.find((user) => user.role === "empresa")!;
    const result = grantMatchingConsent(createSeedDatabase(), { userId: company.id, hasConsent: true }, context());
    expect(result).toEqual({ ok: false, error: "sin_permiso" });
  });

  it("stores version, date and IP, and leaves an audit entry", () => {
    const db = granted();
    expect(db.consents.at(-1)).toMatchObject({
      userId: CANDIDATE,
      type: "uso_ia",
      version: MATCHING_CONSENT_VERSION,
      grantedAt: NOW.toISOString(),
      ip: "IP simulada",
      revokedAt: null,
    });
    expect(db.audit.at(-1)).toMatchObject({ actorUserId: CANDIDATE, action: "emparejamiento.autorizado" });
    expect(hasActiveMatchingConsent(db, CANDIDATE)).toBe(true);
    expect(hasActiveMatchingConsent(db, "u-cand-2")).toBe(false);
  });

  it("does not duplicate the record when it is already active", () => {
    const db = granted();
    expect(granted(db)).toBe(db);
  });

  it("stops counting after it is revoked, keeps the history and can be granted again", () => {
    const later = new Date("2026-12-14T10:00:00.000Z");
    const result = revokeMatchingConsent(granted(), CANDIDATE, context(later));
    if (!result.ok) throw new Error(result.error);
    expect(hasActiveMatchingConsent(result.value, CANDIDATE)).toBe(false);
    expect(result.value.consents.at(-1)).toMatchObject({ type: "uso_ia", revokedAt: later.toISOString() });
    expect(result.value.audit.at(-1)).toMatchObject({ action: "emparejamiento.retirado" });
    expect(hasActiveMatchingConsent(granted(result.value), CANDIDATE)).toBe(true);
  });

  it("reports when there is nothing to revoke", () => {
    expect(revokeMatchingConsent(createSeedDatabase(), CANDIDATE, context())).toEqual({
      ok: false,
      error: "consentimiento_no_activo",
    });
  });

  it("asks again when the accepted text is an older version", () => {
    const db = granted();
    const outdated: Database = {
      ...db,
      consents: db.consents.map((item) => (item.type === "uso_ia" ? { ...item, version: "0.9" } : item)),
    };
    expect(hasActiveMatchingConsent(outdated, CANDIDATE)).toBe(false);
  });
});

describe("matchJob", () => {
  it("never compares without an active consent", () => {
    const db = createSeedDatabase();
    expect(matchJob(db, CANDIDATE, findJob(db, "j-7"))).toEqual({ status: "sin_consentimiento" });
    expect(listJobMatches(db, CANDIDATE, NOW)).toEqual([]);
  });

  it("says so when the profile has no skills or does not exist", () => {
    const db = withProfile(granted(), { technicalSkills: [] });
    expect(matchJob(db, CANDIDATE, findJob(db, "j-7"))).toEqual({ status: "perfil_sin_competencias" });
    const noProfile: Database = { ...db, candidates: [] };
    expect(matchJob(noProfile, CANDIDATE, findJob(db, "j-7"))).toEqual({ status: "perfil_sin_competencias" });
  });

  it("says so when the job does not list skills", () => {
    const db = granted();
    expect(matchJob(db, CANDIDATE, { ...findJob(db, "j-7"), skills: [] })).toEqual({
      status: "vacante_sin_competencias",
    });
  });
});

describe("listJobMatches", () => {
  it("lists only open jobs", () => {
    const ids = listJobMatches(granted(), CANDIDATE, NOW).map((item) => item.job.id);
    expect(ids).not.toContain("j-5");
    expect(ids).toHaveLength(7);
    expect(listJobMatches(granted(), CANDIDATE, new Date("2027-03-01T00:00:00.000Z"))).toEqual([]);
  });

  it("puts first the jobs with fewer pending mandatory skills, then the ones with more met skills", () => {
    const db = granted();
    const base = findJob(db, "j-7");
    const react: RequiredSkill = { skill: "React", level: "basico", isMandatory: true };
    const sql: RequiredSkill = { skill: "SQL", level: "basico", isMandatory: false };
    const missing: RequiredSkill = { skill: "Power BI", level: "basico", isMandatory: true };
    const jobs: readonly Job[] = [
      { ...base, id: "sin-datos", skills: [] },
      { ...base, id: "una-pendiente", skills: [react, sql, missing] },
      { ...base, id: "una-cumplida", skills: [react] },
      { ...base, id: "dos-cumplidas", skills: [react, sql] },
    ];
    expect(listJobMatches({ ...db, jobs }, CANDIDATE, NOW).map((item) => item.job.id)).toEqual([
      "dos-cumplidas",
      "una-cumplida",
      "una-pendiente",
      "sin-datos",
    ]);
  });
});
