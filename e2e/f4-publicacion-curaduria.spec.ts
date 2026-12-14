import { expect, test, type Page } from "@playwright/test";
import { expectNoAxeViolations, expectNoHorizontalScroll, signInWithDemoAccount } from "./support";

const title = "Analista de soporte ficticio";
const reason = "Aclara el horario de la jornada laboral.";

function date(offset: number) {
  const now = new Date(Date.now() + offset * 86_400_000);
  return new Intl.DateTimeFormat("es-EC", {
    timeZone: "America/Guayaquil", day: "2-digit", month: "2-digit", year: "numeric",
  }).format(now);
}

async function signIn(page: Page, label: string, home: RegExp) {
  await page.goto("/ingresar");
  await signInWithDemoAccount(page, label);
  if (label === "Gestora de carrera") {
    const code = (await page.locator("strong.font-mono").textContent()) ?? "";
    await page.getByLabel("Código de verificación").fill(code);
    await page.getByRole("button", { name: "Confirmar e ingresar" }).click();
  }
  await expect(page).toHaveURL(home);
}

async function signOut(page: Page) {
  await page.goto("/salir");
  await expect(page).toHaveURL(/\/$/);
}

async function confirm(page: Page) {
  await page.getByRole("alertdialog").getByRole("button", { name: "Confirmar" }).click();
}

async function audit(page: Page) {
  await expectNoHorizontalScroll(page);
  await expectNoAxeViolations(page);
}

test("la empresa pendiente no accede al formulario ni por enlace directo", async ({ page }) => {
  await signIn(page, "Empresa pendiente", /\/empresa$/);
  await expect(page.getByText(/Publicar vacantes se habilita cuando la empresa esté aprobada/)).toBeVisible();
  await expect(page.getByRole("link", { name: "Nueva vacante" })).toHaveCount(0);
  await page.goto("/empresa/vacantes/nueva");
  await expect(page.getByRole("heading", { name: "Publicación no habilitada" })).toBeVisible();
  await expect(page.getByLabel("Título de la vacante")).toHaveCount(0);
  await audit(page);
});

test("una empresa envía, corrige y ve su vacante publicada tras la curaduría", async ({ page }) => {
  await signIn(page, "Empresa aprobada", /\/empresa$/);
  await page.getByRole("link", { name: "Nueva vacante" }).click();
  await expect(page.getByRole("heading", { name: "Nueva vacante" })).toBeVisible();
  await page.getByRole("button", { name: "Continuar" }).click();
  await expect(page.getByLabel("Título de la vacante")).toBeFocused();
  await audit(page);
  await page.getByLabel("Título de la vacante").fill(title);
  await page.getByLabel("Área").fill("Tecnología");
  await page.getByLabel("Tipo de vacante").selectOption("empleo");
  await page.getByLabel("Número de plazas").fill("2");
  await page.getByLabel("Descripción").fill("Atender incidencias de un equipo de demostración y documentar su resolución.");
  await page.getByRole("button", { name: "Continuar" }).click();
  await audit(page);
  await page.getByLabel("Carreras ULEAM").selectOption("Ingeniería de Software");
  await page.getByRole("button", { name: "Añadir carrera" }).click();
  await page.getByLabel("Formación mínima").fill("Último nivel");
  await page.getByLabel("Experiencia mínima").fill("Sin experiencia");
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByLabel("Modalidad").selectOption("hibrido");
  await page.getByLabel("Cantón").selectOption("Manta");
  await page.getByLabel("Tipo de contrato").selectOption("Plazo fijo");
  await page.getByLabel("Jornada").fill("Tiempo completo");
  await page.getByLabel("Salario mínimo").fill("400");
  await page.getByLabel("Salario máximo").fill("720,50");
  await page.getByLabel("Inicio de postulaciones").fill(date(-1));
  await page.getByLabel("Cierre de postulaciones").fill(date(10));
  await page.getByRole("button", { name: "Guardar borrador" }).click();
  await expect(page.getByText(/El monto no puede ser menor que el SBU/)).toBeVisible();
  await audit(page);
  await page.getByLabel("Salario mínimo").fill("650.00");
  await page.getByRole("button", { name: "Guardar borrador" }).click();
  await expect(page.getByText("Borrador guardado.")).toBeVisible();
  const draftLink = page.getByRole("link", { name: "Ver vacante" });
  const companyPath = await draftLink.getAttribute("href");
  if (!companyPath) throw new Error("El borrador no tiene enlace al detalle.");
  const detailUrl = new URL(companyPath, page.url());
  await draftLink.click();
  await expect(page).toHaveURL(detailUrl.href);
  const publicPath = companyPath.replace(/^\/empresa/, "");
  await page.reload();
  await page.getByRole("link", { name: "Editar borrador" }).click();
  await expect(page.getByLabel("Título de la vacante")).toHaveValue(title);
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByRole("button", { name: "Continuar" }).click();
  const declaration = page.getByRole("checkbox", { name: /Confirmo que la vacante/ });
  await expect(declaration).not.toBeChecked();
  await declaration.check();
  await page.getByRole("button", { name: "Enviar a revisión" }).click();
  await confirm(page);
  await expect(page.getByText("Vacante enviada a revisión.")).toBeVisible();
  await page.goto(publicPath);
  await expect(page.getByRole("heading", { name: "No encontramos esta vacante" })).toBeVisible();

  await signOut(page);
  await signIn(page, "Gestora de carrera", /\/admin$/);
  const queue = page.getByRole("region", { name: "Vacantes en curaduría" });
  const decision = queue.getByRole("combobox", { name: "Decisión", exact: true });
  await queue.getByRole("button", { name: `Revisar vacante: ${title}` }).click();
  await queue.getByRole("button", { name: "Registrar decisión" }).click();
  await expect(decision).toBeFocused();
  await decision.selectOption("observada");
  await queue.getByLabel("Motivo de la decisión").fill(reason);
  await audit(page);
  await queue.getByRole("button", { name: "Registrar decisión" }).click();
  await confirm(page);
  await expect(queue.getByText("Vacante observada.")).toBeVisible();

  await signOut(page);
  await signIn(page, "Empresa aprobada", /\/empresa$/);
  await page.goto(companyPath);
  await expect(page.getByText(reason)).toBeVisible();
  await page.getByRole("link", { name: "Corregir vacante" }).click();
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByRole("button", { name: "Continuar" }).click();
  await page.getByLabel("Jornada").fill("Tiempo completo de lunes a viernes");
  await page.getByRole("checkbox", { name: /Confirmo que la vacante/ }).check();
  await page.getByRole("button", { name: "Enviar a revisión" }).click();
  await confirm(page);
  await expect(page.getByText("Vacante enviada a revisión.")).toBeVisible();

  await signOut(page);
  await signIn(page, "Gestora de carrera", /\/admin$/);
  await queue.getByRole("button", { name: `Revisar vacante: ${title}` }).click();
  await decision.selectOption("publicada");
  await queue.getByLabel("Motivo de la decisión").fill("Los campos solicitados están completos.");
  await queue.getByRole("button", { name: "Registrar decisión" }).click();
  await confirm(page);
  await expect(queue.getByText("Vacante publicada.")).toBeVisible();
  await page.goto(publicPath);
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await audit(page);
});
