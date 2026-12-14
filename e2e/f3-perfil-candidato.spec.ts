import { expect, test, type Locator, type Page } from "@playwright/test";
import {
  expectNoAxeViolations,
  expectNoHorizontalScroll,
  signInWithDemoAccount,
} from "./support";

// F3 (issue #1): perfil por competencias A.4.1–A.4.5 con porcentaje de avance, guardado parcial,
// validaciones A.1 junto al campo y consentimiento de visibilidad versionado y no premarcado.

const PASSWORD = "Prueba*2026x";
// Segunda cuenta de candidato de la semilla (misma contraseña que la cuenta de prueba de candidata).
const JORGE = { email: "jorge.cedeno@demo.ec", password: "Candidato*2026", cedula: "1310456783" };
const STORAGE_ERROR = "No se pudo guardar en este navegador.";

// Con cacheComponents, Next.js deja las rutas anteriores montadas y ocultas (Activity):
// los textos se buscan solo entre los visibles y los campos por rol (que ignora lo oculto).
function visible(locator: Locator) {
  return locator.filter({ visible: true });
}

function textbox(page: Page, name: string | RegExp) {
  return page.getByRole("textbox", { name, exact: typeof name === "string" });
}

function combobox(page: Page, name: string) {
  return page.getByRole("combobox", { name, exact: true });
}

function stepHeading(page: Page, title: string) {
  return page.getByRole("heading", { name: new RegExp(`^Paso \\d de 5: ${title}$`) });
}

async function openProfileAsDemoCandidate(page: Page) {
  await page.goto("/ingresar?siguiente=%2Fcandidato%2Fperfil");
  await signInWithDemoAccount(page, "Candidata graduada");
  await expect(page).toHaveURL(/\/candidato\/perfil$/);
}

// Hace fallar la próxima escritura de la base, como un navegador sin espacio, y después deja escribir normal.
async function failNextDatabaseWrite(page: Page) {
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (this: Storage, key: string, value: string) {
      if (this === window.localStorage && key.startsWith("empleo-uleam:db:")) {
        Storage.prototype.setItem = original;
        throw new DOMException("Almacenamiento lleno (simulado)", "QuotaExceededError");
      }
      original.call(this, key, value);
    };
  });
}

async function backToFirstStep(page: Page) {
  for (let index = 0; index < 4; index += 1) {
    await page.getByRole("button", { name: "Atrás" }).click();
  }
  await expect(stepHeading(page, "Datos personales")).toBeFocused();
}

