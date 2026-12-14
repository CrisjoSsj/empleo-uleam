// Hoja de vida estandarizada (F3): se arma desde el perfil guardado y se escribe como PDF en el navegador.
// Minimización de datos: la hoja de vida se comparte con empresas, así que no lleva la cédula ni la fecha de nacimiento.

import {
  ACADEMIC_STATUS_LABEL,
  AVAILABILITY_LABEL,
  CERTIFICATE_STATUS_LABEL,
  SKILL_LEVEL_LABEL,
} from "@/shared/domain/catalogs";
import type { Result } from "@/shared/domain/result";
import type { CandidateProfile, Experience, Id, User } from "@/shared/domain/types";
import { formatDate } from "@/shared/format";
import { renderPdf, type PdfBlock, type PdfDocument } from "@/shared/pdf/writer";
import type { Database } from "@/shared/storage/database";
import { isActiveCandidate, missingApplicationSections } from "./domain";

export type ResumeError = "no_autorizada" | "perfil_incompleto";

const NOT_PROVIDED = "Sin indicar";

function fullName(user: User): string {
  return `${user.firstNames} ${user.lastNames}`.trim();
}

function field(label: string, value: string): PdfBlock {
  return { kind: "field", label, value };
}

function contactBlocks(user: User, profile: CandidateProfile): PdfBlock[] {
  return [
    field("Correo", user.email),
    field("Celular", profile.mobile),
    field("Ubicación", `${profile.canton}, ${profile.province}`),
    ...(profile.portfolioUrl ? [field("Portafolio", profile.portfolioUrl)] : []),
  ];
}

function educationBlocks(profile: CandidateProfile): PdfBlock[] {
  return [
    field("Carrera", profile.career),
    field("Estado académico", profile.academicStatus ? ACADEMIC_STATUS_LABEL[profile.academicStatus] : NOT_PROVIDED),
    ...(profile.graduationDate ? [field("Fecha de graduación", profile.graduationDate)] : []),
    ...(profile.degreeTitle ? [field("Título obtenido", profile.degreeTitle)] : []),
  ];
}

function skillBlocks(profile: CandidateProfile): PdfBlock[] {
  const languages = profile.languages.map((item) => `${item.language} (${item.level})`);
  return [
    { kind: "subheading", text: "Técnicas" },
    { kind: "bullets", items: profile.technicalSkills.map((item) => `${item.skill} (nivel ${SKILL_LEVEL_LABEL[item.level]})`) },
    field("Habilidades blandas", profile.softSkills.join(", ")),
    ...(languages.length > 0 ? [field("Idiomas", languages.join(", "))] : []),
  ];
}

function experienceBlocks(experience: Experience): PdfBlock[] {
  const dates = experience.endDate
    ? `${experience.startDate} a ${experience.endDate}`
    : `Desde ${experience.startDate} (trabajo actual)`;
  return [
    { kind: "subheading", text: `${experience.position} · ${experience.organization}` },
    { kind: "paragraph", text: `${experience.kind} · ${dates}`, isMuted: true },
    ...(experience.achievements ? [{ kind: "paragraph", text: experience.achievements } as const] : []),
  ];
}

function certificateBlocks(profile: CandidateProfile): PdfBlock[] {
  if (profile.certificates.length === 0) return [];
  return [
    { kind: "heading", text: "Certificados" },
    {
      kind: "bullets",
      items: profile.certificates.map((item) => `${item.name}: ${CERTIFICATE_STATUS_LABEL[item.verification.status]}`),
    },
  ];
}

// Exige las mismas cuatro secciones básicas que la postulación (datos personales, formación, competencias y experiencia).
export function buildResume(db: Database, userId: Id, now: Date): Result<PdfDocument, ResumeError> {
  const user = db.users.find((item) => item.id === userId);
  if (!user || !isActiveCandidate(db, userId)) return { ok: false, error: "no_autorizada" };
  const profile = db.candidates.find((item) => item.userId === userId);
  if (!profile || missingApplicationSections(db, userId, now).length > 0) {
    return { ok: false, error: "perfil_incompleto" };
  }

  const name = fullName(user);
  const blocks: PdfBlock[] = [
    { kind: "title", text: name },
    ...contactBlocks(user, profile),
    { kind: "heading", text: "Perfil profesional" },
    { kind: "paragraph", text: profile.summary },
    { kind: "heading", text: "Formación" },
    ...educationBlocks(profile),
    { kind: "heading", text: "Competencias" },
    ...skillBlocks(profile),
    { kind: "heading", text: "Experiencia" },
    ...(profile.hasNoExperience
      ? [{ kind: "paragraph", text: "Sin experiencia laboral todavía." } as const]
      : profile.experiences.flatMap(experienceBlocks)),
    { kind: "heading", text: "Disponibilidad" },
    field("Disponibilidad", profile.availability ? AVAILABILITY_LABEL[profile.availability] : NOT_PROVIDED),
    field("Busca", profile.desiredJobTypes.join(", ") || NOT_PROVIDED),
    ...certificateBlocks(profile),
  ];
  return {
    ok: true,
    value: {
      title: `Hoja de vida de ${name}`,
      blocks,
      footer: `Hoja de vida generada en Empleo ULEAM el ${formatDate(now.toISOString())}`,
    },
  };
}

export function generateResumePdf(db: Database, userId: Id, now: Date): Result<Uint8Array<ArrayBuffer>, ResumeError> {
  const resume = buildResume(db, userId, now);
  return resume.ok ? { ok: true, value: renderPdf(resume.value) } : resume;
}

// «hoja-de-vida-valentina-alejandra-zambrano-mendoza.pdf»: solo letras ASCII, números y guiones.
export function resumeFileName(user: User): string {
  const slug = fullName(user)
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `hoja-de-vida-${slug || "candidato"}.pdf`;
}
