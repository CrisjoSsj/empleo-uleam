import { describe, expect, it } from "vitest";
import {
  APPLICATION_END_STATES,
  canCompanyPublishJobs,
  canTransitionApplication,
  canTransitionCompany,
} from "./workflows";

describe("company workflow (A.18 and SOP phase 4)", () => {
  it("lets an admin move a pending company into review", () => {
    expect(canTransitionCompany("pendiente", "en_revision")).toBe(true);
  });

  it("lets a company under review be approved, observed or rejected", () => {
    expect(canTransitionCompany("en_revision", "aprobada")).toBe(true);
    expect(canTransitionCompany("en_revision", "observada")).toBe(true);
    expect(canTransitionCompany("en_revision", "rechazada")).toBe(true);
  });

  it("sends an observed company back to review once it fixes the data", () => {
    expect(canTransitionCompany("observada", "en_revision")).toBe(true);
  });

  it("does not approve a pending company without review", () => {
    expect(canTransitionCompany("pendiente", "aprobada")).toBe(false);
  });

  it("lets only approved companies be suspended", () => {
    expect(canTransitionCompany("aprobada", "suspendida")).toBe(true);
    expect(canTransitionCompany("rechazada", "suspendida")).toBe(false);
  });

  it("allows publishing jobs only when the company is approved", () => {
    expect(canCompanyPublishJobs("aprobada")).toBe(true);
    for (const status of [
      "pendiente",
      "en_revision",
      "observada",
      "rechazada",
      "suspendida",
    ] as const) {
      expect(canCompanyPublishJobs(status)).toBe(false);
    }
  });
});

describe("application workflow (A.7 ATS)", () => {
  it("moves forward through the selection funnel", () => {
    expect(canTransitionApplication("enviada", "en_revision")).toBe(true);
    expect(canTransitionApplication("en_revision", "preseleccionada")).toBe(
      true,
    );
    expect(canTransitionApplication("preseleccionada", "entrevista")).toBe(
      true,
    );
    expect(canTransitionApplication("entrevista", "evaluacion")).toBe(true);
    expect(canTransitionApplication("evaluacion", "oferta")).toBe(true);
    expect(canTransitionApplication("oferta", "contratada")).toBe(true);
  });

  it("does not hire straight from a new application", () => {
    expect(canTransitionApplication("enviada", "contratada")).toBe(false);
  });

  it("allows discarding or withdrawing from any open state", () => {
    expect(canTransitionApplication("entrevista", "descartada")).toBe(true);
    expect(canTransitionApplication("enviada", "retirada")).toBe(true);
  });

  it("keeps end states closed", () => {
    for (const end of APPLICATION_END_STATES) {
      expect(canTransitionApplication(end, "en_revision")).toBe(false);
    }
  });
});
