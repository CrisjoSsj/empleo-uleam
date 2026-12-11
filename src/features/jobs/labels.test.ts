import { describe, expect, it } from "vitest";
import { createSeedDatabase } from "@/shared/storage/seed";
import { isJobOpen, matchesQuery, salaryLabel } from "./labels";

const db = createSeedDatabase();
const developer = db.jobs.find((job) => job.id === "j-1")!;
const hiddenSalary = db.jobs.find((job) => job.isSalaryHidden)!;

describe("job search and labels", () => {
  it("matches every term ignoring accents and case", () => {
    expect(matchesQuery(developer, "Conservera del Pacífico", "DESARROLLADOR manta")).toBe(true);
    expect(matchesQuery(developer, "Conservera del Pacífico", "pacifico software")).toBe(true);
  });

  it("does not match when one term is missing", () => {
    expect(matchesQuery(developer, "Conservera del Pacífico", "desarrollador quito")).toBe(false);
  });

  it("matches everything with a blank query", () => {
    expect(matchesQuery(developer, "", "   ")).toBe(true);
  });

  it("hides the salary when the company chose to", () => {
    expect(salaryLabel(hiddenSalary)).toBe("Salario a convenir");
  });

  it("treats a job as closed after its closing date", () => {
    expect(isJobOpen(developer, new Date("2026-12-16T10:00:00Z"))).toBe(true);
    expect(isJobOpen(developer, new Date("2027-02-01T00:00:00Z"))).toBe(false);
  });
});
