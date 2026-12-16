// Datos 100 % ficticios para la demostración (regla de la rúbrica: prohibido usar datos reales).
// Cédulas y RUC tienen estructura válida pero son inventados. Contraseñas de prueba en el README.

import type {
  Application,
  CandidateProfile,
  Company,
  Job,
  User,
} from "@/shared/domain/types";
import { createEmptyDatabase, type Database } from "./database";

export const DEMO_ACCOUNTS = [
  {
    role: "candidato",
    label: "Candidata graduada",
    email: "candidato@demo.ec",
    password: "Candidato*2026",
  },
  {
    role: "empresa",
    label: "Empresa aprobada",
    email: "empresa@demo.ec",
    password: "Empresa*2026",
  },
  {
    role: "empresa",
    label: "Empresa pendiente",
    email: "pendiente@demo.ec",
    password: "Empresa*2026",
  },
  {
    role: "admin",
    label: "Gestora de carrera",
    email: "admin@demo.ec",
    password: "Admin*2026!",
  },
] as const;

const CANDIDATE_HASH =
  "pbkdf2$100000$tp5kmsjrb5uxJK5omK+6nA==$1mbpnEw9uIExmX5fsfAI+62ApOH6rAQ/eAI59syJpMqEg5qxUXeUgp/eZdUBfDrNHdc6Ot/Et6LTgyOvjMRnsg==";
const COMPANY_HASH =
  "pbkdf2$100000$H9Ws8J2h8lWbf4RaK9dnsw==$t19th8+1E5PiXYWj8qkgX7DQV37Knuh6G7a5dIvmAncjKW95sszjwx70yNj0iHCf89Q4GqF2vCo/uNPdlQi2pw==";
const ADMIN_HASH =
  "pbkdf2$100000$Sel4yC2v6Ek5BOeibUbysA==$gx+uCBKMjPzfFPNIGnu6ZxHAc/AZI4C41zct9q3bvs1Noqw5p/sw/Cwz148qGLSY6/sBo1d9J2Nol/HR4B4yew==";

const CREATED = "2026-11-20T14:00:00.000Z";

function user(
  id: string,
  role: User["role"],
  email: string,
  names: [string, string],
  hash: string,
): User {
  return {
    id,
    role,
    email,
    firstNames: names[0],
    lastNames: names[1],
    passwordHash: hash,
    status: "activa",
    createdAt: CREATED,
    failedLoginAttempts: 0,
    lockedUntil: null,
  };
}

const USERS: readonly User[] = [
  user(
    "u-cand-1",
    "candidato",
    "candidato@demo.ec",
    ["Valentina Alejandra", "Zambrano Mendoza"],
    CANDIDATE_HASH,
  ),
  user(
    "u-cand-2",
    "candidato",
    "jorge.cedeno@demo.ec",
    ["Jorge Luis", "Cedeño Intriago"],
    CANDIDATE_HASH,
  ),
  user(
    "u-emp-1",
    "empresa",
    "empresa@demo.ec",
    ["María Fernanda", "Loor Vélez"],
    COMPANY_HASH,
  ),
  user(
    "u-emp-2",
    "empresa",
    "pendiente@demo.ec",
    ["Carlos Andrés", "Macías Pico"],
    COMPANY_HASH,
  ),
  user(
    "u-admin-1",
    "admin",
    "admin@demo.ec",
    ["Gabriela Estefanía", "Moreira Alcívar"],
    ADMIN_HASH,
  ),
];

const DOC = (name: string) => ({
  name,
  sizeBytes: 482_133,
  uploadedAt: CREATED,
});

function approvedCompany(
  partial: Pick<
    Company,
    | "id"
    | "ownerUserId"
    | "ruc"
    | "legalName"
    | "tradeName"
    | "sectors"
    | "size"
    | "employees"
    | "foundedYear"
    | "description"
    | "canton"
    | "address"
    | "institutionalEmail"
    | "logoUrl"
  >,
): Company {
  return {
    status: "aprobada",
    organizationType: "empresa_privada",
    website: "",
    province: "Manabí",
    phone: "052610000",
    legalRepresentative: {
      documentNumber: "0912345675",
      fullName: "Representante ficticio",
      position: "Gerente general",
      email: partial.institutionalEmail,
      mobile: "0990000000",
    },
    documents: {
      ruc: DOC("RUC.pdf"),
      appointment: DOC("nombramiento.pdf"),
      representativeId: DOC("cedula.pdf"),
    },
    submittedAt: "2026-11-24T15:00:00.000Z",
    reviews: [
      {
        decision: "aprobada",
        reason: "Documentos verificados.",
        reviewerId: "u-admin-1",
        decidedAt: "2026-11-25T15:00:00.000Z",
      },
    ],
    ...partial,
  };
}

