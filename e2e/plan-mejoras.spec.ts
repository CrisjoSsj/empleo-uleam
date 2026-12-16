import { expect, test, type Page } from "@playwright/test";
import { signInWithDemoAccount } from "./support";

async function signInAsAdmin(page: Page) {
  await page.goto("/ingresar");
  await signInWithDemoAccount(page, "Gestora de carrera");
  const code = (await page.locator("strong.font-mono").textContent()) ?? "";
  await page.getByLabel("Código de verificación").fill(code);
  await page.getByRole("button", { name: "Confirmar e ingresar" }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

async function signInAsCompany(page: Page, label: string) {
  await page.goto("/ingresar");
  await signInWithDemoAccount(page, label);
  await expect(page).toHaveURL(/\/empresa$/);
}

test("H06: aprobar una empresa pide confirmación y cancelar no la aprueba", async ({ page }) => {
  await signInAsAdmin(page);
  await page.getByRole("button", { name: /^Revisar Agroexportadora/ }).click();
  await page.getByRole("button", { name: "Iniciar revisión" }).click();
  await page.getByRole("button", { name: "Aprobar", exact: true }).click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toContainText("Valle del Portoviejo");
  await dialog.getByRole("button", { name: "Cancelar" }).click();
  await expect(page.getByRole("button", { name: "Aprobar", exact: true })).toBeVisible();
});

test("H09: lo escrito en una vacante nueva se recupera al volver", async ({ page }) => {
  await signInAsCompany(page, "Empresa aprobada");
  await page.goto("/empresa/vacantes/nueva");
  await page.getByLabel("Título de la vacante").fill("Asistente de datos ficticio");
  // Dentro de la aplicación el estado se conserva; se perdía al recargar o volver a abrir la página.
  await page.goto("/empresa");
  await page.goto("/empresa/vacantes/nueva");
  await expect(page.getByLabel("Título de la vacante")).toHaveValue("Asistente de datos ficticio");
  await expect(page.getByText("Recuperamos lo que habías escrito.")).toBeVisible();
  await page.getByRole("button", { name: "Empezar de cero" }).click();
  await expect(page.getByLabel("Título de la vacante")).toHaveValue("");
  await page.reload();
  await expect(page.getByLabel("Título de la vacante")).toHaveValue("");
});

test("H11: el registro observado se abre con los datos enviados", async ({ page }) => {
  await signInAsAdmin(page);
  await page.getByRole("button", { name: /^Revisar Agroexportadora/ }).click();
  await page.getByRole("button", { name: "Iniciar revisión" }).click();
  await page.getByLabel("Motivo o comentarios").fill("Corrige el nombramiento del representante.");
  await page.getByRole("button", { name: "Observar", exact: true }).click();
  await page.goto("/salir");
  await expect(page).toHaveURL(/\/$/);
  // La semilla no trae una empresa observada con cuenta de prueba: se asigna una a la empresa pendiente.
  await page.evaluate(() => {
    for (const [key, value] of Object.entries(window.localStorage)) {
      if (!value.includes('"companies"')) continue;
      const db = JSON.parse(value);
      const owner = db.users.find((user: { email: string }) => user.email === "pendiente@demo.ec");
      const company = db.companies.find((item: { ruc: string }) => item.ruc === "1390087654001");
      company.ownerUserId = owner.id;
      window.localStorage.setItem(key, JSON.stringify(db));
    }
  });
  await page.reload();
  await signInAsCompany(page, "Empresa pendiente");
  await page.goto("/empresa/registro");
  await expect(page.getByRole("heading", { name: "Corrige tu registro de empresa" })).toBeVisible();
  await expect(page.getByLabel("RUC", { exact: true })).toHaveValue("1390087654001");
});
