// Contrato de datos compartido por todos los flujos (Anexo A del Modelo de Gestión).
// Fechas en ISO 8601 (RFC 3339); la UI las muestra como dd/mm/aaaa.

export type IsoDateTime = string;
export type Id = string;

export type Role = "candidato" | "empresa" | "admin";

export type AccountStatus = "pendiente_verificacion" | "activa" | "suspendida";

export interface User {
  readonly id: Id;
  readonly role: Role;
  readonly email: string;
  readonly firstNames: string;
  readonly lastNames: string;
  readonly passwordHash: string;
  readonly status: AccountStatus;
  readonly createdAt: IsoDateTime;
  readonly failedLoginAttempts: number;
  readonly lockedUntil: IsoDateTime | null;
}

export type ConsentType =
  | "terminos"
  | "privacidad"
  | "tratamiento_datos"
  | "perfil_visible"
  | "uso_ia"
  | "alertas"
  | "seguimiento";

// A.1: se guarda la versión del texto, fecha, hora y dirección IP (simulada en el prototipo).
export interface ConsentRecord {
  readonly id: Id;
  readonly userId: Id;
  readonly type: ConsentType;
  readonly version: string;
  readonly grantedAt: IsoDateTime;
  readonly ip: string;
  readonly revokedAt: IsoDateTime | null;
}

export interface EmailVerification {
  readonly token: string;
  readonly userId: Id;
  readonly expiresAt: IsoDateTime;
  readonly usedAt: IsoDateTime | null;
}

export interface Session {
  readonly userId: Id;
  readonly startedAt: IsoDateTime;
  readonly expiresAt: IsoDateTime;
}

// A.18: Pendiente → En revisión → Observada → Aprobada → Suspendida / Rechazada.
export type CompanyStatus =
  | "pendiente"
  | "en_revision"
  | "observada"
  | "aprobada"
  | "rechazada"
  | "suspendida";

export type OrganizationType =
  | "empresa_privada"
  | "pyme"
  | "empresa_publica"
  | "institucion_publica"
  | "ong"
  | "emprendimiento"
  | "organismo_internacional";

export type CompanySize = "micro" | "pequena" | "mediana" | "grande";

export interface UploadedDocument {
  readonly name: string;
  readonly sizeBytes: number;
  readonly uploadedAt: IsoDateTime;
}

export interface CompanyReview {
  readonly decision: "aprobada" | "observada" | "rechazada" | "suspendida";
  readonly reason: string;
  readonly reviewerId: Id;
  readonly decidedAt: IsoDateTime;
}

export interface Company {
  readonly id: Id;
  readonly ownerUserId: Id;
  readonly status: CompanyStatus;
  readonly organizationType: OrganizationType;
  readonly ruc: string;
  readonly legalName: string;
  readonly tradeName: string;
  readonly sectors: readonly string[];
  readonly size: CompanySize;
  readonly employees: number;
  readonly foundedYear: number;
  readonly description: string;
  readonly logoUrl: string | null;
  readonly website: string;
  readonly province: string;
  readonly canton: string;
  readonly address: string;
  readonly phone: string;
  readonly institutionalEmail: string;
  readonly legalRepresentative: {
    readonly documentNumber: string;
    readonly fullName: string;
    readonly position: string;
    readonly email: string;
    readonly mobile: string;
  };
  readonly documents: {
    readonly ruc: UploadedDocument | null;
    readonly appointment: UploadedDocument | null;
    readonly representativeId: UploadedDocument | null;
  };
  readonly submittedAt: IsoDateTime | null;
  readonly reviews: readonly CompanyReview[];
}

export type AcademicStatus =
  "estudiante_ultimo_nivel" | "egresado" | "graduado";
export type SkillLevel = "basico" | "intermedio" | "avanzado";

export interface SkillEntry {
  readonly skill: string;
  readonly level: SkillLevel;
}

export interface Experience {
  readonly organization: string;
  readonly position: string;
  readonly startDate: string;
  readonly endDate: string | null;
  readonly kind: string;
  readonly achievements: string;
}

// A.4.5: cuándo puede empezar a trabajar.
export type Availability =
  | "inmediata"
  | "en_15_dias"
  | "en_30_dias"
  | "fines_de_semana";

// A.4.1–A.4.5. El perfil se guarda por secciones: una sección sin guardar queda vacía
// ("" , [] o null) y una guardada siempre es válida. El avance lo calcula computeProfileCompletion.
export interface CandidateProfile {
  readonly userId: Id;
  readonly cedula: string;
  readonly birthDate: string;
  readonly mobile: string;
  readonly province: string;
  readonly canton: string;
  readonly summary: string;
  readonly portfolioUrl: string | null;
  readonly career: string;
  readonly academicStatus: AcademicStatus | null;
  readonly graduationDate: string | null;
  readonly degreeTitle: string;
  readonly experiences: readonly Experience[];
  readonly hasNoExperience: boolean;
  readonly technicalSkills: readonly SkillEntry[];
  readonly softSkills: readonly string[];
  readonly languages: readonly {
    readonly language: string;
    readonly level: string;
  }[];
  readonly availability: Availability | null;
  readonly desiredJobTypes: readonly string[];
  readonly certificates: readonly CandidateCertificate[];
  readonly updatedAt: IsoDateTime;
}

