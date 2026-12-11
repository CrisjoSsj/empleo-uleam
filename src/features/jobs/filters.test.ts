import { describe, expect, it } from "vitest";
import { createSeedDatabase } from "@/shared/storage/seed";
import { NO_FILTERS, countActiveFilters, matchesFilters } from "./filters";

const db = createSeedDatabase();
const hybridDeveloper = db.jobs.find((job) => job.id === "j-1")!; // híbrido, Manta, empleo, 750–950
const internship = db.jobs.find((job) => job.id === "j-2")!; // presencial, Manta, pasantía, 482
const hiddenSalary = db.jobs.find((job) => job.id === "j-4")!;

describe("job filters (F4)", () => {
  it("keeps every job when no filter is set", () => {
    expect(matchesFilters(hybridDeveloper, NO_FILTERS)).toBe(true);
    expect(countActiveFilters(NO_FILTERS)).toBe(0);
  });

  it("filters by work mode", () => {
    const filters = { ...NO_FILTERS, mode: "hibrido" } as const;
    expect(matchesFilters(hybridDeveloper, filters)).toBe(true);
    expect(matchesFilters(internship, filters)).toBe(false);
  });

  it("filters by job kind", () => {
    const filters = { ...NO_FILTERS, kind: "pasantia" } as const;
    expect(matchesFilters(internship, filters)).toBe(true);
    expect(matchesFilters(hybridDeveloper, filters)).toBe(false);
  });

  it("filters by canton", () => {
    expect(
      matchesFilters(hybridDeveloper, { ...NO_FILTERS, canton: "Manta" }),
    ).toBe(true);
    expect(
      matchesFilters(hybridDeveloper, { ...NO_FILTERS, canton: "Portoviejo" }),
    ).toBe(false);
  });

  it("keeps a job whose top salary reaches the minimum, including the boundary", () => {
    expect(
      matchesFilters(hybridDeveloper, { ...NO_FILTERS, minSalary: 950 }),
    ).toBe(true);
    expect(
      matchesFilters(hybridDeveloper, { ...NO_FILTERS, minSalary: 951 }),
    ).toBe(false);
  });

  it("excludes hidden salaries when a minimum salary is set, so the hidden amount is not revealed", () => {
    expect(
      matchesFilters(hiddenSalary, { ...NO_FILTERS, minSalary: 500 }),
    ).toBe(false);
    expect(matchesFilters(hiddenSalary, NO_FILTERS)).toBe(true);
  });

  it("requires every active filter to match", () => {
    const filters = {
      mode: "hibrido",
      kind: "empleo",
      canton: "Manta",
      minSalary: 800,
    } as const;
    expect(matchesFilters(hybridDeveloper, filters)).toBe(true);
    expect(
      matchesFilters(hybridDeveloper, { ...filters, canton: "Jaramijó" }),
    ).toBe(false);
    expect(countActiveFilters(filters)).toBe(4);
  });
});
