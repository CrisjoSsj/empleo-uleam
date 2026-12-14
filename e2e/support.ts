import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

// Ayudas comunes de las pruebas E2E: 360 px sin scroll horizontal, axe WCAG 2.2 AA e ingreso con cuentas de prueba.

export async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

export async function expectNoAxeViolations(page: Page) {
  // axe mide el estado final que la persona ve al terminar la entrada escalonada (.rise) y los avisos;
  // a medio camino la opacidad baja el contraste. Es lo mismo que hace Playwright con animations: "disabled".
  await page.addStyleTag({
    content:
      "*,*::before,*::after{animation-duration:0s!important;animation-delay:0s!important;transition-duration:0s!important;transition-delay:0s!important}",
  });
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  // Next completa los metadatos de la ruta después de mostrar el contenido.
  await expect(page).toHaveTitle(/\S/);
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
}

// Ingresa con una cuenta de prueba desde el formulario actual de /ingresar.
export async function signInWithDemoAccount(page: Page, label: string) {
  await page.getByRole("button", { name: `Usar esta cuenta: ${label}` }).click();
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
}