test("the demo candidate completes the profile by steps, fixes field errors and ends visible at 100 %", async ({ page }) => {
  await page.goto("/ingresar");
  await signInWithDemoAccount(page, "Candidata graduada");
  await expect(page).toHaveURL(/\/candidato$/);
  const card = page.getByRole("region", { name: "Tu perfil" });
  await expect(card.getByText("80 % completo")).toBeVisible();
  await expect(card.getByText("No visible para empresas")).toBeVisible();
  await expect(page.getByText("Gratis para estudiantes y graduados ULEAM.")).toBeVisible();

  await page.getByRole("link", { name: "Mi perfil" }).click();
  await expect(page).toHaveURL(/\/candidato\/perfil$/);
  await expect(page.getByRole("progressbar", { name: "Avance de tu perfil" })).toHaveAttribute("aria-valuenow", "80");
  await expect(visible(page.getByText("Te falta: Disponibilidad y visibilidad."))).toBeVisible();
  // Retoma en la primera sección incompleta.
  await expect(stepHeading(page, "Disponibilidad y visibilidad")).toBeVisible();

  // A.4.1: cédula con dígito verificador incorrecto, error junto al campo y foco en él.
  await backToFirstStep(page);
  await textbox(page, "Cédula").fill("1301234562");
  await page.getByRole("button", { name: "Siguiente" }).click();
  await expect(page.getByText("El dígito verificador no coincide. Revisa que la cédula esté bien escrita.")).toBeVisible();
  await expect(textbox(page, "Cédula")).toBeFocused();
  await expectNoHorizontalScroll(page);
  await expectNoAxeViolations(page);
  await textbox(page, "Cédula").fill("1301234561");
  await page.getByRole("button", { name: "Siguiente" }).click();

  // A.4.2 y A.4.3 ya estaban guardadas.
  await expect(stepHeading(page, "Formación")).toBeFocused();
  await page.getByRole("button", { name: "Siguiente" }).click();
  await expect(stepHeading(page, "Competencias")).toBeFocused();
  await expect(page.getByRole("checkbox", { name: "React" })).toBeChecked();
  await expect(combobox(page, "Nivel de React")).toHaveValue("intermedio");
  await page.getByRole("button", { name: "Siguiente" }).click();

  // A.4.4: rango de fechas incoherente.
  await expect(stepHeading(page, "Experiencia")).toBeFocused();
  await textbox(page, "Fecha de fin").fill("01/01/2025");
  await page.getByRole("button", { name: "Siguiente" }).click();
  await expect(page.getByText("La fecha de fin no puede ser anterior a la de inicio.")).toBeVisible();
  await expect(textbox(page, "Fecha de fin")).toBeFocused();
  await textbox(page, "Fecha de fin").fill("30/07/2025");
  await page.getByRole("button", { name: "Siguiente" }).click();

  // A.4.5: disponibilidad y consentimiento opcional, sin premarcar y con versión.
  await expect(stepHeading(page, "Disponibilidad y visibilidad")).toBeFocused();
  await page.getByRole("button", { name: "Guardar perfil" }).click();
  await expect(page.getByText("Elige tu disponibilidad de la lista.")).toBeVisible();
  await combobox(page, "Disponibilidad").selectOption("inmediata");
  const visibility = page.getByRole("checkbox", { name: /Autorizo que las empresas verificadas vean mi perfil/ });
  await expect(visibility).not.toBeChecked();
  await expect(page.getByText(/versión 1\.0 \(diciembre de 2026\)/)).toBeVisible();
  await expectNoHorizontalScroll(page);
  await expectNoAxeViolations(page);
  await visibility.click();
  await page.getByRole("button", { name: "Guardar perfil" }).click();

  await expect(page).toHaveURL(/\/candidato$/);
  await expect(page.getByText("Tu perfil está completo y visible para las empresas.")).toBeVisible();
  await expect(card.getByText("100 % completo")).toBeVisible();
  await expect(card.getByText("Visible para empresas", { exact: true })).toBeVisible();
  await expect(card.getByRole("link", { name: "Editar perfil" })).toBeVisible();
  await expectNoHorizontalScroll(page);
  await expectNoAxeViolations(page);

  // Retirar la autorización con confirmación: el perfil sigue completo pero deja de ser visible.
  await card.getByRole("link", { name: "Editar perfil" }).click();
  for (let index = 0; index < 4; index += 1) {
    await page.getByRole("button", { name: "Siguiente" }).click();
  }
  const withdraw = page.getByRole("button", { name: "Retirar autorización" });
  await withdraw.click();
  await page.getByRole("button", { name: "Cancelar" }).click();
  await expect(withdraw).toBeFocused();
  await withdraw.click();
  await page.getByRole("button", { name: "Sí, retirar" }).click();
  await expect(page.getByText("Retiraste la autorización.")).toBeVisible();
  await expect(visible(page.getByText("No visible para empresas"))).toBeVisible();
  const consentAgain = page.getByRole("checkbox", { name: /Autorizo que las empresas verificadas/ });
  await expect(consentAgain).not.toBeChecked();
  // El botón que abrió la confirmación ya no existe: el foco queda en la casilla que lo reemplaza.
  await expect(consentAgain).toBeFocused();
});

test("save and continue later keeps valid data after a reload and rejects invalid data", async ({ page }) => {
  await openProfileAsDemoCandidate(page);
  await backToFirstStep(page);

  await textbox(page, "Celular").fill("0812345678");
  await page.getByRole("button", { name: "Guardar y seguir después" }).click();
  await expect(page.getByText("El celular debe empezar con 09.")).toBeVisible();
  await expect(textbox(page, "Celular")).toBeFocused();
  await expect(page.getByRole("status").filter({ hasText: "Guardado a las" })).toHaveCount(0);

  await textbox(page, "Celular").fill("0991112233");
  await page.getByRole("button", { name: "Guardar y seguir después" }).click();
  await expect(page.getByRole("status").filter({ hasText: /Guardado a las \d{2}:\d{2}/ })).toBeVisible();

  await page.reload();
  await expect(visible(page.getByText("80 % completo"))).toBeVisible();
  await expect(stepHeading(page, "Disponibilidad y visibilidad")).toBeVisible();
  await backToFirstStep(page);
  await expect(textbox(page, "Celular")).toHaveValue("0991112233");
});

