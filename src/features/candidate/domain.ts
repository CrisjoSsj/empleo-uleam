// Reglas de F3 (perfil del candidato por competencias, A.4.1–A.4.5) como funciones puras sobre la base simulada.
// El perfil se guarda por secciones; cada sección guardada pasa las reglas A.1 y las listas del catálogo.

import {
  ACADEMIC_STATUS_LABEL,
  AVAILABILITY_LABEL,
  DESIRED_JOB_TYPES,
  EXPERIENCE_KINDS,
  LANGUAGE_LEVELS,
  LANGUAGES,
  MANABI_CANTONS,
  PROVINCES,
  SKILL_LEVEL_LABEL,
  SOFT_SKILLS,
  TECHNICAL_SKILLS,
  ULEAM_CAREERS,
} from "@/shared/domain/catalogs";
import type { Result } from "@/shared/domain/result";
import type {
  AcademicStatus,
  Availability,
  CandidateProfile,
  ConsentRecord,
  Experience,
  Id,
  SkillEntry,
} from "@/shared/domain/types";
import {
  appendAudit,
  SIMULATED_IP,
  type Database,
  type MutationContext,
} from "@/shared/storage/database";
import {
  validateBirthDate,
  validateCedula,
  validateChoice,
  validateChoices,
  validateDateRange,
  validateHttpsUrl,
  validateMobile,
  validatePastDate,
  validateText,
  type FieldError,
} from "@/shared/validation/rules";

export const PROFILE_SECTIONS = [
  "personal",
  "formacion",
  "competencias",
  "experiencia",
  "disponibilidad",
] as const;
export type ProfileSection = (typeof PROFILE_SECTIONS)[number];

// Para postular bastan las cuatro secciones básicas; la disponibilidad y la visibilidad no se exigen.
export const APPLICATION_SECTIONS: readonly ProfileSection[] = [
  "personal",
  "formacion",
  "competencias",
  "experiencia",
];

export const SECTION_TITLE: Readonly<Record<ProfileSection, string>> = {
  personal: "Datos personales",
  formacion: "Formación",
  competencias: "Competencias",
  experiencia: "Experiencia",
  disponibilidad: "Disponibilidad y visibilidad",
};

export const SUMMARY_LIMITS = { min: 50, max: 600 } as const;
export const ACHIEVEMENTS_LIMITS = { min: 0, max: 500 } as const;
const CANTON_LIMITS = { min: 2, max: 60 } as const;
const DEGREE_TITLE_LIMITS = { min: 3, max: 100 } as const;
const ORGANIZATION_LIMITS = { min: 2, max: 100 } as const;
const POSITION_LIMITS = { min: 2, max: 80 } as const;
const DEFAULT_PROVINCE = "Manabí";

const ACADEMIC_STATUSES = Object.keys(ACADEMIC_STATUS_LABEL);
const SKILL_LEVELS = Object.keys(SKILL_LEVEL_LABEL);
const AVAILABILITIES = Object.keys(AVAILABILITY_LABEL);

export interface PersonalInput {
  readonly cedula: string;
  readonly birthDate: string;
  readonly mobile: string;
  readonly province: string;
  readonly canton: string;
  readonly summary: string;
  readonly portfolioUrl: string;
}

export interface LanguageInput {
  readonly language: string;
  readonly level: string;
}

export interface EducationInput {
  readonly career: string;
  readonly academicStatus: AcademicStatus | "";
  readonly degreeTitle: string;
  readonly graduationDate: string;
  readonly languages: readonly LanguageInput[];
}

export interface SkillsInput {
  readonly technicalSkills: readonly SkillEntry[];
  readonly softSkills: readonly string[];
}

export interface ExperienceInput {
  readonly organization: string;
  readonly position: string;
  readonly kind: string;
  readonly startDate: string;
  readonly endDate: string;
  readonly isCurrent: boolean;
  readonly achievements: string;
}

