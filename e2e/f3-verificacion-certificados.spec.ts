import { expect, test, type Page } from "@playwright/test";
import { expectNoAxeViolations, expectNoHorizontalScroll, signInWithDemoAccount } from "./support";

// F3 (issue #2) con la fase 4 del SOP: la Unidad de Empleabilidad verifica u observa los certificados que sube la
// candidata, y ella ve el resultado en su perfil. Archivos ficticios creados en memoria.

const TO_VERIFY = "curso-excel-ficticio.pdf";
const TO_OBSERVE = "curso-ingles-ficticio.pdf";
const REASON = "El nombre del certificado no coincide con el de tu cédula. Sube una versión corregida.";
const CANDIDATE = "Valentina Alejandra Zambrano Mendoza";

const pdf = (name: string) => ({
  name,
  mimeType: "application/pdf",
  buffer: Buffer.from(`%PDF-1.4\n% ${name}\n%%EOF\n`),
});

async function signOut(page: Page, accountName: RegExp) {
  await page.getByRole("button", { name: accountName }).click();
  await page.getByRole("menuitem", { name: "Cerrar sesión" }).click();
  await expect(page).toHaveURL(/\/$/);
}

async function openCandidateProfile(page: Page) {
  await page.goto("/ingresar?siguiente=%2Fcandidato%2Fperfil");
  await signInWithDemoAccount(page, "Candidata graduada");
  await expect(page).toHaveURL(/\/candidato\/perfil$/);
  return page.getByRole("region", { name: "Certificados" });
}

async function signInAsAdmin(page: Page) {
  await page.goto("/ingresar?siguiente=%2Fadmin");
  await page.getByRole("button", { name: "Usar esta cuenta: Gestora de carrera" }).click();
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  const code = (await page.locator("strong.font-mono").textContent()) ?? "";
  await page.getByLabel("Código de verificación").fill(code);
  await page.getByRole("button", { name: "Confirmar e ingresar" }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

test("the unit verifies one certificate and observes another with a reason, and the candidate sees both results", async ({
  page,
}) => {
  // La candidata sube dos certificados: quedan en verificación.
  const candidateSection = await openCandidateProfile(page);
  const upload = candidateSection.getByLabel(/Agregar un certificado/);
  for (const name of [TO_VERIFY, TO_OBSERVE]) {
    await upload.setInputFiles(pdf(name));
    await expect(candidateSection.getByRole("listitem").filter({ hasText: name }).getByText("En verificación")).toBeVisible();
  }
  await signOut(page, /Cuenta de Valentina/);

  // La gestora los encuentra en la cola con la persona y el plazo.
  await signInAsAdmin(page);
  const queue = page.getByRole("region", { name: "Certificados por verificar" });
  await expect(queue.getByRole("listitem").filter({ hasText: TO_VERIFY }).getByText(CANDIDATE)).toBeVisible();
  await expect(queue.getByRole("listitem").filter({ hasText: TO_VERIFY }).getByText(/^Respuesta hasta el /)).toBeVisible();

  // Verificar pide confirmación y saca el certificado de la cola.
  await queue.getByRole("button", { name: `Revisar certificado: ${TO_VERIFY}, de ${CANDIDATE}` }).click();
  await queue.getByRole("button", { name: "Marcar como verificado" }).click();
  await expect(page.getByRole("alertdialog", { name: "¿Marcar este certificado como verificado?" })).toBeVisible();
  await page.getByRole("button", { name: "Confirmar" }).click();
  await expect(queue.getByRole("status")).toHaveText(`Marcaste como verificado «${TO_VERIFY}», de ${CANDIDATE}.`);
  await expect(queue.getByRole("listitem").filter({ hasText: TO_VERIFY })).toHaveCount(0);

  // Observar sin motivo muestra el error junto al campo; con motivo, confirma y sale de la cola.
  await queue.getByRole("button", { name: `Revisar certificado: ${TO_OBSERVE}, de ${CANDIDATE}` }).click();
  await queue.getByRole("button", { name: "Observar" }).click();
  const reason = queue.getByRole("textbox", { name: "Qué debe corregir" });
  await expect(reason).toBeFocused();
  await expect(reason).toHaveAttribute("aria-invalid", "true");
  await expectNoHorizontalScroll(page);
  await expectNoAxeViolations(page);
  await reason.fill(REASON);
  await queue.getByRole("button", { name: "Observar" }).click();
  await expect(page.getByRole("alertdialog", { name: "¿Observar este certificado?" })).toBeVisible();
  await page.getByRole("button", { name: "Confirmar" }).click();
  await expect(queue.getByRole("status")).toHaveText(`Observaste «${TO_OBSERVE}», de ${CANDIDATE}.`);
  await expect(queue.getByRole("listitem").filter({ hasText: TO_OBSERVE })).toHaveCount(0);
  await signOut(page, /Cuenta de Gabriela/);

  // La candidata ve un certificado verificado y el otro observado con qué corregir.
  const resultSection = await openCandidateProfile(page);
  const items = resultSection.getByRole("listitem");
  await expect(items.filter({ hasText: TO_VERIFY }).getByText("Verificado")).toBeVisible();
  const observed = items.filter({ hasText: TO_OBSERVE });
  await expect(observed.getByText("Observado")).toBeVisible();
  await expect(observed.getByText(`Qué corregir: ${REASON}`)).toBeVisible();
  await expectNoAxeViolations(page);
});