test("returning to the profile through the app reloads saved data at the first incomplete step", async ({ page }) => {
  await openProfileAsDemoCandidate(page);
  await backToFirstStep(page);

  await textbox(page, "Celular").fill("0991112233");
  await page.getByRole("button", { name: "Guardar y seguir después" }).click();
  await expect(page.getByRole("status").filter({ hasText: /Guardado a las/ })).toBeVisible();
  // Un cambio sin guardar y con error, que no debe sobrevivir a la navegación.
  await textbox(page, "Cédula").fill("123");
  await textbox(page, "Celular").focus();
  await expect(page.getByText("La cédula debe tener 10 dígitos; escribiste 3.")).toBeVisible();

  // Sin recargar: Next.js conserva la página oculta (Activity), pero al volver debe retomar desde la base.
  await page.getByRole("link", { name: "Inicio", exact: true }).click();
  await expect(page).toHaveURL(/\/candidato$/);
  await page.getByRole("region", { name: "Tu perfil" }).getByRole("link", { name: "Completar perfil" }).click();
  await expect(page).toHaveURL(/\/candidato\/perfil$/);

  await expect(stepHeading(page, "Disponibilidad y visibilidad")).toBeVisible();
  await expect(visible(page.getByRole("status").filter({ hasText: /Guardado a las/ }))).toHaveCount(0);
  await backToFirstStep(page);
  await expect(textbox(page, "Cédula")).toHaveValue("1301234561");
  await expect(textbox(page, "Celular")).toHaveValue("0991112233");
  await expect(visible(page.getByText("La cédula debe tener 10 dígitos; escribiste 3."))).toHaveCount(0);
});

test("signing in as another candidate in another tab replaces the open profile with that person's data", async ({ page, context }) => {
  await openProfileAsDemoCandidate(page);
  await backToFirstStep(page);
  await expect(textbox(page, "Cédula")).toHaveValue("1301234561");

  // La sesión es la misma en todas las pestañas: ingresar como Jorge en otra cambia de cuenta también aquí.
  const otherTab = await context.newPage();
  await otherTab.goto("/ingresar");
  await otherTab.getByLabel("Correo electrónico").fill(JORGE.email);
  await otherTab.getByLabel("Contraseña", { exact: true }).fill(JORGE.password);
  await otherTab.getByRole("button", { name: "Ingresar", exact: true }).click();
  await expect(otherTab).toHaveURL(/\/candidato$/);

  // El borrador de la cuenta anterior no queda a la vista ni puede guardarse en el perfil de Jorge:
  // su perfil está completo, así que el asistente empieza en el primer paso y con sus datos.
  await expect(page.getByRole("heading", { name: /^Paso \d de 5:/ })).toHaveText("Paso 1 de 5: Datos personales");
  await expect(textbox(page, "Cédula")).toHaveValue(JORGE.cedula);
});

test("a storage error disappears once a later save works or the person goes back", async ({ page }) => {
  await openProfileAsDemoCandidate(page);
  await backToFirstStep(page);
  const storageAlert = visible(page.getByRole("alert").filter({ hasText: STORAGE_ERROR }));

  await failNextDatabaseWrite(page);
  await page.getByRole("button", { name: "Siguiente" }).click();
  await expect(storageAlert).toBeVisible();
  await expect(stepHeading(page, "Datos personales")).toBeVisible();
  // Reintentar sin cambiar nada guarda y avanza sin el aviso anterior.
  await page.getByRole("button", { name: "Siguiente" }).click();
  await expect(stepHeading(page, "Formación")).toBeFocused();
  await expect(storageAlert).toHaveCount(0);

  await failNextDatabaseWrite(page);
  await page.getByRole("button", { name: "Siguiente" }).click();
  await expect(storageAlert).toBeVisible();
  await page.getByRole("button", { name: "Atrás" }).click();
  await expect(stepHeading(page, "Datos personales")).toBeFocused();
  await expect(storageAlert).toHaveCount(0);
});