export interface ExperienceSectionInput {
  readonly hasNoExperience: boolean;
  readonly experiences: readonly ExperienceInput[];
}

export interface AvailabilityInput {
  readonly availability: Availability | "";
  readonly desiredJobTypes: readonly string[];
}

export interface ProfileInputs {
  readonly personal: PersonalInput;
  readonly formacion: EducationInput;
  readonly competencias: SkillsInput;
  readonly experiencia: ExperienceSectionInput;
  readonly disponibilidad: AvailabilityInput;
}

export type SectionChange = {
  readonly [S in ProfileSection]: { readonly section: S; readonly input: ProfileInputs[S] };
}[ProfileSection];

export type FieldErrors<T> = { readonly [K in keyof T]?: FieldError };

export interface ExperienceErrors {
  readonly list: FieldError;
  readonly items: readonly FieldErrors<ExperienceInput>[];
}

export type ProfileError =
  | "no_autorizada"
  | "datos_invalidos"
  | "cedula_registrada"
  | "perfil_inexistente"
  | "sin_autorizacion_vigente";

// ── Reglas por sección: la UI las muestra junto a cada campo y el dominio las vuelve a aplicar al guardar. ──
// `now` llega como parámetro (fechas que no pueden ser futuras, edad mínima) para mantenerlas puras.

export function personalErrors(input: PersonalInput, now: Date): FieldErrors<PersonalInput> {
  const isManabi = input.province === DEFAULT_PROVINCE;
  return {
    cedula: validateCedula(input.cedula),
    birthDate: validateBirthDate(input.birthDate, now),
    mobile: validateMobile(input.mobile),
    province: validateChoice(input.province, PROVINCES, "la provincia"),
    canton: isManabi
      ? validateChoice(input.canton, MANABI_CANTONS, "el cantón")
      : validateText(input.canton, CANTON_LIMITS),
    summary: validateText(input.summary, SUMMARY_LIMITS),
    portfolioUrl: input.portfolioUrl.trim() ? validateHttpsUrl(input.portfolioUrl) : null,
  };
}

function firstError(errors: readonly FieldError[]): FieldError {
  return errors.find(Boolean) ?? null;
}

function languagesError(languages: readonly LanguageInput[]): FieldError {
  return (
    validateChoices(
      languages.map((item) => item.language),
      LANGUAGES,
      null,
    ) ??
    firstError(
      languages.map((item) =>
        validateChoice(item.level, LANGUAGE_LEVELS, `el nivel de ${item.language}`),
      ),
    )
  );
}

export function educationErrors(input: EducationInput, now: Date): FieldErrors<EducationInput> {
  const isGraduated = input.academicStatus === "graduado";
  return {
    career: validateChoice(input.career, ULEAM_CAREERS, "tu carrera"),
    academicStatus: validateChoice(input.academicStatus, ACADEMIC_STATUSES, "tu estado académico"),
    degreeTitle: isGraduated ? validateText(input.degreeTitle, DEGREE_TITLE_LIMITS) : null,
    graduationDate: isGraduated ? validatePastDate(input.graduationDate, now) : null,
    languages: languagesError(input.languages),
  };
}

export function skillsErrors(input: SkillsInput): FieldErrors<SkillsInput> {
  const technical = validateChoices(
    input.technicalSkills.map((item) => item.skill),
    TECHNICAL_SKILLS,
    "una competencia técnica",
  );
  const levels = firstError(
    input.technicalSkills.map((item) =>
      validateChoice(item.level, SKILL_LEVELS, `el nivel de ${item.skill}`),
    ),
  );
  return {
    technicalSkills: technical ?? levels,
    softSkills: validateChoices(input.softSkills, SOFT_SKILLS, "una habilidad blanda"),
  };
}

