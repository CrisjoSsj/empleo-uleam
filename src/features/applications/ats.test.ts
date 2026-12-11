import { describe, expect, it } from "vitest";
import type { ApplicationStatus } from "@/shared/domain/types";
import type { Database, MutationContext } from "@/shared/storage/database";
import { createSeedDatabase } from "@/shared/storage/seed";
import {
  advanceApplication,
  confirmHire,
  discardApplication,
  hireCandidate,
  scheduleInterview,
} from "./ats";
import { applyToJob } from "./domain";

const NOW = new Date("2026-12-12T15:00:00Z");
const RECRUITER = "u-emp-1"; // dueña de c-1, que publica j-1
const OTHER_COMPANY = "u-emp-4";
const CANDIDATE = "u-cand-1";

function context(): MutationContext {
  let counter = 0;
  return { now: NOW, newId: () => `id-${++counter}` };
}

function statusOf(
  db: Database,
  applicationId: string,
): ApplicationStatus | undefined {
  return db.applications.find((item) => item.id === applicationId)?.status;
}

function unwrap<T>(
  result: { ok: true; value: T } | { ok: false; error: string },
): T {
  if (!result.ok) throw new Error(result.error);
  return result.value;
}

const INTERVIEW = {
  at: "2026-12-15T15:00:00.000Z",
  mode: "Videollamada",
  place: "Enlace de Meet enviado por correo",
};
const HIRE = {
  startDate: "2027-01-04",
  contractType: "Indefinido",
  salaryRange: "$801 – $1.200",
  position: "Desarrolladora web junior",
};

// Lleva a-1 (j-1) hasta la oferta pasando por todos los estados del embudo.
function atOffer(): Database {
  let db = createSeedDatabase();
  db = unwrap(
    advanceApplication(
      db,
      { applicationId: "a-1", actorUserId: RECRUITER, to: "en_revision" },
      context(),
    ),
  );
  db = unwrap(
    advanceApplication(
      db,
      { applicationId: "a-1", actorUserId: RECRUITER, to: "preseleccionada" },
      context(),
    ),
  );
  db = unwrap(
    scheduleInterview(
      db,
      { applicationId: "a-1", actorUserId: RECRUITER, ...INTERVIEW },
      context(),
    ),
  );
  return unwrap(
    advanceApplication(
      db,
      { applicationId: "a-1", actorUserId: RECRUITER, to: "oferta" },
      context(),
    ),
  );
}

describe("advanceApplication (A.7)", () => {
  it("moves the application one step and records it in the history", () => {
    const db = unwrap(
      advanceApplication(
        createSeedDatabase(),
        { applicationId: "a-1", actorUserId: RECRUITER, to: "en_revision" },
        context(),
      ),
    );
    const application = db.applications.find((item) => item.id === "a-1");
    expect(application?.status).toBe("en_revision");
    expect(application?.history.at(-1)).toMatchObject({
      from: "enviada",
      to: "en_revision",
      byUserId: RECRUITER,
    });
    expect(db.audit.at(-1)?.action).toBe("postulacion.estado");
  });

  it("rejects skipping steps of the funnel", () => {
    const result = advanceApplication(
      createSeedDatabase(),
      { applicationId: "a-1", actorUserId: RECRUITER, to: "oferta" },
      context(),
    );
    expect(result).toEqual({ ok: false, error: "transicion_invalida" });
  });

  it("does not let a company manage another company's applications", () => {
    const result = advanceApplication(
      createSeedDatabase(),
      { applicationId: "a-1", actorUserId: OTHER_COMPANY, to: "en_revision" },
      context(),
    );
    expect(result).toEqual({ ok: false, error: "sin_permiso" });
  });

  it("leaves interview, hire and discard to their own steps, which need extra data", () => {
    let db = createSeedDatabase();
    db = unwrap(
      advanceApplication(
        db,
        { applicationId: "a-1", actorUserId: RECRUITER, to: "en_revision" },
        context(),
      ),
    );
    db = unwrap(
      advanceApplication(
        db,
        { applicationId: "a-1", actorUserId: RECRUITER, to: "preseleccionada" },
        context(),
      ),
    );
    const result = advanceApplication(
      db,
      { applicationId: "a-1", actorUserId: RECRUITER, to: "entrevista" },
      context(),
    );
    expect(result).toEqual({ ok: false, error: "transicion_invalida" });
  });
});

