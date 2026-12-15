import { expect, test } from "@playwright/test";
import { signInWithDemoAccount } from "./support";

const STEPS = 45;

// WCAG 2.4.11: al recorrer con el teclado, ni el encabezado fijo ni la barra inferior tapan el elemento con foco.
for (const key of ["Tab", "Shift+Tab"] as const) {
  test(`keyboard focus is never hidden behind the fixed bars with ${key}`, async ({ page }) => {
    await page.goto("/ingresar");
    await signInWithDemoAccount(page, "Candidata graduada");
    await expect(page).toHaveURL(/\/candidato$/);
    await expect(page.getByRole("region", { name: "Todas las vacantes" }).getByRole("link").first()).toBeVisible();
    if (key === "Shift+Tab") await page.getByRole("contentinfo").getByRole("link").last().focus();

    const hidden: string[] = [];
    for (let step = 0; step < STEPS; step += 1) {
      await page.keyboard.press(key);
      const covered = await page.evaluate(() => {
        const element = document.activeElement;
        if (!element?.closest("main, footer") || element.id === "contenido") return null;
        const focus = element.getBoundingClientRect();
        const top = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
        const bar = document.querySelector("[data-tab-bar]")?.getBoundingClientRect();
        const bottom = bar && bar.height > 0 ? bar.top : window.innerHeight;
        const isHidden = focus.bottom <= top || focus.top >= bottom;
        return isHidden ? (element.getAttribute("aria-label") ?? element.textContent ?? element.id) : null;
      });
      if (covered) hidden.push(covered.trim().slice(0, 60));
    }
    expect(hidden).toEqual([]);
  });
}