export function experienceItemErrors(item: ExperienceInput, now: Date): FieldErrors<ExperienceInput> {
  return {
    organization: validateText(item.organization, ORGANIZATION_LIMITS),
    position: validateText(item.position, POSITION_LIMITS),
    kind: validateChoice(item.kind, EXPERIENCE_KINDS, "el tipo de experiencia"),
    startDate: validatePastDate(item.startDate, now),
    endDate: item.isCurrent
      ? null
      : (validateDateRange(item.startDate, item.endDate) ?? validatePastDate(item.endDate, now)),
    achievements: validateText(item.achievements, ACHIEVEMENTS_LIMITS),
  };
}

export function experienceErrors(input: ExperienceSectionInput, now: Date): ExperienceErrors {
  if (input.hasNoExperience) return { list: null, items: [] };
  return {
    list:
      input.experiences.length > 0
        ? null
        : "Agrega al menos una experiencia o marca «Todavía no tengo experiencia».",
    items: input.experiences.map((item) => experienceItemErrors(item, now)),
  };
}

export function availabilityErrors(input: AvailabilityInput): FieldErrors<AvailabilityInput> {
  return {
    availability: validateChoice(input.availability, AVAILABILITIES, "tu disponibilidad"),
    desiredJobTypes: validateChoices(input.desiredJobTypes, DESIRED_JOB_TYPES, "un tipo de empleo"),
  };
}

function hasErrors(errors: Readonly<Record<string, FieldError | undefined>>): boolean {
  return Object.values(errors).some(Boolean);
}

export function isChangeValid(change: SectionChange, now: Date): boolean {
  switch (change.section) {
    case "personal":
      return !hasErrors(personalErrors(change.input, now));
    case "formacion":
      return !hasErrors(educationErrors(change.input, now));
    case "competencias":
      return !hasErrors(skillsErrors(change.input));
    case "experiencia": {
      const errors = experienceErrors(change.input, now);
      return !errors.list && !errors.items.some(hasErrors);
    }
    case "disponibilidad":
      return !hasErrors(availabilityErrors(change.input));
  }
}

// Arma el cambio de una sección a partir de los campos del formulario.
export function sectionChange(inputs: ProfileInputs, section: ProfileSection): SectionChange {
  switch (section) {
    case "personal":
      return { section, input: inputs.personal };
    case "formacion":
      return { section, input: inputs.formacion };
    case "competencias":
      return { section, input: inputs.competencias };
    case "experiencia":
      return { section, input: inputs.experiencia };
    case "disponibilidad":
      return { section, input: inputs.disponibilidad };
  }
}

// ── Lectura: del perfil guardado a los campos del formulario y al avance. ──

function experienceInputOf(item: Experience): ExperienceInput {
  return {
    organization: item.organization,
    position: item.position,
    kind: item.kind,
    startDate: item.startDate,
    endDate: item.endDate ?? "",
    isCurrent: item.endDate === null,
    achievements: item.achievements,
  };
}

export function profileInputs(profile: CandidateProfile | undefined): ProfileInputs {
  return {
    personal: {
      cedula: profile?.cedula ?? "",
      birthDate: profile?.birthDate ?? "",
      mobile: profile?.mobile ?? "",
      province: profile?.province || DEFAULT_PROVINCE,
      canton: profile?.canton ?? "",
      summary: profile?.summary ?? "",
      portfolioUrl: profile?.portfolioUrl ?? "",
    },
    formacion: {
      career: profile?.career ?? "",
      academicStatus: profile?.academicStatus ?? "",
      degreeTitle: profile?.degreeTitle ?? "",
      graduationDate: profile?.graduationDate ?? "",
      languages: profile?.languages ?? [],
    },
    competencias: {
      technicalSkills: profile?.technicalSkills ?? [],
      softSkills: profile?.softSkills ?? [],
    },
    experiencia: {
      hasNoExperience: profile?.hasNoExperience ?? false,
      experiences: (profile?.experiences ?? []).map(experienceInputOf),
    },
    disponibilidad: {
      availability: profile?.availability ?? "",
      desiredJobTypes: profile?.desiredJobTypes ?? [],
    },
  };
}

