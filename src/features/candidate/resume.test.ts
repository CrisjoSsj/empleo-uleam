import { describe, expect, it } from "vitest";
import type { User } from "@/shared/domain/types";
import type { PdfBlock, PdfDocument } from "@/shared/pdf/writer";
import type { Database } from "@/shared/storage/database";
import { createSeedDatabase } from "@/shared/storage/seed";
import { addCertificate } from "./certificates";
import { saveProfileSection } from "./domain";
import { buildResume, generateResumePdf, resumeFileName } from "./resume";

// Domingo 13/12/2026 a las 10:00, hora local.
const NOW = new Date(2026, 11, 13, 10, 0);
const VALENTINA = "u-cand-1";
const JORGE = "u-cand-2";

function resumeOf(db: Database, userId: string): PdfDocument {
  const result = buildResume(db, userId, NOW);
  if (!result.ok) throw new Error(result.error);
  return result.value;
}

function headings(document: PdfDocument): string[] {
  return document.blocks.flatMap((block) => (block.kind === "heading" ? [block.text] : []));
}

// Bloques que siguen a un título de sección, hasta el siguiente título.
function section(document: PdfDocument, title: string): PdfBlock[] {
  const start = document.blocks.findIndex((block) => block.kind === "heading" && block.text === title);
  if (start < 0) return [];
  const rest = document.blocks.slice(start + 1);
  const end = rest.findIndex((block) => block.kind === "heading");
  return end < 0 ? rest : rest.slice(0, end);
}

function fieldValue(blocks: readonly PdfBlock[], label: string): string | undefined {
  const block = blocks.find((item) => item.kind === "field" && item.label === label);
  return block?.kind === "field" ? block.value : undefined;
}

