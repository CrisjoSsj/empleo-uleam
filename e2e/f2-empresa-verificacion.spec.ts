import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// F2 (rúbrica): registrar empresa con datos y documentos; estados Pendiente, Aprobada o Rechazada;
// la empresa no puede publicar vacantes hasta estar Aprobada.

const PASSWORD = "Prueba*2026x";
const PDF = { name: "documento.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 ficticio") };

async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  expect(results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ") + " " + n.html.slice(0, 160)).join(", ")}`)).toEqual([]);
}

async function createCompanyAccount(page: Page, email: string) {
  await page.goto("/registro");
  await page.getByRole("radio", { name: /Busco talento/ }).check();
  await page.getByLabel("Nombres").fill("Rosa Elena");
  await page.getByLabel("Apellidos").fill("Mendoza Vera");
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(PASSWORD);
  await page.getByLabel("Repite la contraseña").fill(PASSWORD);
  await page.getByRole("checkbox", { name: /Acepto los términos/ }).click();
  await page.getByRole("button", { name: "Crear cuenta" }).click();
  await expect(page).toHaveURL(/verificar-correo/);
  await page.goto("/ingresar");
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await page.getByRole("button", { name: "Enviarme un nuevo enlace" }).click();
  await page.getByRole("button", { name: "Verificar mi correo" }).click();
  await expect(page.getByText("Tu correo quedó verificado.")).toBeVisible();
  await page.getByRole("link", { name: "Ingresar" }).last().click();
  await page.getByLabel("Correo electrónico").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  await expect(page).toHaveURL(/\/empresa$/);
}

test("a company registers by steps, shows field errors and ends as Pendiente without publishing", async ({ page }) => {
  await createCompanyAccount(page, `empresa.${Date.now()}@demo.ec`);
  await page.getByRole("link", { name: "Registrar mi empresa" }).click();
  await expect(page).toHaveURL(/empresa\/registro/);

  // Paso 1: errores junto al campo con la corrección esperada y foco en el primero.
  await page.getByRole("button", { name: "Siguiente" }).click();
  await expect(page.getByText("Elige el tipo de organización.")).toBeVisible();
  await expect(page.getByLabel("Tipo de organización")).toBeFocused();
  await page.getByLabel("RUC", { exact: true }).fill("1391234568002");
  await page.getByLabel("RUC", { exact: true }).blur();
  await expect(page.getByText("El RUC de sociedad privada termina en 001.")).toBeVisible();
  await expectNoAxeViolations(page);

  await page.getByLabel("Tipo de organización").selectOption("pyme");
  await page.getByLabel("RUC", { exact: true }).fill("1391234567001");
  await page.getByLabel("Razón social").fill("Mariscos del Pacífico S.A.");
  await page.getByLabel("Nombre comercial").fill("Mariscos del Pacífico");
  await page.getByRole("checkbox", { name: "Pesca y acuacultura" }).click();
  await page.getByLabel("Tamaño").selectOption("pequena");
  await page.getByLabel("Empleados").fill("20");
  await page.getByLabel("Año de fundación").fill("2015");
  await page.getByLabel("Descripción").fill("Empresa ficticia dedicada al procesamiento de productos del mar.");
  await page.getByRole("button", { name: "Siguiente" }).click();

  // Paso 2
  await page.getByLabel("Cantón").selectOption("Manta");
  await page.getByLabel("Dirección").fill("Av. 4 de Noviembre y calle 12");
  await page.getByLabel("Teléfono de la empresa").fill("052611222");
  await page.getByLabel("Correo institucional").fill("contacto@mariscos.example.ec");
  await page.getByLabel(/Sitio web/).fill("http://sin-https.example.ec");
  await page.getByRole("button", { name: "Siguiente" }).click();
  await expect(page.getByText("El enlace debe empezar con https://")).toBeVisible();
  await page.getByLabel(/Sitio web/).fill("https://mariscos.example.ec");
  await page.getByRole("button", { name: "Siguiente" }).click();

  // Paso 3
  await page.getByLabel("Cédula del representante").fill("1311234569");
  await page.getByLabel("Nombres y apellidos").fill("Rosa Mendoza");
  await page.getByLabel("Cargo").fill("Gerente general");
  await page.getByLabel("Correo del representante").fill("rosa@mariscos.example.ec");
  await page.getByLabel("Celular").fill("0991234567");
  await page.getByRole("button", { name: "Siguiente" }).click();

  // Paso 4: archivo que no es PDF y luego los tres válidos.
  await page.getByLabel("RUC (PDF)").setInputFiles({ name: "foto.png", mimeType: "image/png", buffer: Buffer.from("x") });
  await expect(page.getByText("Sube el documento en formato PDF.")).toBeVisible();
  await page.getByLabel("RUC (PDF)").setInputFiles(PDF);
  await page.getByLabel("Nombramiento del representante (PDF)").setInputFiles(PDF);
  await page.getByLabel("Cédula del representante (PDF)").setInputFiles(PDF);
  await page.getByRole("button", { name: "Siguiente" }).click();

  // Paso 5: la autorización llega sin premarcar.
  const authorization = page.getByRole("checkbox", { name: /Autorizo el tratamiento/ });
  await expect(authorization).not.toBeChecked();
  await page.getByRole("button", { name: "Enviar para verificación" }).click();
  await expect(page.getByText("Para continuar debes aceptar esta autorización.")).toBeVisible();
  // Solo falta la autorización: no debe aparecer el aviso sobre pasos anteriores.
  await expect(page.getByText("Hay campos por corregir en pasos anteriores")).toHaveCount(0);
  await authorization.click();
  await page.getByRole("button", { name: "Enviar para verificación" }).click();

  await expect(page).toHaveURL(/\/empresa$/);
  await expect(page.getByText("Pendiente", { exact: true })).toBeVisible();
  await expect(page.getByText("Publicar vacantes se habilita cuando la empresa esté aprobada.")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Tus vacantes" })).toHaveCount(0);
});

test("the administrator reviews a pending company: reason required, then observed", async ({ page }) => {
  await page.goto("/admin");
  await page.getByRole("button", { name: "Usar esta cuenta: Gestora de carrera" }).click();
  await page.getByRole("button", { name: "Ingresar", exact: true }).click();
  const code = (await page.locator("strong.font-mono").textContent()) ?? "";
  await page.getByLabel("Código de verificación").fill(code);
  await page.getByRole("button", { name: "Confirmar e ingresar" }).click();
  await expect(page).toHaveURL(/\/admin$/);

  await page.getByRole("button", { name: /^Revisar/ }).first().click();
  await page.getByRole("button", { name: "Iniciar revisión" }).click();
  await page.getByRole("button", { name: "Observar" }).click();
  await expect(page.getByText("Escribe un motivo de al menos 10 caracteres")).toBeVisible();
  await page.getByLabel("Motivo o comentarios").fill("Falta el nombramiento vigente del representante.");
  await page.getByRole("button", { name: "Observar" }).click();
  await expect(page.getByLabel("Motivo o comentarios")).toHaveCount(0);
});
