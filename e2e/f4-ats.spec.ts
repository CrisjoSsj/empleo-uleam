import { expect, test, type Page } from "@playwright/test";
import {
  expectNoAxeViolations,
  expectNoHorizontalScroll,
  signInWithDemoAccount,
} from "./support";

// F4 (issue #5): la empresa mueve la postulación por el embudo (A.7), la descarta con motivo o contrata (A.8)
// y el candidato ve el resultado.

const JOB = "Desarrollador/a web junior para sistemas de trazabilidad";
const CANDIDATE = "Valentina Alejandra Zambrano Mendoza";

async function openCandidateApplication(page: Page) {
  await page.goto("/ingresar");
  await signInWithDemoAccount(page, "Empresa aprobada");
  await expect(page).toHaveURL(/\/empresa$/);
  await page.getByRole("link", { name: new RegExp(JOB) }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: JOB }),
  ).toBeVisible();
  await page.getByRole("link", { name: new RegExp(CANDIDATE) }).click();
  await expect(
    page.getByRole("heading", { level: 1, name: CANDIDATE }),
  ).toBeVisible();
}

async function signInAsCandidate(page: Page) {
  await page.goto("/salir");
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/ingresar");
  await signInWithDemoAccount(page, "Candidata graduada");
  await expect(page).toHaveURL(/\/candidato$/);
}

test("a company takes an application from sent to hired and the candidate confirms", async ({
  page,
}) => {
  await openCandidateApplication(page);
  await page.waitForLoadState("networkidle");
  await expectNoHorizontalScroll(page);
  await expectNoAxeViolations(page);

  await page.getByRole("button", { name: "Pasar a revisión" }).click();
  await page.getByRole("button", { name: "Preseleccionar" }).click();

  await page.getByRole("button", { name: "Agendar entrevista" }).click();
  await expect(
    page.getByText("Elige una fecha y hora futuras para la entrevista."),
  ).toBeVisible();
  await page.getByLabel("Fecha y hora").fill("2027-01-10T10:00");
  await page.getByLabel("Modalidad").selectOption("Videollamada");
  await page
    .getByLabel("Lugar o enlace")
    .fill("Enlace de videollamada enviado por correo");
  await page.getByRole("button", { name: "Agendar entrevista" }).click();
  await expect(page.getByText(/Entrevista el 10\/01\/2027/)).toBeVisible();

  await page.getByRole("button", { name: "Hacer oferta" }).click();
  await page.getByLabel("Fecha de inicio").fill("2027-01-18");
  await page.getByLabel("Rango de remuneración").selectOption("$801 – $1.200");
  await page.getByRole("button", { name: "Registrar contratación" }).click();
  await page.getByRole("button", { name: "Sí, registrar" }).click();
  await expect(
    page.getByText("Pendiente de confirmar por el candidato."),
  ).toBeVisible();

  await page.getByRole("link", { name: "Volver a las postulaciones" }).click();
  // Next mantiene montada (oculta) la página anterior; se busca solo dentro de la franja de esta vacante.
  const hero = page.locator("section", { has: page.getByRole("heading", { level: 1, name: JOB }) });
  await expect(hero.getByText("Cerrada", { exact: true })).toBeVisible();
  await expect(hero.getByText("1 de 1 plaza cubierta")).toBeVisible();

  await signInAsCandidate(page);
  await page
    .getByRole("region", { name: "Tus postulaciones" })
    .getByRole("link", { name: new RegExp(JOB) })
    .click();
  await page.getByRole("button", { name: "Confirmar contratación" }).click();
  await expect(page.getByText(/Confirmaste la contratación el/)).toBeVisible();
});

test("a company discards with a catalog reason and the candidate sees it", async ({
  page,
}) => {
  await openCandidateApplication(page);

  await page.getByRole("button", { name: "Descartar postulación" }).click();
  await expect(
    page.getByText("Elige el motivo del descarte; el candidato lo verá."),
  ).toBeVisible();
  await expect(page.getByLabel("Motivo")).toBeFocused();

  await page
    .getByLabel("Motivo")
    .selectOption("No cumple las competencias obligatorias");
  await page.getByRole("button", { name: "Descartar postulación" }).click();
  await page.getByRole("button", { name: "Sí, descartar" }).click();
  await expect(
    page.getByText(
      "Motivo del descarte: No cumple las competencias obligatorias",
    ),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Pasar a revisión" }),
  ).toHaveCount(0);

  await signInAsCandidate(page);
  const mine = page.getByRole("region", { name: "Tus postulaciones" });
  await expect(mine.getByText("No seleccionada")).toBeVisible();
  await expect(
    mine.getByText("Motivo: No cumple las competencias obligatorias"),
  ).toBeVisible();
});

test("a company cannot open another company's application", async ({
  page,
}) => {
  await page.goto("/ingresar");
  await signInWithDemoAccount(page, "Empresa aprobada");
  await expect(page).toHaveURL(/\/empresa$/);
  await page.goto("/empresa/vacantes/j-6");
  await expect(
    page.getByRole("heading", { name: "No encontramos esta vacante" }),
  ).toBeVisible();
});