const COMPANIES: readonly Company[] = [
  {
    id: "c-1",
    ownerUserId: "u-emp-1",
    status: "aprobada",
    organizationType: "empresa_privada",
    ruc: "1390012345001",
    legalName: "Conservera del Pacífico Manta S.A.",
    tradeName: "Conservera del Pacífico",
    sectors: ["Industria alimentaria", "Pesca y acuacultura"],
    size: "grande",
    employees: 1240,
    foundedYear: 1998,
    description:
      "Procesamos y exportamos conservas de atún desde el puerto de Manta a Europa y Latinoamérica. Buscamos talento en calidad, logística, tecnología y administración para nuestras plantas de Manta y Jaramijó.",
    logoUrl: "/logos/conservera-pacifico.svg",
    website: "https://conservera-pacifico.example.ec",
    province: "Manabí",
    canton: "Manta",
    address: "Km 5,5 vía Manta–Montecristi, parque industrial",
    phone: "052623456",
    institutionalEmail: "talento@conservera-pacifico.example.ec",
    legalRepresentative: {
      documentNumber: "1310456783",
      fullName: "Ricardo Esteban Chávez Delgado",
      position: "Gerente general",
      email: "gerencia@conservera-pacifico.example.ec",
      mobile: "0987654321",
    },
    documents: {
      ruc: DOC("RUC-conservera.pdf"),
      appointment: DOC("nombramiento-gerente.pdf"),
      representativeId: DOC("cedula-representante.pdf"),
    },
    submittedAt: "2026-11-21T15:00:00.000Z",
    reviews: [
      {
        decision: "aprobada",
        reason: "RUC activo, nombramiento vigente y planta verificada.",
        reviewerId: "u-admin-1",
        decidedAt: "2026-11-22T16:30:00.000Z",
      },
    ],
  },
  {
    id: "c-2",
    ownerUserId: "u-emp-2",
    status: "pendiente",
    organizationType: "pyme",
    ruc: "1390087654001",
    legalName: "Agroexportadora Valle del Portoviejo Cía. Ltda.",
    tradeName: "Valle del Portoviejo",
    sectors: ["Agricultura y agroexportación"],
    size: "pequena",
    employees: 38,
    foundedYear: 2019,
    description:
      "Acopiamos y exportamos cacao fino de aroma y frutas tropicales de productores de Portoviejo, Santa Ana y Rocafuerte, con trazabilidad desde la finca hasta el contenedor.",
    logoUrl: "/logos/valle-portoviejo.svg",
    website: "",
    province: "Manabí",
    canton: "Portoviejo",
    address: "Av. Universitaria y calle Pedro Gual, bodega 3",
    phone: "0991234567",
    institutionalEmail: "rrhh@valleportoviejo.example.ec",
    legalRepresentative: {
      documentNumber: "1301234561",
      fullName: "Carlos Andrés Macías Pico",
      position: "Gerente propietario",
      email: "pendiente@demo.ec",
      mobile: "0991234567",
    },
    documents: {
      ruc: DOC("RUC-valle.pdf"),
      appointment: DOC("nombramiento.pdf"),
      representativeId: DOC("cedula.pdf"),
    },
    submittedAt: "2026-12-10T21:15:00.000Z",
    reviews: [],
  },
  approvedCompany({
    id: "c-3",
    logoUrl: "/logos/murcielago-suites.svg",
    ownerUserId: "u-emp-3",
    ruc: "1390034567001",
    legalName: "Hotelera Playa Murciélago Suites S.A.",
    tradeName: "Murciélago Suites",
    sectors: ["Turismo y hotelería"],
    size: "mediana",
    employees: 86,
    foundedYear: 2012,
    description:
      "Hotel de 120 habitaciones frente a la playa de Manta, con centro de convenciones y restaurante. Recibimos cruceristas y viajeros de negocios todo el año.",
    canton: "Manta",
    address: "Malecón de Manta y calle M1, frente a la playa",
    institutionalEmail: "talento@murcielago-suites.example.ec",
  }),
  approvedCompany({
    id: "c-4",
    logoUrl: "/logos/nodo-digital.svg",
    ownerUserId: "u-emp-4",
    ruc: "1390045678001",
    legalName: "Nodo Digital Manabí Cía. Ltda.",
    tradeName: "Nodo Digital",
    sectors: ["Tecnología y software"],
    size: "pequena",
    employees: 24,
    foundedYear: 2021,
    description:
      "Desarrollamos software a la medida para cooperativas, exportadoras y municipios de la costa. Equipo remoto con oficina en Portoviejo.",
    canton: "Portoviejo",
    address: "Calle Olmedo y avenida América, edificio Torre Centro, piso 4",
    institutionalEmail: "equipo@nododigital.example.ec",
  }),
];

