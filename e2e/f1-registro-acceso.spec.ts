import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// F1 (rúbrica): crear cuenta, verificar correo (simulado), iniciar y cerrar sesión, aceptar términos.

async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}

test("a candidate registers, verifies the email, signs in and signs out", async ({ page }) => {
  const email = `e2e.${Date.now()}@demo.ec`;

  await page.goto("/registro");
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(page.getByText("Para continuar debes aceptar esta autorización.")).toBeVisible();
  await expect(page.getByLabel("Nombres")).toBeFocused();

  await page.getByLabel("Nombres").fill("Andrea Paola");
  await page.getByLabel("Apellidos").fill("Vera Quijije");
  await page.getByLabel("Correo electrónico").fill(email.toUpperCase());
  await page.getByLabel("Contraseña", { exact: true }).fill("Prueba*2026x");
  await page.getByLabel("Repite la contraseña").fill("Prueba*2026x");
  await page.getByRole("checkbox", { name: /Acepto los términos/ }).click();
  await expectNoHorizontalScroll(page);
  await page.getByRole("button", { name: "Crear cuenta" }).click();

  await expect(page).toHaveURL(/verificar-correo/);
  await expect(page.getByText(email)).toBeVisible();

  await page.goto("/ingresar");
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill("Prueba*2026x");
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Aún no verificas tu correo" })).toBeVisible();

  await page.getByRole("button", { name: "Enviarme un nuevo enlace" }).click();
  await page.getByRole("button", { name: "Verificar mi correo" }).click();
  await expect(page.getByText("Tu correo quedó verificado.")).toBeVisible();

  await page.getByRole("link", { name: "Ingresar" }).last().click();
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill("Prueba*2026x");
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await expect(page).toHaveURL(/\/candidato$/);
  await expect(page.getByRole("heading", { name: "Encuentra tu próximo empleo" })).toBeVisible();

  await page.getByRole("button", { name: /Cuenta de Andrea/ }).click();
  await page.getByRole("menuitem", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto("/candidato");
  await expect(page).toHaveURL(/ingresar\?siguiente=%2Fcandidato/);
});

test("a wrong password shows a generic error without revealing the account", async ({ page }) => {
  await page.goto("/ingresar");
  await page.getByLabel("Correo electrónico").fill("candidato@demo.ec");
  await page.getByLabel("Contraseña", { exact: true }).fill("Incorrecta*2026");
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await expect(page.getByRole("alert").filter({ hasText: "El correo o la contraseña no coinciden" })).toBeVisible();
});

test("an administrator needs the 6-digit code and returns to the requested page", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/ingresar\?siguiente=%2Fadmin/);
  await page.getByRole("button", { name: "Usar esta cuenta: Gestora de carrera" }).click();
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();

  const code = (await page.locator("strong.font-mono").textContent()) ?? "";
  await page.getByLabel("Código de verificación").fill("000000" === code ? "111111" : "000000");
  await page.getByRole("button", { name: "Confirmar e ingresar" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "El código no coincide" })).toBeVisible();

  await page.getByLabel("Código de verificación").fill(code);
  await page.getByRole("button", { name: "Confirmar e ingresar" }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByText("Agroexportadora Valle del Portoviejo Cía. Ltda.")).toBeVisible();
});

test("public pages fit 360 px and pass axe WCAG 2.2 AA", async ({ page }) => {
  test.setTimeout(150_000);
  for (const path of ["/", "/registro", "/ingresar", "/privacidad", "/terminos"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await expectNoHorizontalScroll(page);
    await expectNoAxeViolations(page);
  }
});
