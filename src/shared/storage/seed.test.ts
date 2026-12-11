import { describe, expect, it } from "vitest";
import { verifyPassword } from "@/shared/security/password";
import { validateCedula, validateEmail, validateRuc } from "@/shared/validation/rules";
import { canCompanyPublishJobs } from "@/shared/domain/workflows";
import { DEMO_ACCOUNTS, createSeedDatabase } from "./seed";

const db = createSeedDatabase();

describe("demo seed", () => {
  it.each(DEMO_ACCOUNTS)("lets the README account $email sign in with its password", async (account) => {
    const user = db.users.find((u) => u.email === account.email);
    expect(user?.role).toBe(account.role);
    expect(await verifyPassword(account.password, user?.passwordHash ?? "")).toBe(true);
  });

  it("uses fictitious IDs that pass the A.1 rules", () => {
    db.companies.forEach((company) => expect(validateRuc(company.ruc)).toBeNull());
    db.candidates.forEach((candidate) => expect(validateCedula(candidate.cedula)).toBeNull());
    db.users.forEach((user) => expect(validateEmail(user.email)).toBeNull());
  });

  it("publishes jobs only from approved companies", () => {
    const published = db.jobs.filter((job) => job.status === "publicada");
    expect(published.length).toBeGreaterThan(0);
    published.forEach((job) => {
      const company = db.companies.find((c) => c.id === job.companyId);
      expect(company && canCompanyPublishJobs(company.status)).toBe(true);
    });
  });

  it("offers job salaries at or above the basic salary", () => {
    db.jobs.forEach((job) => {
      expect(job.salaryMin).toBeGreaterThanOrEqual(db.settings.basicSalary);
      expect(job.salaryMax).toBeGreaterThanOrEqual(job.salaryMin);
    });
  });
});
