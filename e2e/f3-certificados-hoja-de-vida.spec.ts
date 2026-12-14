import { readFile } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";
import {
  expectNoAxeViolations,
  expectNoHorizontalScroll,
  signInWithDemoAccount,
} from "./support";

// F3 (issue #2): certificados con verificación simulada en 48 horas laborables (fase 4 del SOP)
// y hoja de vida estandarizada en PDF generada desde el perfil. Archivos ficticios creados en memoria.

const MB = 1024 * 1024;
const VALENTINA_CEDULA = "1301234561";
const SMALL_PDF = {
  name: "curso-react-ficticio.pdf",
  mimeType: "application/pdf",
  buffer: Buffer.from("%PDF-1.4\n% Certificado ficticio de prueba\n%%EOF\n"),
};

async function openProfileAsDemoCandidate(page: Page) {
  await page.goto("/ingresar?siguiente=%2Fcandidato%2Fperfil");
  await signInWithDemoAccount(page, "Candidata graduada");
  await expect(page).toHaveURL(/\/candidato\/perfil$/);
}

test("the demo candidate uploads a certificate, sees the 48 business hours deadline, fixes file errors and removes it", async ({
  page,
}) => {
  await openProfileAsDemoCandidate(page);
  const section = page.getByRole("region", { name: "Certificados" });
  const items = section.getByRole("listitem");
  const upload = section.getByLabel(/Agregar un certificado/);
  await expect(section.getByText(/48 horas laborables \(lunes a viernes, 08:00 a 16:00, sin contar feriados\)/)).toBeVisible();

  // La semilla trae el título ya verificado.
  await expect(items).toHaveCount(1);
  await expect(items.first().getByText("titulo-ingenieria-software.pdf")).toBeVisible();
  await expect(items.first().getByText("Verificado")).toBeVisible();

  // PDF válido: queda en verificación con el plazo visible y aviso de éxito.
  await upload.setInputFiles(SMALL_PDF);
  await expect(page.getByText(/Subiste «curso-react-ficticio\.pdf»/)).toBeVisible();
  const added = items.filter({ hasText: "curso-react-ficticio.pdf" });
  await expect(added.getByText("En verificación")).toBeVisible();
  await expect(added.getByText(/^Respuesta hasta el \d{2}\/\d{2}\/\d{4} a las \d{2}:\d{2}/)).toBeVisible();
  await expect(added.getByText(/^PDF · 1 KB · Subido el \d{2}\/\d{2}\/\d{4}$/)).toBeVisible();
  await expect(items).toHaveCount(2);
  await expectNoHorizontalScroll(page);
  await expectNoAxeViolations(page);

  // Imagen de más de 2 MB: error junto al campo, con foco en él, y no se agrega nada.
  await upload.setInputFiles({ name: "diploma-escaneado.png", mimeType: "image/png", buffer: Buffer.alloc(2.5 * MB) });
  await expect(section.getByRole("alert")).toHaveText(
    "No se agregó «diploma-escaneado.png». La imagen pesa 2,5 MB; el máximo es 2 MB.",
  );
  await expect(upload).toBeFocused();
  await expect(upload).toHaveAttribute("aria-invalid", "true");
  await expect(items).toHaveCount(2);

  // Otro formato: pide PDF, JPG o PNG. Repetir el mismo archivo vuelve a crear el aviso para que se anuncie otra vez.
  const gif = { name: "animacion.gif", mimeType: "image/gif", buffer: Buffer.from("GIF89a") };
  const gifError = "No se agregó «animacion.gif». Sube el certificado en PDF, JPG o PNG.";
  await upload.setInputFiles(gif);
  await expect(section.getByRole("alert")).toHaveText(gifError);
  const firstAlert = await section.getByRole("alert").elementHandle();
  await upload.setInputFiles(gif);
  await expect.poll(() => firstAlert?.evaluate((node) => node.isConnected)).toBe(false);
  await expect(section.getByRole("alert")).toHaveText(gifError);
  await upload.setInputFiles({
    name: "certificado.docx",
    mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    buffer: Buffer.from("PK ficticio"),
  });
  await expect(section.getByRole("alert")).toHaveText("No se agregó «certificado.docx». Sube el certificado en PDF, JPG o PNG.");
  await expect(items).toHaveCount(2);
  await expectNoHorizontalScroll(page);
  await expectNoAxeViolations(page);

  // Quitar con confirmación: cancelar devuelve el foco; confirmar lo quita y deja el foco en el campo para agregar otro.
  const remove = section.getByRole("button", { name: "Quitar curso-react-ficticio.pdf" });
  await remove.click();
  await expect(page.getByRole("alertdialog", { name: "¿Quitar este certificado?" })).toBeVisible();
  await page.getByRole("button", { name: "Cancelar" }).click();
  await expect(remove).toBeFocused();
  await expect(items).toHaveCount(2);
  await remove.click();
  await page.getByRole("button", { name: "Sí, quitar" }).click();
  await expect(page.getByText("Quitaste «curso-react-ficticio.pdf» de tu perfil.")).toBeVisible();
  await expect(items).toHaveCount(1);
  await expect(upload).toBeFocused();

  // Lo subido queda en la base: tras recargar sigue solo el título verificado.
  await page.reload();
  await expect(page.getByRole("region", { name: "Certificados" }).getByRole("listitem")).toHaveCount(1);
});

