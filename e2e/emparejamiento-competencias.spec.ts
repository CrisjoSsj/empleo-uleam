import { expect, test, type Page } from "@playwright/test";
import { STORAGE_KEY } from "../src/shared/storage/storage-key";
import { expectNoAxeViolations, expectNoHorizontalScroll, signInWithDemoAccount } from "./support";

// Funcionalidad adicional (issue #7): comparación explicable por competencias con consentimiento `uso_ia`.

const DATA_JOB = "Analista de datos junior con Power BI";
const APPLIED_JOB = "Desarrollador/a web junior para sistemas de trazabilidad";
const CANDIDATE = "Valentina Alejandra Zambrano Mendoza";

async function signIn(page: Page, label: string, home: RegExp) {
  await page.goto("/ingresar");
  await signInWithDemoAccount(page, label);
  await expect(page).toHaveURL(home);
}

async function signInAsCandidate(page: Page) {
  await signIn(page, "Candidata graduada", /\/candidato$/);
}

async function openMatching(page: Page) {
  await page.getByRole("link", { name: "Comparar competencias" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Tus competencias y las vacantes" })).toBeVisible();
}

function consentBox(page: Page) {
  return page.getByRole("checkbox", { name: /Autorizo comparar de forma automática/ });
}

async function enableMatching(page: Page) {
  await consentBox(page).click();
  await page.getByRole("button", { name: "Activar comparación" }).click();
  await expect(page.getByText("Activaste la comparación de competencias.")).toBeVisible();
}

async function openApplicationAsCompany(page: Page) {
  await page.goto("/salir");
  await expect(page).toHaveURL(/\/$/);
  await signIn(page, "Empresa aprobada", /\/empresa$/);
  await page.getByRole("link", { name: new RegExp(APPLIED_JOB) }).click();
  await page.getByRole("link", { name: new RegExp(CANDIDATE) }).click();
  await expect(page.getByRole("heading", { level: 1, name: CANDIDATE })).toBeVisible();
}

test("a candidate grants consent with the keyboard, sees why each job matches and revokes it", async ({ page }) => {
  await signInAsCandidate(page);
  await openMatching(page);
  await expect(consentBox(page)).not.toBeChecked();
  await expect(page.getByRole("region", { name: "Comparación por vacante" })).toHaveCount(0);
  await expectNoHorizontalScroll(page);
  await expectNoAxeViolations(page);

  await page.getByRole("button", { name: "Activar comparación" }).press("Enter");
  await expect(page.getByText("Para activar la comparación debes marcar esta autorización.")).toBeVisible();
  await expect(consentBox(page)).toBeFocused();
  await expectNoAxeViolations(page);

  await page.keyboard.press("Space");
  await expect(consentBox(page)).toBeChecked();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Activar comparación" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Activaste la comparación de competencias.")).toBeVisible();

  const matches = page.getByRole("region", { name: "Comparación por vacante" });
  const dataJob = matches.getByRole("listitem").filter({ has: page.getByRole("heading", { name: DATA_JOB }) });
  await expect(dataJob.getByText("1 de 2 obligatorias y 0 de 1 deseables")).toBeVisible();
  await expect(dataJob.getByRole("listitem").filter({ hasText: "SQL" })).toContainText("Cumple");
  await expect(dataJob.getByRole("listitem").filter({ hasText: "Power BI" })).toContainText("No está en el perfil");
  await expectNoHorizontalScroll(page);
  await expectNoAxeViolations(page);

  await page.getByRole("button", { name: "Retirar autorización" }).click();
  await page.getByRole("button", { name: "Sí, retirar" }).click();
  await expect(page.getByText("Retiraste tu autorización.")).toBeVisible();
  await expect(matches).toHaveCount(0);
  await expect(consentBox(page)).not.toBeChecked();
});

test("a candidate turns it on from a job and can still apply with missing skills", async ({ page }) => {
  await signInAsCandidate(page);
  await page.goto("/vacantes/j-7");
  await page.getByRole("link", { name: "Activar la comparación" }).click();
  await enableMatching(page);
  await page.getByRole("link", { name: DATA_JOB }).click();

  const skills = page.getByRole("region", { name: "Tus competencias", exact: true });
  await expect(skills.getByText("No está en el perfil").first()).toBeVisible();
  await expect(skills.getByText(/puedes postularte aunque te falten competencias/)).toBeVisible();
  await expectNoHorizontalScroll(page);
  await expectNoAxeViolations(page);

  await page.getByRole("checkbox", { name: /autorizo que esta empresa vea mi perfil/ }).click();
  await page.getByRole("button", { name: "Postularme" }).click();
  await expect(page.getByText("Postulación enviada. La empresa ya puede ver tu perfil.")).toBeVisible();
});

test("without technical skills the comparison sends the candidate to complete the profile", async ({ page }) => {
  await signInAsCandidate(page);
  // Deja a la candidata sin competencias técnicas, como quien recién empieza su perfil.
  await page.evaluate((storageKey) => {
    const db = JSON.parse(window.localStorage.getItem(storageKey) ?? "null");
    db.candidates = db.candidates.map((profile: { userId: string }) =>
      profile.userId === db.session.userId ? { ...profile, technicalSkills: [] } : profile,
    );
    window.localStorage.setItem(storageKey, JSON.stringify(db));
  }, STORAGE_KEY);
  await page.goto("/vacantes/j-7");
  await page.getByRole("link", { name: "Activar la comparación" }).click();
  await enableMatching(page);

  await expect(page.getByText(/Tu perfil aún no tiene competencias técnicas/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Completar mi perfil" })).toHaveAttribute("href", "/candidato/perfil");
  await expectNoAxeViolations(page);

  await page.goto("/vacantes/j-7");
  const skills = page.getByRole("region", { name: "Tus competencias", exact: true });
  await expect(skills.getByText(/también hacen falta para postular/)).toBeVisible();
  await expect(skills.getByText(/puedes postularte aunque te falten competencias/)).toHaveCount(0);
  await expect(skills.getByRole("link", { name: "Completar mi perfil" })).toHaveAttribute("href", "/candidato/perfil?volver=%2Fvacantes%2Fj-7");
  await expectNoHorizontalScroll(page);
  await expectNoAxeViolations(page);
});

test("a company sees the comparison only with the candidate's consent, as an aid for a person", async ({ page }) => {
  await signIn(page, "Empresa aprobada", /\/empresa$/);
  await openApplicationAsCompany(page);
  await expect(page.getByRole("heading", { name: "Perfil", exact: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Comparación de competencias" })).toHaveCount(0);

  await page.goto("/salir");
  await expect(page).toHaveURL(/\/$/);
  await signInAsCandidate(page);
  await openMatching(page);
  await enableMatching(page);

  await openApplicationAsCompany(page);
  const comparison = page.getByRole("region", { name: "Comparación de competencias" });
  await expect(comparison.getByText("2 de 2 obligatorias y 1 de 1 deseables")).toBeVisible();
  await expect(comparison.getByText(/una persona debe revisar el perfil completo/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Pasar a revisión" })).toBeVisible();
  await expectNoHorizontalScroll(page);
  await expectNoAxeViolations(page);
});

test("a storage failure explains what to do and keeps the comparison off", async ({ page }) => {
  await signInAsCandidate(page);
  await openMatching(page);
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new Error("sin espacio");
    };
  });
  await consentBox(page).click();
  await page.getByRole("button", { name: "Activar comparación" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "No se pudo guardar en este navegador." })).toBeVisible();
  await expect(page.getByRole("region", { name: "Comparación por vacante" })).toHaveCount(0);
});
