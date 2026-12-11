import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3107);

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  reporter: [["list"]],
  // El servidor de desarrollo compila cada ruta la primera vez; damos margen a la navegación.
  expect: { timeout: 15_000 },
  timeout: 90_000,
  workers: process.env.CI ? 1 : 2,
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    // Usa el Chrome instalado en la máquina; en CI se instala con `npx playwright install chromium`.
    channel: process.env.CI ? undefined : "chrome",
  },
  projects: [
    { name: "movil-360", use: { ...devices["Pixel 7"], viewport: { width: 360, height: 780 } } },
    { name: "escritorio", use: { viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    command: `npx next dev -p ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: true,
  },
});