// Solo cuenta la autorización vigente de la versión actual de la política: si la política cambia, se vuelve a pedir.
export function currentVisibilityConsent(db: Database, userId: Id): ConsentRecord | null {
  return (
    db.consents.findLast(
      (item) =>
        item.userId === userId &&
        item.type === "perfil_visible" &&
        item.revokedAt === null &&
        item.version === db.settings.privacyVersion,
    ) ?? null
  );
}

export interface ProfileCompletion {
  readonly percent: number;
  readonly missing: readonly ProfileSection[];
  readonly isComplete: boolean;
  // Las empresas ven el perfil solo si está completo y la persona lo autorizó (consentimiento libre y revocable).
  readonly isVisible: boolean;
  readonly visibilityConsent: ConsentRecord | null;
}

// Cinco secciones de 20 % cada una; una sección cuenta cuando sus datos guardados pasan las reglas.
export function computeProfileCompletion(db: Database, userId: Id, now: Date): ProfileCompletion {
  const profile = db.candidates.find((item) => item.userId === userId);
  const inputs = profileInputs(profile);
  const missing = profile
    ? PROFILE_SECTIONS.filter((section) => !isChangeValid(sectionChange(inputs, section), now))
    : [...PROFILE_SECTIONS];
  const done = PROFILE_SECTIONS.length - missing.length;
  const consent = profile ? currentVisibilityConsent(db, userId) : null;
  return {
    percent: Math.round((done / PROFILE_SECTIONS.length) * 100),
    missing,
    isComplete: missing.length === 0,
    isVisible: missing.length === 0 && consent !== null,
    visibilityConsent: consent,
  };
}

// Secciones básicas que faltan para postular (A.6 exige perfil; no la disponibilidad ni la visibilidad).
export function missingApplicationSections(db: Database, userId: Id, now: Date): readonly ProfileSection[] {
  return computeProfileCompletion(db, userId, now).missing.filter((section) =>
    APPLICATION_SECTIONS.includes(section),
  );
}

// ── Escritura ──

export function isActiveCandidate(db: Database, userId: Id): boolean {
  const user = db.users.find((item) => item.id === userId);
  return user?.role === "candidato" && user.status === "activa";
}

function emptyProfile(userId: Id): CandidateProfile {
  return {
    userId,
    cedula: "",
    birthDate: "",
    mobile: "",
    province: "",
    canton: "",
    summary: "",
    portfolioUrl: null,
    career: "",
    academicStatus: null,
    graduationDate: null,
    degreeTitle: "",
    experiences: [],
    hasNoExperience: false,
    technicalSkills: [],
    softSkills: [],
    languages: [],
    availability: null,
    desiredJobTypes: [],
    certificates: [],
    updatedAt: "",
  };
}

function sectionFields(change: SectionChange): Partial<CandidateProfile> {
  switch (change.section) {
    case "personal": {
      const { input } = change;
      return {
        cedula: input.cedula.trim(),
        birthDate: input.birthDate.trim(),
        mobile: input.mobile.replace(/\s/g, ""),
        province: input.province,
        canton: input.canton.trim(),
        summary: input.summary.trim(),
        portfolioUrl: input.portfolioUrl.trim() || null,
      };
    }
    case "formacion": {
      const { input } = change;
      const isGraduated = input.academicStatus === "graduado";
      return {
        career: input.career,
        academicStatus: input.academicStatus || null,
        degreeTitle: isGraduated ? input.degreeTitle.trim() : "",
        graduationDate: isGraduated ? input.graduationDate.trim() : null,
        languages: input.languages.map(({ language, level }) => ({ language, level })),
      };
    }
    case "competencias":
      return {
        technicalSkills: change.input.technicalSkills.map(({ skill, level }) => ({ skill, level })),
        softSkills: [...change.input.softSkills],
      };
    case "experiencia": {
      const { input } = change;
      return {
        hasNoExperience: input.hasNoExperience,
        experiences: input.hasNoExperience
          ? []
          : input.experiences.map((item) => ({
              organization: item.organization.trim(),
              position: item.position.trim(),
              kind: item.kind,
              startDate: item.startDate.trim(),
              endDate: item.isCurrent ? null : item.endDate.trim(),
              achievements: item.achievements.trim(),
            })),
      };
    }
    case "disponibilidad":
      return {
        availability: change.input.availability || null,
        desiredJobTypes: [...change.input.desiredJobTypes],
      };
  }
}

