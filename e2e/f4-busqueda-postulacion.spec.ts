import { expect, test } from "@playwright/test";
import { STORAGE_KEY } from "../src/shared/storage/storage-key";
import {
  expectNoAxeViolations,
  expectNoHorizontalScroll,
  signInWithDemoAccount,
} from "./support";

// F4 (issue #4): el candidato busca, filtra, abre el detalle, se postula (A.6), ve el estado y puede retirarse.

const REMOTE_JOB =
  "Desarrollador/a frontend React para software de cooperativas";
const HYBRID_JOB = "Desarrollador/a web junior para sistemas de trazabilidad";

test("a candidate filters jobs, applies with consent, sees the status and withdraws", async ({
  page,
}) => {
  await page.goto("/ingresar");
  await signInWithDemoAccount(page, "Candidata graduada");
  await expect(page).toHaveURL(/\/candidato$/);

  const results = page.getByRole("region", { name: "Todas las vacantes" });
  await results.getByLabel("Modalidad").selectOption("remoto");
  await expect(
    results.getByRole("link", { name: new RegExp(REMOTE_JOB) }),
  ).toBeVisible();
  await expect(
    results.getByRole("link", { name: new RegExp(HYBRID_JOB) }),
  ).toHaveCount(0);

  await results.getByLabel("Cantón").selectOption("Paján");
  await expect(
    results.getByText("Ninguna vacante coincide con tu búsqueda."),
  ).toBeVisible();
  await results.getByRole("button", { name: "Quitar filtros" }).first().click();
  await expect(
    results.getByRole("link", { name: new RegExp(HYBRID_JOB) }),
  ).toBeVisible();

  await results.getByLabel("Modalidad").selectOption("remoto");
  await results.getByRole("link", { name: new RegExp(REMOTE_JOB) }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: REMOTE_JOB }),
  ).toBeVisible();
  await expectNoHorizontalScroll(page);

  // El atajo del celular dice qué hay en el panel: antes y después de postular.
  const shortcut = page.locator('a[href="#postulacion"]');
  await expect(shortcut).toHaveText("Ir a postular");
  await page.getByRole("button", { name: "Postularme" }).click();
  await expect(
    page.getByText(
      "Para postular debes autorizar que la empresa vea tu perfil",
    ),
  ).toBeVisible();
  await expect(
    page.getByRole("checkbox", {
      name: /autorizo que esta empresa vea mi perfil/,
    }),
  ).toBeFocused();
  await expectNoHorizontalScroll(page);
  await expectNoAxeViolations(page);

  await page
    .getByLabel("Carta de presentación")
    .fill("Hice mi proyecto de titulación con React y TypeScript.");
  await page
    .getByRole("checkbox", { name: /autorizo que esta empresa vea mi perfil/ })
    .click();
  await page.getByRole("button", { name: "Postularme" }).click();
  await expect(
    page.getByText("Postulación enviada. La empresa ya puede ver tu perfil."),
  ).toBeVisible();
  const panel = page.getByRole("region", { name: "Postulación" });
  await expect(panel.getByText("Enviada", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Postularme" })).toHaveCount(0);
  await expect(shortcut).toHaveText("Ver tu postulación");

  await page.goto("/candidato");
  const mine = page.getByRole("region", { name: "Tus postulaciones" });
  await expect(
    mine.getByRole("link", { name: new RegExp(REMOTE_JOB) }),
  ).toBeVisible();
  await mine.getByRole("link", { name: new RegExp(REMOTE_JOB) }).click();

  await page.getByRole("button", { name: "Retirar postulación" }).click();
  await page.getByRole("button", { name: "Sí, retirar" }).click();
  await expect(page.getByText("Retiraste tu postulación.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Postularme" })).toBeVisible();
});

test("a visitor opens a job, signs in to apply and returns to the same job", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: new RegExp(HYBRID_JOB) }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: HYBRID_JOB }),
  ).toBeVisible();
  await page.waitForLoadState("networkidle");
  await expectNoHorizontalScroll(page);
  await expectNoAxeViolations(page);

  await page.getByRole("link", { name: "Ingresar para postular" }).click();
  await signInWithDemoAccount(page, "Candidata graduada");
  await expect(page).toHaveURL(/\/vacantes\/j-1$/);
  // La candidata de prueba ya postuló a esta vacante en la semilla: ve su estado y no un segundo formulario.
  await expect(
    page
      .getByRole("region", { name: "Postulación" })
      .getByText("Enviada", { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Postularme" })).toHaveCount(0);
});

test("an unknown job shows a way back to open jobs", async ({ page }) => {
  await page.goto("/vacantes/no-existe");
  await expect(
    page.getByRole("heading", { name: "No encontramos esta vacante" }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Ver vacantes abiertas" }),
  ).toBeVisible();
});

test("an unknown route explains the error and offers a recovery path", async ({ page }) => {
  await page.goto("/ruta-inexistente");
  await expect(page.getByRole("heading", { name: "No encontramos esta página" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Volver a las vacantes" })).toHaveAttribute("href", "/");
});

test("empty fictitious data explains when companies and jobs will appear", async ({ page }) => {
  await page.addInitScript((storageKey) => {
    window.localStorage.setItem(
      storageKey,
      JSON.stringify({
        schemaVersion: 1,
        settings: { basicSalary: 482, companyReviewHours: 48, termsVersion: "1.0", privacyVersion: "1.0" },
        users: [],
        consents: [],
        emailVerifications: [],
        session: null,
        pendingSecondFactor: null,
        companies: [],
        candidates: [],
        jobs: [],
        applications: [],
        audit: [],
      }),
    );
  }, STORAGE_KEY);
  await page.goto("/");
  await expect(page.getByText("No hay vacantes abiertas por ahora. Vuelve pronto.")).toBeVisible();
  await expect(page.getByText("Aún no hay empresas verificadas.")).toBeVisible();
});

test("a corrupt local database is announced and can be restored with fictitious data", async ({ page }) => {
  await page.addInitScript((storageKey) => {
    window.localStorage.setItem(storageKey, "{");
  }, STORAGE_KEY);
  await page.goto("/");

  const notice = page.getByRole("alert").filter({ hasText: "No pudimos leer los datos guardados" });
  await expect(notice).toBeVisible();
  await notice.getByRole("button", { name: "Usar datos ficticios" }).click();
  await expect(notice).toHaveCount(0);
  await expect(page.getByRole("heading", { name: /Empleo y prácticas para estudiantes/ })).toBeVisible();
});

test("blocked local storage offers a retry and a temporary fictitious-data fallback", async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => {
      throw new DOMException("Acceso bloqueado", "SecurityError");
    };
  });
  await page.goto("/");

  const notice = page.getByRole("alert").filter({ hasText: "El navegador no permitió leer o guardar los datos" });
  await expect(notice).toBeVisible();
  await expect(page.getByRole("heading", { name: /Empleo y prácticas para estudiantes/ })).toBeVisible();
  await notice.getByRole("button", { name: "Reintentar lectura" }).click();
  await expect(notice).toBeVisible();
  await notice.getByRole("button", { name: "Usar datos ficticios" }).click();
  await expect(notice).toHaveCount(0);
});