describe("buildResume (hoja de vida estandarizada)", () => {
  it("empieza por el nombre y los datos de contacto", () => {
    const resume = resumeOf(createSeedDatabase(), VALENTINA);
    expect(resume.blocks[0]).toEqual({ kind: "title", text: "Valentina Alejandra Zambrano Mendoza" });
    const contact = resume.blocks.slice(1, resume.blocks.findIndex((block) => block.kind === "heading"));
    expect(fieldValue(contact, "Correo")).toBe("candidato@demo.ec");
    expect(fieldValue(contact, "Celular")).toBe("0998765432");
    expect(fieldValue(contact, "Ubicación")).toBe("Manta, Manabí");
    expect(fieldValue(contact, "Portafolio")).toBe("https://valentina-zambrano.example.ec");
    expect(resume.title).toBe("Hoja de vida de Valentina Alejandra Zambrano Mendoza");
  });

  it("ordena las secciones del perfil y termina con los certificados", () => {
    const resume = resumeOf(createSeedDatabase(), VALENTINA);
    expect(headings(resume)).toEqual([
      "Perfil profesional",
      "Formación",
      "Competencias",
      "Experiencia",
      "Disponibilidad",
      "Certificados",
    ]);
    expect(section(resume, "Perfil profesional")).toEqual([
      { kind: "paragraph", text: expect.stringContaining("Ingeniera de Software graduada de la ULEAM") },
    ]);
  });

  it("muestra la formación con el estado académico, la graduación y el título", () => {
    const education = section(resumeOf(createSeedDatabase(), VALENTINA), "Formación");
    expect(fieldValue(education, "Carrera")).toBe("Ingeniería de Software");
    expect(fieldValue(education, "Estado académico")).toBe("Graduado");
    expect(fieldValue(education, "Fecha de graduación")).toBe("28/08/2026");
    expect(fieldValue(education, "Título obtenido")).toBe("Ingeniera de Software");
  });

  it("lista las competencias técnicas con su nivel, las blandas y los idiomas", () => {
    const skills = section(resumeOf(createSeedDatabase(), VALENTINA), "Competencias");
    expect(skills).toContainEqual({
      kind: "bullets",
      items: ["React (nivel intermedio)", "TypeScript (nivel intermedio)", "SQL (nivel intermedio)", "Diseño UX (nivel básico)"],
    });
    expect(fieldValue(skills, "Habilidades blandas")).toBe("Trabajo en equipo, Resolución de problemas");
    expect(fieldValue(skills, "Idiomas")).toBe("Inglés (B1)");
  });

  it("describe cada experiencia con cargo, organización, fechas y logros", () => {
    const experience = section(resumeOf(createSeedDatabase(), VALENTINA), "Experiencia");
    expect(experience).toEqual([
      { kind: "subheading", text: "Practicante de desarrollo web · Cooperativa de Ahorro y Crédito Costa Azul (ficticia)" },
      { kind: "paragraph", text: "Prácticas preprofesionales · 03/02/2025 a 30/07/2025", isMuted: true },
      { kind: "paragraph", text: "Migré el formulario de solicitudes de crédito a React y reduje los errores de captura." },
    ]);
  });

  it("marca el trabajo actual y dice «Sin experiencia» cuando la persona no la tiene", () => {
    const seed = createSeedDatabase();
    const db: Database = {
      ...seed,
      candidates: seed.candidates.map((item) =>
        item.userId === VALENTINA
          ? { ...item, experiences: item.experiences.map((experience) => ({ ...experience, endDate: null, achievements: "" })) }
          : item,
      ),
    };
    expect(section(resumeOf(db, VALENTINA), "Experiencia")).toEqual([
      { kind: "subheading", text: "Practicante de desarrollo web · Cooperativa de Ahorro y Crédito Costa Azul (ficticia)" },
      { kind: "paragraph", text: "Prácticas preprofesionales · Desde 03/02/2025 (trabajo actual)", isMuted: true },
    ]);
    expect(section(resumeOf(seed, JORGE), "Experiencia")).toEqual([
      { kind: "paragraph", text: "Sin experiencia laboral todavía." },
    ]);
  });

  it("muestra la disponibilidad y los tipos de empleo que busca", () => {
    const seed = createSeedDatabase();
    expect(section(resumeOf(seed, VALENTINA), "Disponibilidad")).toEqual([
      { kind: "field", label: "Disponibilidad", value: "Sin indicar" },
      { kind: "field", label: "Busca", value: "Tiempo completo, Remoto" },
    ]);
    expect(fieldValue(section(resumeOf(seed, JORGE), "Disponibilidad"), "Disponibilidad")).toBe("Inmediata");
  });

  it("incluye cada certificado con su estado de verificación y omite la sección si no hay", () => {
    const seed = createSeedDatabase();
    const added = addCertificate(
      seed,
      { userId: VALENTINA, file: { name: "curso-ingles.png", type: "image/png", size: 1000 } },
      { now: NOW, newId: () => "cert-nuevo" },
    );
    if (!added.ok) throw new Error(added.error);
    expect(section(resumeOf(added.value, VALENTINA), "Certificados")).toEqual([
      { kind: "bullets", items: ["titulo-ingenieria-software.pdf: Verificado", "curso-ingles.png: En verificación"] },
    ]);
    expect(headings(resumeOf(seed, JORGE))).not.toContain("Certificados");
  });

  it("no incluye la cédula ni la fecha de nacimiento (se comparte con empresas)", () => {
    const resume = resumeOf(createSeedDatabase(), VALENTINA);
    const text = JSON.stringify(resume);
    expect(text).not.toContain("1301234561");
    expect(text).not.toContain("14/03/2001");
    expect(text).not.toMatch(/c[ée]dula|nacimiento/i);
  });

  it("indica al pie la fecha en que se generó", () => {
    expect(resumeOf(createSeedDatabase(), VALENTINA).footer).toBe("Hoja de vida generada en Empleo ULEAM el 13/12/2026");
  });

  it("exige las cuatro secciones básicas del perfil, como para postular", () => {
    const seed = createSeedDatabase();
    const newUser: User = { ...(seed.users.find((item) => item.id === VALENTINA) as User), id: "nuevo", email: "nuevo@demo.ec" };
    const withUser: Database = { ...seed, users: [...seed.users, newUser] };
    expect(buildResume(withUser, "nuevo", NOW)).toEqual({ ok: false, error: "perfil_incompleto" });

    const onlyPersonal = saveProfileSection(
      withUser,
      "nuevo",
      {
        section: "personal",
        input: {
          cedula: "1709876542",
          birthDate: "09/05/2002",
          mobile: "0987654321",
          province: "Manabí",
          canton: "Portoviejo",
          summary: "Estudiante de último nivel de Turismo con interés en atención al cliente y operación hotelera.",
          portfolioUrl: "",
        },
      },
      { now: NOW, newId: () => "id" },
    );
    if (!onlyPersonal.ok) throw new Error(onlyPersonal.error);
    expect(buildResume(onlyPersonal.value, "nuevo", NOW)).toEqual({ ok: false, error: "perfil_incompleto" });
  });

  it("solo la genera para una cuenta de candidato activa", () => {
    expect(buildResume(createSeedDatabase(), "u-emp-1", NOW)).toEqual({ ok: false, error: "no_autorizada" });
    expect(buildResume(createSeedDatabase(), "nadie", NOW)).toEqual({ ok: false, error: "no_autorizada" });
  });
});

describe("generateResumePdf", () => {
  it("genera un PDF con el nombre de la persona y sin su cédula", () => {
    const result = generateResumePdf(createSeedDatabase(), VALENTINA, NOW);
    if (!result.ok) throw new Error(result.error);
    const pdf = Buffer.from(result.value).toString("latin1");
    expect(pdf.startsWith("%PDF-1.4")).toBe(true);
    expect(pdf.trimEnd().endsWith("%%EOF")).toBe(true);
    expect(pdf).toContain("(Valentina Alejandra Zambrano Mendoza) Tj");
    expect(pdf).toContain("(Formaci\xf3n) Tj");
    expect(pdf).not.toContain("1301234561");
  });

  it("devuelve el mismo error que el modelo cuando falta el perfil", () => {
    expect(generateResumePdf(createSeedDatabase(), "u-emp-1", NOW)).toEqual({ ok: false, error: "no_autorizada" });
  });
});

describe("resumeFileName", () => {
  it("usa los nombres y apellidos en minúsculas, sin tildes ni espacios", () => {
    const users = createSeedDatabase().users;
    expect(resumeFileName(users.find((item) => item.id === VALENTINA) as User)).toBe(
      "hoja-de-vida-valentina-alejandra-zambrano-mendoza.pdf",
    );
    expect(resumeFileName(users.find((item) => item.id === JORGE) as User)).toBe("hoja-de-vida-jorge-luis-cedeno-intriago.pdf");
  });
});