test("reaching the 10 certificate limit hides the field and keeps focus on the limit message", async ({ page }) => {
  await openProfileAsDemoCandidate(page);
  const section = page.getByRole("region", { name: "Certificados" });
  const items = section.getByRole("listitem");
  const upload = section.getByLabel(/Agregar un certificado/);
  await expect(items).toHaveCount(1);

  for (let count = 2; count <= 10; count += 1) {
    await upload.setInputFiles({ ...SMALL_PDF, name: `curso-ficticio-${count}.pdf` });
    await expect(items).toHaveCount(count);
  }
  await expect(upload).toHaveCount(0);
  const limit = section.getByText("Llegaste al máximo de 10 certificados. Quita uno para subir otro.");
  await expect(limit).toBeFocused();
  await expectNoAxeViolations(page);

  // Al quitar uno vuelve el campo y el foco queda en él.
  await section.getByRole("button", { name: "Quitar curso-ficticio-10.pdf" }).click();
  await page.getByRole("button", { name: "Sí, quitar" }).click();
  await expect(section.getByLabel(/Agregar un certificado/)).toBeFocused();
});

test("the demo candidate downloads a standard CV as a real PDF without the cédula", async ({ page }) => {
  await openProfileAsDemoCandidate(page);
  const section = page.getByRole("region", { name: "Hoja de vida" });
  await expect(section.getByText(/no incluye tu cédula ni tu fecha de nacimiento/)).toBeVisible();
  await expectNoHorizontalScroll(page);
  await expectNoAxeViolations(page);

  const downloadEvent = page.waitForEvent("download");
  await section.getByRole("button", { name: "Descargar hoja de vida" }).click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toBe("hoja-de-vida-valentina-alejandra-zambrano-mendoza.pdf");
  await expect(page.getByText("Se descargó tu hoja de vida: hoja-de-vida-valentina-alejandra-zambrano-mendoza.pdf.")).toBeVisible();

  const pdf = (await readFile(await download.path())).toString("latin1");
  expect(pdf.startsWith("%PDF-")).toBe(true);
  expect(pdf.trimEnd().endsWith("%%EOF")).toBe(true);
  expect(pdf).toContain("Valentina Alejandra Zambrano Mendoza");
  expect(pdf).toContain("titulo-ingenieria-software.pdf: Verificado");
  expect(pdf).not.toContain(VALENTINA_CEDULA);
});

test("a new candidate without a profile is told what to complete before uploading or downloading", async ({ page }) => {
  const email = `certificados.${Date.now()}@demo.ec`;
  const password = "Prueba*2026x";
  await page.goto("/registro");
  await page.getByLabel("Nombres").fill("Daniela Sofía");
  await page.getByLabel("Apellidos").fill("Pinargote Vera");
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByLabel("Repite la contraseña").fill(password);
  await page.getByRole("checkbox", { name: /Acepto los términos/ }).click();
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(page).toHaveURL(/verificar-correo/);
  await page.goto("/ingresar");
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await page.getByRole("button", { name: "Enviarme un nuevo enlace" }).click();
  await page.getByRole("button", { name: "Verificar mi correo" }).click();
  await expect(page.getByText("Tu correo quedó verificado.")).toBeVisible();
  await page.goto("/ingresar?siguiente=%2Fcandidato%2Fperfil");
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await expect(page).toHaveURL(/\/candidato\/perfil$/);

  const certificates = page.getByRole("region", { name: "Certificados" });
  await expect(certificates.getByText("Para subir certificados primero guarda tus datos personales")).toBeVisible();
  await expect(certificates.getByLabel(/Agregar un certificado/)).toHaveCount(0);
  const resume = page.getByRole("region", { name: "Hoja de vida" });
  await expect(resume.getByText("Te falta: Datos personales, Formación, Competencias y Experiencia.")).toBeVisible();
  await expect(resume.getByRole("button", { name: "Descargar hoja de vida" })).toHaveCount(0);
  await expectNoHorizontalScroll(page);
  await expectNoAxeViolations(page);
});
