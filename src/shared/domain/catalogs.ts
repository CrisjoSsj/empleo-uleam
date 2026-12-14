// Catálogos controlados (Anexo A: listas controladas, no texto libre).
// Valores de ejemplo para el prototipo; el catálogo oficial lo mantiene la administración (A.17).

import type { AcademicStatus, Availability, CertificateStatus, SkillLevel } from "./types";

export const PROVINCES = [
  "Azuay",
  "Bolívar",
  "Cañar",
  "Carchi",
  "Chimborazo",
  "Cotopaxi",
  "El Oro",
  "Esmeraldas",
  "Galápagos",
  "Guayas",
  "Imbabura",
  "Loja",
  "Los Ríos",
  "Manabí",
  "Morona Santiago",
  "Napo",
  "Orellana",
  "Pastaza",
  "Pichincha",
  "Santa Elena",
  "Santo Domingo de los Tsáchilas",
  "Sucumbíos",
  "Tungurahua",
  "Zamora Chinchipe",
] as const;

export const MANABI_CANTONS = [
  "Manta",
  "Portoviejo",
  "Montecristi",
  "Jaramijó",
  "Jipijapa",
  "Puerto López",
  "Chone",
  "Flavio Alfaro",
  "El Carmen",
  "Pedernales",
  "Jama",
  "San Vicente",
  "Sucre",
  "Tosagua",
  "Rocafuerte",
  "Junín",
  "Bolívar",
  "Pichincha",
  "Santa Ana",
  "24 de Mayo",
  "Olmedo",
  "Paján",
] as const;

export const ULEAM_CAREERS = [
  "Ingeniería de Software",
  "Tecnologías de la Información",
  "Administración de Empresas",
  "Contabilidad y Auditoría",
  "Economía",
  "Comercio Exterior",
  "Mercadotecnia",
  "Derecho",
  "Medicina",
  "Enfermería",
  "Odontología",
  "Psicología",
  "Arquitectura",
  "Ingeniería Civil",
  "Ingeniería Industrial",
  "Agroindustria",
  "Biología",
  "Turismo",
  "Hospitalidad y Hotelería",
  "Comunicación",
  "Educación Básica",
] as const;

export const TECHNICAL_SKILLS = [
  "JavaScript",
  "TypeScript",
  "React",
  "Python",
  "SQL",
  "Java",
  "Análisis de datos",
  "Excel avanzado",
  "Power BI",
  "Contabilidad NIIF",
  "Tributación SRI",
  "Control de calidad HACCP",
  "Logística y cadena de suministro",
  "Comercio exterior y aduanas",
  "Atención al cliente",
  "Ventas consultivas",
  "Marketing digital",
  "Diseño UX",
  "Redes y ciberseguridad",
  "Gestión de proyectos",
  "Seguridad y salud ocupacional",
  "Inglés técnico",
] as const;

export const SOFT_SKILLS = [
  "Trabajo en equipo",
  "Comunicación efectiva",
  "Resolución de problemas",
  "Adaptabilidad",
  "Liderazgo",
  "Pensamiento crítico",
  "Gestión del tiempo",
  "Orientación al servicio",
] as const;

export const ECONOMIC_SECTORS = [
  "Pesca y acuacultura",
  "Industria alimentaria",
  "Agricultura y agroexportación",
  "Comercio",
  "Turismo y hotelería",
  "Tecnología y software",
  "Construcción",
  "Servicios financieros",
  "Salud",
  "Educación",
  "Logística y transporte",
  "Administración pública",
] as const;

export const DISCARD_REASONS = [
  "No cumple la formación requerida",
  "No cumple la experiencia mínima",
  "No cumple las competencias obligatorias",
  "No se presentó a la entrevista",
  "Se eligió a otra persona para la plaza",
  "La vacante se cerró sin contratación",
] as const;

// A.5: tipos de contrato (también los usa el registro de contratación A.8).
export const CONTRACT_TYPES = [
  "Indefinido",
  "Plazo fijo",
  "Ocasional",
  "Por obra",
  "Prácticas",
  "Servicios profesionales",
] as const;

// A.8: rangos de remuneración; el monto exacto es opcional y el prototipo no lo pide.
export const SALARY_RANGES = [
  "Hasta $500",
  "$501 – $800",
  "$801 – $1.200",
  "$1.201 – $2.000",
  "Más de $2.000",
] as const;

// A.7: modalidad de la entrevista.
export const INTERVIEW_MODES = ["Presencial", "Videollamada", "Llamada telefónica"] as const;

// A.4.2: estado académico y nivel de cada competencia (también los muestran el detalle de la vacante y el ATS).
export const ACADEMIC_STATUS_LABEL: Readonly<Record<AcademicStatus, string>> = {
  estudiante_ultimo_nivel: "Estudiante de último nivel",
  egresado: "Egresado",
  graduado: "Graduado",
};

export const SKILL_LEVEL_LABEL: Readonly<Record<SkillLevel, string>> = {
  basico: "básico",
  intermedio: "intermedio",
  avanzado: "avanzado",
};

// A.4.2: idiomas adicionales al español y su nivel (Marco Común Europeo).
export const LANGUAGES = [
  "Inglés",
  "Francés",
  "Portugués",
  "Alemán",
  "Italiano",
  "Chino mandarín",
  "Kichwa",
] as const;

export const LANGUAGE_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2", "Nativo"] as const;

// A.4.4: tipo de experiencia.
export const EXPERIENCE_KINDS = [
  "Empleo",
  "Prácticas preprofesionales",
  "Pasantía",
  "Vinculación con la sociedad",
  "Voluntariado",
  "Emprendimiento propio",
] as const;

// A.4.5: disponibilidad y tipos de empleo que busca.
export const AVAILABILITY_LABEL: Readonly<Record<Availability, string>> = {
  inmediata: "Inmediata",
  en_15_dias: "En 15 días",
  en_30_dias: "En 30 días",
  fines_de_semana: "Solo fines de semana",
};

export const DESIRED_JOB_TYPES = [
  "Tiempo completo",
  "Medio tiempo",
  "Prácticas",
  "Por proyecto",
  "Presencial",
  "Remoto",
  "Híbrido",
] as const;

// Fase 4 del SOP: estado de la verificación de cada certificado (lo muestran el perfil y la hoja de vida).
export const CERTIFICATE_STATUS_LABEL: Readonly<Record<CertificateStatus, string>> = {
  en_verificacion: "En verificación",
  verificado: "Verificado",
  observado: "Observado",
};