test("when withdrawing the consent fails, focus returns to the withdraw button", async ({ page }) => {
  await openProfileAsDemoCandidate(page);
  await expect(stepHeading(page, "Disponibilidad y visibilidad")).toBeVisible();
  await combobox(page, "Disponibilidad").selectOption("inmediata");
  await page.getByRole("checkbox", { name: /Autorizo que las empresas verificadas/ }).click();
  await page.getByRole("button", { name: "Guardar y seguir después" }).click();
  const withdraw = page.getByRole("button", { name: "Retirar autorización" });
  await expect(withdraw).toBeVisible();

  await failNextDatabaseWrite(page);
  await withdraw.click();
  await page.getByRole("button", { name: "Sí, retirar" }).click();
  await expect(page.getByText(STORAGE_ERROR)).toBeVisible();
  // La autorización sigue vigente y el botón sigue ahí: el foco vuelve a él, no al título del paso.
  await expect(withdraw).toBeFocused();
});

test("the experience step: add, mark as current, remove, and the no-experience option", async ({ page }) => {
  await openProfileAsDemoCandidate(page);
  await page.getByRole("button", { name: "Atrás" }).click();
  await expect(stepHeading(page, "Experiencia")).toBeFocused();

  // Agregar una experiencia actual: sin fecha de fin y con fecha de inicio que no puede ser futura.
  await page.getByRole("button", { name: "Agregar experiencia" }).click();
  const second = page.getByRole("group", { name: "Experiencia 2" });
  await expect(second.getByRole("textbox", { name: "Organización" })).toBeFocused();
  await second.getByRole("textbox", { name: "Organización" }).fill("Fundación Manta Verde (ficticia)");
  await second.getByRole("textbox", { name: "Cargo" }).fill("Voluntaria de comunicación");
  await second.getByRole("combobox", { name: "Tipo de experiencia" }).selectOption("Voluntariado");
  await second.getByRole("textbox", { name: "Fecha de inicio" }).fill("01/01/2030");
  await second.getByRole("checkbox", { name: "Trabajo aquí actualmente" }).click();
  await expect(second.getByRole("textbox", { name: "Fecha de fin" })).toHaveCount(0);
  await page.getByRole("button", { name: "Siguiente" }).click();
  await expect(second.getByText("La fecha no puede ser posterior a hoy.")).toBeVisible();
  await expect(second.getByRole("textbox", { name: "Fecha de inicio" })).toBeFocused();
  await second.getByRole("textbox", { name: "Fecha de inicio" }).fill("01/09/2025");
  await page.getByRole("button", { name: "Siguiente" }).click();
  await expect(stepHeading(page, "Disponibilidad y visibilidad")).toBeFocused();

  await page.getByRole("button", { name: "Atrás" }).click();
  await expect(second.getByRole("checkbox", { name: "Trabajo aquí actualmente" })).toBeChecked();
  await expect(second.getByRole("textbox", { name: "Fecha de fin" })).toHaveCount(0);

  // Quitar las dos: la lista vacía pide una experiencia o la casilla, y el foco va a esa casilla.
  await page.getByRole("button", { name: "Quitar experiencia 2" }).click();
  await expect(second).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Agregar experiencia" })).toBeFocused();
  await page.getByRole("button", { name: "Quitar experiencia 1" }).click();
  await page.getByRole("button", { name: "Siguiente" }).click();
  await expect(page.getByText("Agrega al menos una experiencia o marca «Todavía no tengo experiencia».")).toBeVisible();
  const noExperience = page.getByRole("checkbox", { name: "Todavía no tengo experiencia" });
  await expect(noExperience).toBeFocused();
  await expectNoAxeViolations(page);

  // La experiencia guardada se borrará al guardar el paso: se confirma antes, y cancelar no cambia nada.
  await noExperience.click();
  await page.getByRole("button", { name: "Cancelar" }).click();
  await expect(noExperience).not.toBeChecked();
  await expect(noExperience).toBeFocused();
  await noExperience.click();
  await page.getByRole("button", { name: "Sí, quitar" }).click();
  await expect(page.getByText(/muchas vacantes de prácticas y primer empleo no piden experiencia/)).toBeVisible();
  await page.getByRole("button", { name: "Siguiente" }).click();
  await expect(stepHeading(page, "Disponibilidad y visibilidad")).toBeFocused();
  await expect(visible(page.getByText("Te falta: Disponibilidad y visibilidad."))).toBeVisible();
  await page.getByRole("button", { name: "Atrás" }).click();
  await expect(page.getByRole("checkbox", { name: "Todavía no tengo experiencia" })).toBeChecked();
  await expect(page.getByRole("group", { name: /^Experiencia \d$/ })).toHaveCount(0);
});

