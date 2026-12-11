import AxeBuilder from "@axe-core/playwright";
import { expect, type Page } from "@playwright/test";

// Ayudas comunes de las pruebas E2E: 360 px sin scroll horizontal, axe WCAG 2.2 AA e ingreso con cuentas de prueba.

export async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
}

export async function expectNoAxeViolations(page: Page) {
  // La entrada escalonada (.rise) anima la opacidad; axe mediría el contraste a medio camino.
  // Se ignoran las animaciones infinitas (el punto "en vivo"), que nunca terminan.
  await page.waitForFunction(() =>
    document
      .getAnimations()
      .every((animation) => animation.playState !== "running" || animation.effect?.getTiming().iterations === Infinity),
  );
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