const CANDIDATES: readonly CandidateProfile[] = [
  {
    userId: "u-cand-1",
    cedula: "1301234561",
    birthDate: "14/03/2001",
    mobile: "0998765432",
    province: "Manabí",
    canton: "Manta",
    summary:
      "Ingeniera de Software graduada de la ULEAM con prácticas en desarrollo web y soporte de sistemas en el sector pesquero. Me interesa construir productos digitales útiles para empresas de Manabí.",
    portfolioUrl: "https://valentina-zambrano.example.ec",
    career: "Ingeniería de Software",
    academicStatus: "graduado",
    graduationDate: "28/08/2026",
    degreeTitle: "Ingeniera de Software",
    experiences: [
      {
        organization: "Cooperativa de Ahorro y Crédito Costa Azul (ficticia)",
        position: "Practicante de desarrollo web",
        startDate: "03/02/2025",
        endDate: "30/07/2025",
        kind: "Prácticas preprofesionales",
        achievements:
          "Migré el formulario de solicitudes de crédito a React y reduje los errores de captura.",
      },
    ],
    hasNoExperience: false,
    technicalSkills: [
      { skill: "React", level: "intermedio" },
      { skill: "TypeScript", level: "intermedio" },
      { skill: "SQL", level: "intermedio" },
      { skill: "Diseño UX", level: "basico" },
    ],
    softSkills: ["Trabajo en equipo", "Resolución de problemas"],
    languages: [{ language: "Inglés", level: "B1" }],
    // Perfil parcial a propósito (80 %): falta la disponibilidad, para mostrar el avance en la demostración.
    availability: null,
    desiredJobTypes: ["Tiempo completo", "Remoto"],
    // Certificado ya verificado (fase 4 del SOP): subido el viernes 20/11 a las 09:00 de Ecuador, con plazo
    // de 48 horas laborables hasta el lunes 30/11 a las 09:00.
    certificates: [
      {
        ...DOC("titulo-ingenieria-software.pdf"),
        id: "cert-1",
        mimeType: "application/pdf",
        verification: { status: "verificado", dueAt: "2026-11-30T14:00:00.000Z" },
      },
    ],
    updatedAt: "2026-12-01T13:00:00.000Z",
  },
  {
    userId: "u-cand-2",
    cedula: "1310456783",
    birthDate: "02/11/2003",
    mobile: "0987001122",
    province: "Manabí",
    canton: "Portoviejo",
    summary:
      "Estudiante de último nivel de Comercio Exterior. Busco prácticas en logística o exportaciones para aplicar lo aprendido en clasificación arancelaria y negociación internacional.",
    portfolioUrl: null,
    career: "Comercio Exterior",
    academicStatus: "estudiante_ultimo_nivel",
    graduationDate: null,
    degreeTitle: "",
    experiences: [],
    hasNoExperience: true,
    technicalSkills: [
      { skill: "Comercio exterior y aduanas", level: "intermedio" },
      { skill: "Excel avanzado", level: "intermedio" },
      { skill: "Logística y cadena de suministro", level: "basico" },
    ],
    softSkills: ["Comunicación efectiva"],
    languages: [{ language: "Inglés", level: "A2" }],
    availability: "inmediata",
    desiredJobTypes: ["Prácticas"],
    certificates: [],
    updatedAt: "2026-12-05T18:20:00.000Z",
  },
];

