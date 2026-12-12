import { expect, test } from "@playwright/test";
import { expectNoAxeViolations, expectNoHorizontalScroll } from "./support";

// F4 (rúbrica): el administrador consulta un tablero básico de indicadores.

async function signInAsAdmin(page: import("@playwright/test").Page, path: string) {
  await page.goto(path);
  await page.getByRole("button", { name: "Usar esta cuenta: Gestora de carrera" }).click();
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  const code = (await page.locator("strong.font-mono").textContent()) ?? "";
  await page.getByLabel("Código de verificación").fill(code);
  await page.getByRole("button", { name: "Confirmar e ingresar" }).click();
}

test("an administrator reads the indicators with text equivalents, in 360 px and without axe violations", async ({ page }) => {
  await signInAsAdmin(page, "/admin/indicadores");
  await expect(page).toHaveURL(/\/admin\/indicadores$/);
  await expect(page.getByRole("heading", { name: "Indicadores de la plataforma" })).toBeVisible();

  // Cada categoría muestra el total y cada estado con su cantidad en texto (no solo la barra de color).
  await expect(page.getByRole("heading", { name: "Verificación de empresas" })).toBeVisible();
  await expect(page.getByText("Tiempo medio de verificación")).toBeVisible();
  for (const title of ["Empresas por estado", "Vacantes por estado", "Postulaciones por estado"]) {
    const list = page.getByRole("list", { name: new RegExp(`^${title}: \\d+ en total`) });
    await expect(list).toBeVisible();
    await expect(list.getByText(/\d+ registros? · \d+ %/).first()).toBeVisible();
  }

  await expectNoHorizontalScroll(page);
  await expectNoAxeViolations(page);
});

test("the indicators menu entry is current only on its own page and the home keeps its own", async ({ page }) => {
  await signInAsAdmin(page, "/admin");
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("link", { name: "Inicio" }).first()).toHaveAttribute("aria-current", "page");
  await page.getByRole("link", { name: "Indicadores" }).first().click();
  await expect(page).toHaveURL(/\/admin\/indicadores$/);
  await expect(page.getByRole("link", { name: "Indicadores" }).first()).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("link", { name: "Inicio" }).first()).not.toHaveAttribute("aria-current", "page");
});

test("a visitor without session is sent to sign in", async ({ page }) => {
  await page.goto("/admin/indicadores");
  await expect(page).toHaveURL(/ingresar\?siguiente=%2Fadmin%2Findicadores/);
});

test("without data each block explains when numbers will appear and keeps passing axe", async ({ page }) => {
  await signInAsAdmin(page, "/admin/indicadores");
  await expect(page.getByRole("heading", { name: "Indicadores de la plataforma" })).toBeVisible();
  await page.evaluate(() => {
    const key = Object.keys(localStorage).find((item) => item.startsWith("empleo-uleam:db:"));
    if (!key) throw new Error("No hay base de datos simulada en localStorage.");
    const db = JSON.parse(localStorage.getItem(key) ?? "{}");
    localStorage.setItem(key, JSON.stringify({ ...db, companies: [], jobs: [], applications: [] }));
  });
  await page.reload();
  await expect(page.getByText("Aún no hay empresas registradas")).toBeVisible();
  await expect(page.getByText("Aún no hay vacantes")).toBeVisible();
  await expect(page.getByText("Aún no hay postulaciones")).toBeVisible();
  await expect(page.getByText("Sin datos").first()).toBeVisible();
  await expectNoHorizontalScroll(page);
  await expectNoAxeViolations(page);
});