// Fase 4 del SOP: la Unidad de Empleabilidad verifica cada certificado en máximo 48 horas laborables.
export type CertificateStatus = "en_verificacion" | "verificado" | "observado";

export interface CertificateVerification {
  readonly status: CertificateStatus;
  // Fin del plazo de verificación (48 horas laborables desde la carga).
  readonly dueAt: IsoDateTime;
  // Qué debe corregir la persona cuando el certificado queda observado.
  readonly note?: string;
}

// Solo se guardan los datos del archivo (nombre, tipo y tamaño), nunca su contenido.
export interface CandidateCertificate extends UploadedDocument {
  readonly id: Id;
  readonly mimeType: string;
  readonly verification: CertificateVerification;
}

// A.5: Borrador → En revisión → Publicada, Observada o Rechazada.
export type JobStatus =
  | "borrador"
  | "en_revision"
  | "observada"
  | "rechazada"
  | "publicada"
  | "pausada"
  | "cerrada"
  | "vencida";

export type JobKind = "empleo" | "pasantia" | "proyecto";
export type WorkMode = "presencial" | "remoto" | "hibrido";
export type JobDecision = "publicada" | "observada" | "rechazada";

export interface JobReview {
  readonly decision: JobDecision;
  readonly reason: string;
  readonly reviewerId: Id;
  readonly decidedAt: IsoDateTime;
}

export interface RequiredSkill {
  readonly skill: string;
  readonly level: SkillLevel;
  readonly isMandatory: boolean;
}

export interface Job {
  readonly id: Id;
  readonly companyId: Id;
  readonly status: JobStatus;
  readonly kind: JobKind;
  readonly title: string;
  readonly area: string;
  readonly openings: number;
  readonly description: string;
  readonly careers: readonly string[];
  readonly minEducation: string;
  readonly minExperience: string;
  readonly skills: readonly RequiredSkill[];
  readonly mode: WorkMode;
  readonly canton: string;
  readonly contractType: string;
  readonly schedule: string;
  readonly salaryMin: number;
  readonly salaryMax: number;
  readonly isSalaryHidden: boolean;
  readonly publishedAt: IsoDateTime | null;
  readonly opensAt?: IsoDateTime;
  readonly closesAt: IsoDateTime;
  readonly createdAt: IsoDateTime;
  readonly publicationConfirmation?: {
    readonly version: string;
    readonly at: IsoDateTime;
  };
  readonly reviews?: readonly JobReview[];
}

// A.7: estados de la postulación; los cambios quedan en bitácora.
export type ApplicationStatus =
  | "enviada"
  | "en_revision"
  | "preseleccionada"
  | "entrevista"
  | "evaluacion"
  | "oferta"
  | "contratada"
  | "descartada"
  | "retirada";

export interface ApplicationEvent {
  readonly from: ApplicationStatus | null;
  readonly to: ApplicationStatus;
  readonly byUserId: Id;
  readonly at: IsoDateTime;
  readonly note: string;
}

// A.8: la empresa registra la contratación y el candidato la confirma (queda "pendiente de confirmar" hasta entonces).
export interface Hire {
  readonly startDate: string;
  readonly contractType: string;
  readonly salaryRange: string;
  readonly position: string;
  readonly recordedAt: IsoDateTime;
  readonly confirmedAt: IsoDateTime | null;
}

export interface Application {
  readonly id: Id;
  readonly jobId: Id;
  readonly candidateUserId: Id;
  readonly status: ApplicationStatus;
  readonly coverLetter: string;
  // A.6: confirmación de datos y consentimiento para compartir el perfil con la empresa.
  readonly consentGrantedAt: IsoDateTime;
  readonly discardReason: string | null;
  readonly interview: {
    readonly at: IsoDateTime;
    readonly mode: string;
    readonly place: string;
  } | null;
  readonly recruiterNotes: string;
  readonly rating: number | null;
  readonly hire: Hire | null;
  readonly history: readonly ApplicationEvent[];
  readonly createdAt: IsoDateTime;
}

// 10.2: cada acción relevante deja registro con usuario, fecha y hora.
export interface AuditEntry {
  readonly id: Id;
  readonly at: IsoDateTime;
  readonly actorUserId: Id | null;
  readonly action: string;
  readonly detail: string;
}

export interface PlatformSettings {
  readonly basicSalary: number;
  readonly companyReviewHours: number;
  readonly termsVersion: string;
  readonly privacyVersion: string;
}