function job(
  partial: Pick<
    Job,
    "id" | "title" | "area" | "kind" | "description" | "skills" | "careers"
  > &
    Partial<Job>,
): Job {
  return {
    companyId: "c-1",
    status: "publicada",
    openings: 1,
    minEducation: "Tercer nivel",
    minExperience: "Sin experiencia",
    mode: "presencial",
    canton: "Manta",
    contractType: "Indefinido",
    schedule: "Completa",
    salaryMin: 600,
    salaryMax: 850,
    isSalaryHidden: false,
    publishedAt: "2026-12-02T14:00:00.000Z",
    closesAt: "2027-01-31T23:59:00.000Z",
    createdAt: "2026-12-01T14:00:00.000Z",
    ...partial,
  };
}

const JOBS: readonly Job[] = [
  job({
    id: "j-1",
    title: "Desarrollador/a web junior para sistemas de trazabilidad",
    area: "Tecnología",
    kind: "empleo",
    mode: "hibrido",
    careers: ["Ingeniería de Software", "Tecnologías de la Información"],
    description:
      "Mantendrás y mejorarás el sistema interno que registra cada lote de atún desde la descarga hasta el contenedor de exportación. Trabajarás con React, TypeScript y SQL junto al equipo de calidad.",
    skills: [
      { skill: "React", level: "intermedio", isMandatory: true },
      { skill: "TypeScript", level: "basico", isMandatory: true },
      { skill: "SQL", level: "intermedio", isMandatory: false },
    ],
    salaryMin: 750,
    salaryMax: 950,
  }),
  job({
    id: "j-2",
    title: "Pasante de logística y exportaciones",
    area: "Logística",
    kind: "pasantia",
    contractType: "Prácticas",
    schedule: "Parcial",
    careers: ["Comercio Exterior", "Administración de Empresas"],
    description:
      "Apoyarás la preparación de documentos de exportación, la coordinación de contenedores con navieras en el puerto de Manta y el control de inventarios de producto terminado.",
    skills: [
      {
        skill: "Comercio exterior y aduanas",
        level: "basico",
        isMandatory: true,
      },
      { skill: "Excel avanzado", level: "intermedio", isMandatory: true },
      {
        skill: "Logística y cadena de suministro",
        level: "basico",
        isMandatory: false,
      },
    ],
    salaryMin: 482,
    salaryMax: 482,
    minEducation: "Estudiante de último nivel",
  }),
  job({
    id: "j-3",
    title: "Analista de control de calidad HACCP",
    area: "Calidad",
    kind: "empleo",
    canton: "Jaramijó",
    careers: ["Agroindustria", "Biología"],
    description:
      "Supervisarás los puntos críticos de control en la línea de enlatado, registrarás análisis microbiológicos y prepararás los informes para auditorías de clientes europeos.",
    skills: [
      {
        skill: "Control de calidad HACCP",
        level: "intermedio",
        isMandatory: true,
      },
      { skill: "Análisis de datos", level: "basico", isMandatory: false },
      {
        skill: "Seguridad y salud ocupacional",
        level: "basico",
        isMandatory: false,
      },
    ],
    minExperience: "1 año",
    salaryMin: 800,
    salaryMax: 1100,
  }),
  job({
    id: "j-4",
    title: "Asistente contable con manejo de facturación electrónica",
    area: "Finanzas",
    kind: "empleo",
    careers: ["Contabilidad y Auditoría"],
    description:
      "Registrarás compras y ventas, conciliarás cuentas bancarias y prepararás anexos tributarios mensuales para el SRI con el equipo de contabilidad de la planta de Manta.",
    skills: [
      { skill: "Contabilidad NIIF", level: "intermedio", isMandatory: true },
      { skill: "Tributación SRI", level: "basico", isMandatory: true },
      { skill: "Excel avanzado", level: "intermedio", isMandatory: false },
    ],
    contractType: "Plazo fijo",
    isSalaryHidden: true,
  }),
  job({
    id: "j-5",
    title: "Coordinador/a de seguridad industrial",
    area: "Operaciones",
    kind: "empleo",
    status: "en_revision",
    publishedAt: null,
    careers: ["Ingeniería Industrial"],
    description:
      "Liderarás el plan de seguridad y salud ocupacional de las plantas, investigarás incidentes y capacitarás a los equipos de cada turno en prevención de riesgos.",
    skills: [
      {
        skill: "Seguridad y salud ocupacional",
        level: "avanzado",
        isMandatory: true,
      },
      { skill: "Gestión de proyectos", level: "intermedio", isMandatory: true },
      { skill: "Atención al cliente", level: "basico", isMandatory: false },
    ],
    minExperience: "3 años",
    salaryMin: 1200,
    salaryMax: 1500,
  }),
  job({
    id: "j-6",
    companyId: "c-4",
    title: "Desarrollador/a frontend React para software de cooperativas",
    area: "Tecnología",
    kind: "empleo",
    mode: "remoto",
    canton: "Portoviejo",
    careers: ["Ingeniería de Software", "Tecnologías de la Información"],
    description:
      "Construirás pantallas en React y TypeScript para el sistema de créditos que usan cooperativas de ahorro de Manabí, con revisiones de código y pruebas automatizadas.",
    skills: [
      { skill: "React", level: "intermedio", isMandatory: true },
      { skill: "TypeScript", level: "intermedio", isMandatory: true },
      { skill: "Diseño UX", level: "basico", isMandatory: false },
    ],
    salaryMin: 900,
    salaryMax: 1200,
    publishedAt: "2026-12-08T14:00:00.000Z",
  }),
  job({
    id: "j-7",
    companyId: "c-4",
    title: "Analista de datos junior con Power BI",
    area: "Tecnología",
    kind: "empleo",
    mode: "hibrido",
    canton: "Portoviejo",
    careers: [
      "Ingeniería de Software",
      "Economía",
      "Tecnologías de la Información",
    ],
    description:
      "Prepararás tableros de cartera y morosidad para clientes del sector financiero popular, limpiando datos con SQL y presentando hallazgos a gerencia.",
    skills: [
      { skill: "SQL", level: "intermedio", isMandatory: true },
      { skill: "Power BI", level: "basico", isMandatory: true },
      { skill: "Análisis de datos", level: "intermedio", isMandatory: false },
    ],
    salaryMin: 700,
    salaryMax: 900,
  }),
  job({
    id: "j-8",
    companyId: "c-3",
    title: "Recepcionista bilingüe para turno rotativo",
    area: "Hospitalidad",
    kind: "empleo",
    schedule: "Por turnos",
    careers: ["Hospitalidad y Hotelería", "Turismo"],
    description:
      "Atenderás el registro de huéspedes nacionales y extranjeros, reservas y solicitudes de cruceristas en temporada alta, con turnos rotativos y alimentación incluida.",
    skills: [
      { skill: "Atención al cliente", level: "avanzado", isMandatory: true },
      { skill: "Inglés técnico", level: "intermedio", isMandatory: true },
      { skill: "Excel avanzado", level: "basico", isMandatory: false },
    ],
    salaryMin: 520,
    salaryMax: 600,
    publishedAt: "2026-12-09T14:00:00.000Z",
  }),
];

function application(
  partial: Pick<
    Application,
    "id" | "jobId" | "candidateUserId" | "status" | "createdAt"
  >,
): Application {
  return {
    coverLetter: "",
    consentGrantedAt: partial.createdAt,
    discardReason: null,
    interview: null,
    recruiterNotes: "",
    rating: null,
    hire: null,
    history: [
      {
        from: null,
        to: "enviada",
        byUserId: partial.candidateUserId,
        at: partial.createdAt,
        note: "",
      },
    ],
    ...partial,
  };
}

const APPLICATIONS: readonly Application[] = [
  application({
    id: "a-1",
    jobId: "j-1",
    candidateUserId: "u-cand-1",
    status: "enviada",
    createdAt: "2026-12-03T15:10:00.000Z",
  }),
  application({
    id: "a-2",
    jobId: "j-2",
    candidateUserId: "u-cand-2",
    status: "enviada",
    createdAt: "2026-12-06T19:45:00.000Z",
  }),
];

export function createSeedDatabase(): Database {
  return {
    ...createEmptyDatabase(),
    users: USERS,
    companies: COMPANIES,
    candidates: CANDIDATES,
    jobs: JOBS,
    applications: APPLICATIONS,
  };
}