test("a new candidate starts from an empty profile and creates it with the first step", async ({ page }) => {
  const email = `perfil.${Date.now()}@demo.ec`;
  await page.goto("/registro");
  await page.getByLabel("Nombres").fill("Daniela Sofía");
  await page.getByLabel("Apellidos").fill("Pinargote Vera");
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
  await expect(page).toHaveURL(/\/candidato$/);

  const card = page.getByRole("region", { name: "Tu perfil" });
  await expect(card.getByText("Aún no creas tu perfil.")).toBeVisible();
  await card.getByRole("link", { name: "Completar perfil" }).click();
  await expect(visible(page.getByText("0 % completo"))).toBeVisible();
  await expect(page.getByText("Aún no tienes perfil.")).toBeVisible();

  await page.getByRole("button", { name: "Siguiente" }).click();
  await expect(textbox(page, "Cédula")).toBeFocused();
  await expect(page.getByText("Escribe solo números, sin guiones ni espacios.")).toBeVisible();

  await textbox(page, "Cédula").fill("1709876542");
  await textbox(page, "Fecha de nacimiento").fill("09/05/2015");
  await textbox(page, "Celular").fill("0987654321");
  await combobox(page, "Cantón").selectOption("Portoviejo");
  await textbox(page, "Resumen profesional").fill("Estudiante de último nivel de Turismo con interés en atención al cliente y operación hotelera.");
  await textbox(page, /Portafolio o LinkedIn/).fill("http://sin-https.example.ec");
  await page.getByRole("button", { name: "Siguiente" }).click();
  await expect(page.getByText("Debes tener al menos 15 años, la edad mínima para trabajar en Ecuador.")).toBeVisible();
  await expect(textbox(page, "Fecha de nacimiento")).toBeFocused();
  await expect(page.getByText("El enlace debe empezar con https://")).toBeVisible();
  await textbox(page, "Fecha de nacimiento").fill("09/05/2002");
  await textbox(page, /Portafolio o LinkedIn/).fill("");
  await page.getByRole("button", { name: "Siguiente" }).click();

  await expect(stepHeading(page, "Formación")).toBeFocused();
  await expect(visible(page.getByText("20 % completo"))).toBeVisible();

  // Con solo los datos personales todavía no puede postular: la vacante le dice qué falta y lo lleva al perfil.
  await page.getByRole("link", { name: "Inicio", exact: true }).click();
  await expect(page).toHaveURL(/\/candidato$/);
  await page
    .getByRole("region", { name: "Todas las vacantes" })
    .getByRole("link", { name: /Desarrollador\/a frontend React para software de cooperativas/ })
    .click();
  await expect(page).toHaveURL(/\/vacantes\//);
  await expect(page.getByText("Para postular completa tu perfil. Te falta: Formación, Competencias y Experiencia.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Postularme" })).toHaveCount(0);
  await page.getByRole("link", { name: "Completar mi perfil" }).click();
  await expect(page).toHaveURL(/\/candidato\/perfil\?volver=%2Fvacantes%2F/);
  await expect(stepHeading(page, "Formación")).toBeVisible();
  await expect(
    visible(page.getByText("Para postular a la vacante te falta: Formación, Competencias y Experiencia.")),
  ).toBeVisible();

  // Completa solo lo que exige la postulación y vuelve a la misma vacante, ya habilitada para postular.
  await combobox(page, "Carrera").selectOption("Turismo");
  await combobox(page, "Estado académico").selectOption("estudiante_ultimo_nivel");
  await page.getByRole("button", { name: "Siguiente" }).click();
  await expect(stepHeading(page, "Competencias")).toBeFocused();
  await page.getByRole("checkbox", { name: "React" }).click();
  await page.getByRole("checkbox", { name: "Comunicación efectiva" }).click();
  await page.getByRole("button", { name: "Siguiente" }).click();
  await expect(stepHeading(page, "Experiencia")).toBeFocused();
  await page.getByRole("checkbox", { name: "Todavía no tengo experiencia" }).click();
  await page.getByRole("button", { name: "Siguiente" }).click();
  await expect(stepHeading(page, "Disponibilidad y visibilidad")).toBeFocused();
  await expect(visible(page.getByText("Ya puedes postular a la vacante que estabas viendo."))).toBeVisible();
  await page.getByRole("link", { name: "Volver a la vacante" }).click();
  await expect(page).toHaveURL(/\/vacantes\/[^/?]+$/);
  await expect(page.getByRole("button", { name: "Postularme" })).toBeVisible();
  await expect(page.getByText(/Para postular completa tu perfil/)).toHaveCount(0);
});