describe("scheduleInterview (A.7)", () => {
  function shortlisted(): Database {
    let db = createSeedDatabase();
    db = unwrap(
      advanceApplication(
        db,
        { applicationId: "a-1", actorUserId: RECRUITER, to: "en_revision" },
        context(),
      ),
    );
    return unwrap(
      advanceApplication(
        db,
        { applicationId: "a-1", actorUserId: RECRUITER, to: "preseleccionada" },
        context(),
      ),
    );
  }

  it("schedules the interview and moves the application to interview", () => {
    const db = unwrap(
      scheduleInterview(
        shortlisted(),
        { applicationId: "a-1", actorUserId: RECRUITER, ...INTERVIEW },
        context(),
      ),
    );
    const application = db.applications.find((item) => item.id === "a-1");
    expect(application?.status).toBe("entrevista");
    expect(application?.interview).toEqual(INTERVIEW);
  });

  it("does not accept a past date", () => {
    const result = scheduleInterview(
      shortlisted(),
      {
        applicationId: "a-1",
        actorUserId: RECRUITER,
        ...INTERVIEW,
        at: "2026-12-12T14:59:00.000Z",
      },
      context(),
    );
    expect(result).toEqual({ ok: false, error: "fecha_pasada" });
  });

  it("requires the mode and the place or link", () => {
    const result = scheduleInterview(
      shortlisted(),
      {
        applicationId: "a-1",
        actorUserId: RECRUITER,
        ...INTERVIEW,
        place: " ",
      },
      context(),
    );
    expect(result).toEqual({ ok: false, error: "datos_entrevista" });
  });
});

describe("discardApplication (A.7)", () => {
  it("requires a reason from the catalog and stores it for the candidate", () => {
    const missing = discardApplication(
      createSeedDatabase(),
      { applicationId: "a-1", actorUserId: RECRUITER, reason: "No me gustó" },
      context(),
    );
    expect(missing).toEqual({ ok: false, error: "motivo_requerido" });

    const reason = "No cumple las competencias obligatorias";
    const db = unwrap(
      discardApplication(
        createSeedDatabase(),
        { applicationId: "a-1", actorUserId: RECRUITER, reason },
        context(),
      ),
    );
    const application = db.applications.find((item) => item.id === "a-1");
    expect(application?.status).toBe("descartada");
    expect(application?.discardReason).toBe(reason);
  });

  it("cannot reopen a closed application", () => {
    const reason = "No cumple las competencias obligatorias";
    const db = unwrap(
      discardApplication(
        createSeedDatabase(),
        { applicationId: "a-1", actorUserId: RECRUITER, reason },
        context(),
      ),
    );
    const result = advanceApplication(
      db,
      { applicationId: "a-1", actorUserId: RECRUITER, to: "en_revision" },
      context(),
    );
    expect(result).toEqual({ ok: false, error: "transicion_invalida" });
  });
});

