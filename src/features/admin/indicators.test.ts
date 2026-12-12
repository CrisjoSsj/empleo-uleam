import { describe, expect, it } from "vitest";
import type { Company } from "@/shared/domain/types";
import { createEmptyDatabase, type Database } from "@/shared/storage/database";
import { createSeedDatabase } from "@/shared/storage/seed";
import {
  APPLICATION_STATUS_ORDER,
  COMPANY_STATUS_ORDER,
  JOB_STATUS_ORDER,
  computeIndicators,
} from "./indicators";

const NOW = new Date("2026-12-12T15:00:00Z");

function hoursAfter(iso: string, hours: number): string {
  return new Date(new Date(iso).getTime() + hours * 3_600_000).toISOString();
}

function company(base: Company, change: Partial<Company>): Company {
  return { ...base, ...change };
}

function withCompanies(companies: readonly Company[]): Database {
  return { ...createEmptyDatabase(), companies };
}

const BASE = createSeedDatabase().companies[0] as Company;
const SENT = "2026-12-10T10:00:00.000Z";

function decided(hours: number, status: Company["status"] = "aprobada"): Company {
  return company(BASE, {
    status,
    submittedAt: SENT,
    reviews: [
      { decision: "aprobada", reason: "", reviewerId: "adm", decidedAt: hoursAfter(SENT, hours) },
    ],
  });
}

describe("computeIndicators", () => {
  it("sin datos devuelve ceros en todas las categorías y sin tiempo de verificación", () => {
    const result = computeIndicators(createEmptyDatabase(), NOW);
    expect(result.totals).toEqual({ companies: 0, jobs: 0, applications: 0 });
    expect(result.companies.map((item) => item.count)).toEqual(COMPANY_STATUS_ORDER.map(() => 0));
    expect(result.companies.every((item) => item.percent === 0)).toBe(true);
    expect(result.verification).toMatchObject({ resolved: 0, averageHours: null, withinLimitPercent: null, pending: 0, overdue: 0 });
  });

  it("incluye todos los estados, en orden, y la suma coincide con el total", () => {
    const db = createSeedDatabase();
    const result = computeIndicators(db, NOW);
    expect(result.companies.map((item) => item.key)).toEqual(COMPANY_STATUS_ORDER);
    expect(result.jobs.map((item) => item.key)).toEqual(JOB_STATUS_ORDER);
    expect(result.applications.map((item) => item.key)).toEqual(APPLICATION_STATUS_ORDER);
    expect(result.companies.reduce((sum, item) => sum + item.count, 0)).toBe(db.companies.length);
    expect(result.jobs.reduce((sum, item) => sum + item.count, 0)).toBe(db.jobs.length);
    expect(result.applications.reduce((sum, item) => sum + item.count, 0)).toBe(db.applications.length);
    expect(result.totals.jobs).toBe(db.jobs.length);
  });

  it("calcula el porcentaje por estado", () => {
    const db = withCompanies([
      company(BASE, { id: "a", status: "aprobada" }),
      company(BASE, { id: "b", status: "aprobada" }),
      company(BASE, { id: "c", status: "aprobada" }),
      company(BASE, { id: "d", status: "rechazada" }),
    ]);
    const result = computeIndicators(db, NOW);
    expect(result.companies.find((item) => item.key === "aprobada")).toMatchObject({ count: 3, percent: 75 });
    expect(result.companies.find((item) => item.key === "rechazada")).toMatchObject({ count: 1, percent: 25 });
  });

  it("los porcentajes de cada categoría siempre suman 100", () => {
    const eight = Array.from({ length: 8 }, (_, index) =>
      company(BASE, { id: `c-${index}`, status: index === 0 ? "en_revision" : "aprobada" }),
    );
    const result = computeIndicators(withCompanies(eight), NOW);
    expect(result.companies.reduce((sum, item) => sum + item.percent, 0)).toBe(100);
    const seeded = computeIndicators(createSeedDatabase(), NOW);
    expect(seeded.jobs.reduce((sum, item) => sum + item.percent, 0)).toBe(100);
  });

  it("promedia las horas entre el envío y la decisión y mide el cumplimiento del plazo", () => {
    const db = withCompanies([decided(10), decided(20), decided(60, "rechazada")]);
    const { verification } = computeIndicators(db, NOW);
    expect(verification.resolved).toBe(3);
    expect(verification.averageHours).toBe(30);
    expect(verification.limitHours).toBe(48);
    expect(verification.withinLimitPercent).toBe(67);
  });

  it("una empresa reenviada tras una decisión anterior no cuenta como resuelta", () => {
    const resent = company(BASE, {
      status: "en_revision",
      submittedAt: hoursAfter(SENT, 100),
      reviews: [{ decision: "observada", reason: "x", reviewerId: "adm", decidedAt: hoursAfter(SENT, 20) }],
    });
    const { verification } = computeIndicators(withCompanies([resent]), NOW);
    expect(verification.resolved).toBe(0);
    expect(verification.averageHours).toBeNull();
  });

  it("cuenta las empresas esperando y las que pasaron el plazo de 48 horas", () => {
    const fresh = company(BASE, { id: "fresh", status: "pendiente", reviews: [], submittedAt: hoursAfter(NOW.toISOString(), -5) });
    const late = company(BASE, { id: "late", status: "en_revision", reviews: [], submittedAt: hoursAfter(NOW.toISOString(), -70) });
    const { verification } = computeIndicators(withCompanies([fresh, late]), NOW);
    expect(verification).toMatchObject({ pending: 2, overdue: 1 });
  });
});