// Guardado parcial (A.4): valida la sección y la guarda; crea el perfil si el candidato aún no lo tiene.
export function saveProfileSection(
  db: Database,
  userId: Id,
  change: SectionChange,
  ctx: MutationContext,
): Result<Database, ProfileError> {
  if (!isActiveCandidate(db, userId)) return { ok: false, error: "no_autorizada" };
  if (!isChangeValid(change, ctx.now)) return { ok: false, error: "datos_invalidos" };
  if (change.section === "personal") {
    const cedula = change.input.cedula.trim();
    const isTaken = db.candidates.some((item) => item.cedula === cedula && item.userId !== userId);
    if (isTaken) return { ok: false, error: "cedula_registrada" };
  }

  const existing = db.candidates.find((item) => item.userId === userId);
  const profile: CandidateProfile = {
    ...(existing ?? emptyProfile(userId)),
    ...sectionFields(change),
    updatedAt: ctx.now.toISOString(),
  };
  const candidates = existing
    ? db.candidates.map((item) => (item.userId === userId ? profile : item))
    : [...db.candidates, profile];
  const next = appendAudit(
    { ...db, candidates },
    {
      actorUserId: userId,
      action: existing ? "perfil.actualizado" : "perfil.creado",
      detail: SECTION_TITLE[change.section],
    },
    ctx,
  );
  return { ok: true, value: next };
}

// Consentimiento "perfil_visible" (A.1): opcional, no premarcado, con versión, fecha e IP; se puede retirar.
export function grantProfileVisibility(
  db: Database,
  userId: Id,
  ctx: MutationContext,
): Result<Database, ProfileError> {
  if (!isActiveCandidate(db, userId)) return { ok: false, error: "no_autorizada" };
  if (!db.candidates.some((item) => item.userId === userId)) {
    return { ok: false, error: "perfil_inexistente" };
  }
  if (currentVisibilityConsent(db, userId)) return { ok: true, value: db };
  const consent: ConsentRecord = {
    id: ctx.newId(),
    userId,
    type: "perfil_visible",
    version: db.settings.privacyVersion,
    grantedAt: ctx.now.toISOString(),
    ip: SIMULATED_IP,
    revokedAt: null,
  };
  const next = appendAudit(
    { ...db, consents: [...db.consents, consent] },
    { actorUserId: userId, action: "perfil.visibilidad_autorizada", detail: `Versión ${consent.version}` },
    ctx,
  );
  return { ok: true, value: next };
}

export function revokeProfileVisibility(
  db: Database,
  userId: Id,
  ctx: MutationContext,
): Result<Database, ProfileError> {
  if (!isActiveCandidate(db, userId)) return { ok: false, error: "no_autorizada" };
  const current = currentVisibilityConsent(db, userId);
  if (!current) return { ok: false, error: "sin_autorizacion_vigente" };
  const revokedAt = ctx.now.toISOString();
  // Al retirar, cierra también las autorizaciones abiertas de versiones anteriores de la política, que ya no cuentan
  // pero seguían sin fecha de retiro.
  const isOpenVisibility = (item: ConsentRecord) =>
    item.userId === userId && item.type === "perfil_visible" && item.revokedAt === null;
  const next = appendAudit(
    {
      ...db,
      consents: db.consents.map((item) => (isOpenVisibility(item) ? { ...item, revokedAt } : item)),
    },
    { actorUserId: userId, action: "perfil.visibilidad_retirada", detail: `Versión ${current.version}` },
    ctx,
  );
  return { ok: true, value: next };
}