describe("hireCandidate (A.8)", () => {
  it("records the hire pending the candidate's confirmation", () => {
    const db = unwrap(
      hireCandidate(
        atOffer(),
        { applicationId: "a-1", actorUserId: RECRUITER, ...HIRE },
        context(),
      ),
    );
    const application = db.applications.find((item) => item.id === "a-1");
    expect(application?.status).toBe("contratada");
    expect(application?.hire).toEqual({
      ...HIRE,
      recordedAt: NOW.toISOString(),
      confirmedAt: null,
    });
  });

  it("closes the job when every opening is filled and tells the other applicants", () => {
    const other = unwrap(
      applyToJob(
        atOffer(),
        {
          jobId: "j-1",
          candidateUserId: "u-cand-2",
          coverLetter: "",
          hasConsent: true,
        },
        context(),
      ),
    );
    const db = unwrap(
      hireCandidate(
        other.db,
        { applicationId: "a-1", actorUserId: RECRUITER, ...HIRE },
        context(),
      ),
    );

    expect(db.jobs.find((job) => job.id === "j-1")?.status).toBe("cerrada");
    const loser = db.applications.find(
      (item) => item.id === other.applicationId,
    );
    expect(loser?.status).toBe("descartada");
    expect(loser?.discardReason).toBe("Se eligió a otra persona para la plaza");
  });

  it("keeps the job open while openings remain", () => {
    const base = atOffer();
    const twoOpenings = {
      ...base,
      jobs: base.jobs.map((job) =>
        job.id === "j-1" ? { ...job, openings: 2 } : job,
      ),
    };
    const db = unwrap(
      hireCandidate(
        twoOpenings,
        { applicationId: "a-1", actorUserId: RECRUITER, ...HIRE },
        context(),
      ),
    );
    expect(db.jobs.find((job) => job.id === "j-1")?.status).toBe("publicada");
  });

  it("only hires from an offer", () => {
    const result = hireCandidate(
      createSeedDatabase(),
      { applicationId: "a-1", actorUserId: RECRUITER, ...HIRE },
      context(),
    );
    expect(result).toEqual({ ok: false, error: "transicion_invalida" });
  });

  it("rejects a start date before the job was published, and accepts that same day", () => {
    const before = hireCandidate(
      atOffer(),
      {
        applicationId: "a-1",
        actorUserId: RECRUITER,
        ...HIRE,
        startDate: "2026-12-01",
      },
      context(),
    );
    expect(before).toEqual({ ok: false, error: "fecha_inicio_invalida" });
    const sameDay = hireCandidate(
      atOffer(),
      {
        applicationId: "a-1",
        actorUserId: RECRUITER,
        ...HIRE,
        startDate: "2026-12-02",
      },
      context(),
    );
    expect(sameDay.ok).toBe(true);
  });

  it("validates the position length and the catalog values", () => {
    const shortPosition = hireCandidate(
      atOffer(),
      {
        applicationId: "a-1",
        actorUserId: RECRUITER,
        ...HIRE,
        position: "Dev",
      },
      context(),
    );
    expect(shortPosition).toEqual({ ok: false, error: "cargo_invalido" });
    const contract = hireCandidate(
      atOffer(),
      {
        applicationId: "a-1",
        actorUserId: RECRUITER,
        ...HIRE,
        contractType: "Verbal",
      },
      context(),
    );
    expect(contract).toEqual({ ok: false, error: "contrato_invalido" });
    const range = hireCandidate(
      atOffer(),
      {
        applicationId: "a-1",
        actorUserId: RECRUITER,
        ...HIRE,
        salaryRange: "Mucho",
      },
      context(),
    );
    expect(range).toEqual({ ok: false, error: "rango_invalido" });
  });
});

describe("confirmHire (A.8)", () => {
  it("lets only the hired candidate confirm, once", () => {
    const hired = unwrap(
      hireCandidate(
        atOffer(),
        { applicationId: "a-1", actorUserId: RECRUITER, ...HIRE },
        context(),
      ),
    );
    expect(
      confirmHire(
        hired,
        { applicationId: "a-1", candidateUserId: "u-cand-2" },
        context(),
      ),
    ).toEqual({
      ok: false,
      error: "postulacion_no_encontrada",
    });

    const confirmed = unwrap(
      confirmHire(
        hired,
        { applicationId: "a-1", candidateUserId: CANDIDATE },
        context(),
      ),
    );
    expect(
      confirmed.applications.find((item) => item.id === "a-1")?.hire
        ?.confirmedAt,
    ).toBe(NOW.toISOString());
    expect(
      confirmHire(
        confirmed,
        { applicationId: "a-1", candidateUserId: CANDIDATE },
        context(),
      ),
    ).toEqual({
      ok: false,
      error: "contratacion_no_pendiente",
    });
    expect(statusOf(confirmed, "a-1")).toBe("contratada");
  });
});
