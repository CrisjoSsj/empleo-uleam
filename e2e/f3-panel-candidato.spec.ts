import { expect, test } from "@playwright/test";
import {
  expectNoAxeViolations,
  expectNoHorizontalScroll,
  signInWithDemoAccount,
} from "./support";

test("el panel de candidata muestra recomendaciones de su perfil y pasa axe", async ({ page }) => {
  await page.goto("/ingresar");
  await signInWithDemoAccount(page, "Candidata graduada");
  await expect(page).toHaveURL(/\/candidato$/);

  const recommendations = page.getByRole("region", { name: "Para Ingeniería de Software" });
  await expect(recommendations.getByRole("link").first()).toBeVisible();
  await expectNoHorizontalScroll(page);
  // La auditoría de la pantalla estable incluye el título que Next carga durante la navegación.
  await expect(page).toHaveTitle(/Mi búsqueda de empleo/);
  await expectNoAxeViolations(page);
});
