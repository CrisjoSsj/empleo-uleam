import { describe, expect, it } from "vitest";
import type { MutationContext } from "@/shared/storage/database";
import { createSeedDatabase } from "@/shared/storage/seed";
import {
  COVER_LETTER_MAX,
  applyToJob,
  findCurrentApplication,
  withdrawApplication,
} from "./domain";

const NOW = new Date("2026-12-12T15:00:00Z");
const CANDIDATE = "u-cand-1"; // ya postuló a j-1 en la semilla
const OPEN_JOB = "j-6";

function context(now: Date = NOW): MutationContext {
  let counter = 0;
  return { now, newId: () => `id-${++counter}` };
}

const VALID = {
  jobId: OPEN_JOB,
  candidateUserId: CANDIDATE,
  coverLetter: "Trabajé con React en mi proyecto de titulación.",
  hasConsent: true,
};

describe("applyToJob (F4, A.6)", () => {
  it("creates a sent application with the consent time and a history entry", () => {
    const result = applyToJob(createSeedDatabase(), VALID, context());
    if (!result.ok) throw new Error(result.error);

    const created = result.value.db.applications.find(
      (item) => item.id === result.value.applicationId,
    );
    expect(created?.status).toBe("enviada");
    expect(created?.consentGrantedAt).toBe(NOW.toISOString());
    expect(created?.history).toEqual([
      {
        from: null,
        to: "enviada",
        byUserId: CANDIDATE,
        at: NOW.toISOString(),
        note: "",
      },
    ]);
    expect(result.value.db.audit.at(-1)?.action).toBe("postulacion.enviada");
  });

  it("requires the consent to share the profile with the company", () => {
    const result = applyToJob(
      createSeedDatabase(),
      { ...VALID, hasConsent: false },
      context(),
    );
    expect(result).toEqual({ ok: false, error: "consentimiento_requerido" });
  });

  it("rejects a cover letter longer than 1,500 characters and accepts exactly 1,500", () => {
    const tooLong = applyToJob(
      createSeedDatabase(),
      { ...VALID, coverLetter: "a".repeat(COVER_LETTER_MAX + 1) },
      context(),
    );
    expect(tooLong).toEqual({ ok: false, error: "carta_muy_larga" });
    const atLimit = applyToJob(
      createSeedDatabase(),
      { ...VALID, coverLetter: "a".repeat(COVER_LETTER_MAX) },
      context(),
    );
    expect(atLimit.ok).toBe(true);
  });

  it("blocks a second application to the same job", () => {
    const result = applyToJob(
      createSeedDatabase(),
      { ...VALID, jobId: "j-1" },
      context(),
    );
    expect(result).toEqual({ ok: false, error: "postulacion_duplicada" });
  });

  it("allows applying again after withdrawing", () => {
    const withdrawn = withdrawApplication(
      createSeedDatabase(),
      { applicationId: "a-1", candidateUserId: CANDIDATE },
      context(),
    );
    if (!withdrawn.ok) throw new Error(withdrawn.error);
    const result = applyToJob(
      withdrawn.value,
      { ...VALID, jobId: "j-1" },
      context(),
    );
    expect(result.ok).toBe(true);
  });

  it("only accepts published jobs that are still open", () => {
    const inReview = applyToJob(
      createSeedDatabase(),
      { ...VALID, jobId: "j-5" },
      context(),
    );
    expect(inReview).toEqual({ ok: false, error: "vacante_no_disponible" });
    const expired = applyToJob(
      createSeedDatabase(),
      VALID,
      context(new Date("2027-02-01T00:00:00Z")),
    );
    expect(expired).toEqual({ ok: false, error: "vacante_no_disponible" });
  });

  it("rejects a profile with only the personal data section", () => {
    const seed = createSeedDatabase();
    const db = {
      ...seed,
      candidates: seed.candidates.map((item) =>
        item.userId === CANDIDATE
          ? {
              ...item,
              career: "",
              academicStatus: null,
              technicalSkills: [],
              softSkills: [],
              experiences: [],
              hasNoExperience: false,
            }
          : item,
      ),
    };
    expect(applyToJob(db, VALID, context())).toEqual({
      ok: false,
      error: "perfil_requerido",
    });
  });

  it("accepts the four core sections without availability (profile at 80 %)", () => {
    const seed = createSeedDatabase();
    const profile = seed.candidates.find((item) => item.userId === CANDIDATE);
    expect(profile?.availability).toBeNull();
    expect(applyToJob(seed, VALID, context()).ok).toBe(true);
  });

  it("requires a candidate profile before applying", () => {
    const result = applyToJob(
      createSeedDatabase(),
      { ...VALID, candidateUserId: "u-emp-1" },
      context(),
    );
    expect(result).toEqual({ ok: false, error: "perfil_requerido" });
  });
});

describe("withdrawApplication (F4, A.7)", () => {
  it("withdraws an open application and records who did it", () => {
    const result = withdrawApplication(
      createSeedDatabase(),
      { applicationId: "a-1", candidateUserId: CANDIDATE },
      context(),
    );
    if (!result.ok) throw new Error(result.error);
    const withdrawn = result.value.applications.find(
      (item) => item.id === "a-1",
    );
    expect(withdrawn?.status).toBe("retirada");
    expect(withdrawn?.history.at(-1)).toMatchObject({
      from: "enviada",
      to: "retirada",
      byUserId: CANDIDATE,
    });
  });

  it("does not let another candidate withdraw it", () => {
    const result = withdrawApplication(
      createSeedDatabase(),
      { applicationId: "a-1", candidateUserId: "u-cand-2" },
      context(),
    );
    expect(result).toEqual({ ok: false, error: "postulacion_no_encontrada" });
  });

  it("does not withdraw an application that already ended", () => {
    const once = withdrawApplication(
      createSeedDatabase(),
      { applicationId: "a-1", candidateUserId: CANDIDATE },
      context(),
    );
    if (!once.ok) throw new Error(once.error);
    const twice = withdrawApplication(
      once.value,
      { applicationId: "a-1", candidateUserId: CANDIDATE },
      context(),
    );
    expect(twice).toEqual({ ok: false, error: "postulacion_cerrada" });
  });
});

describe("findCurrentApplication", () => {
  it("returns the latest application of the candidate for the job", () => {
    expect(
      findCurrentApplication(createSeedDatabase(), "j-1", CANDIDATE)?.id,
    ).toBe("a-1");
    expect(
      findCurrentApplication(createSeedDatabase(), OPEN_JOB, CANDIDATE),
    ).toBeUndefined();
  });
});
