import {
  CircleCheck,
  CircleDashed,
  CircleX,
  Clock,
  Eye,
  type LucideIcon,
} from "lucide-react";
import { CERTIFICATE_STATUS_LABEL } from "@/shared/domain/catalogs";
import type {
  ApplicationStatus,
  CertificateStatus,
  CompanyStatus,
  JobStatus,
} from "@/shared/domain/types";
import { cn } from "@/lib/utils";

type Tone = "neutral" | "progress" | "success" | "warning" | "danger";

interface StatusMeta {
  readonly label: string;
  readonly tone: Tone;
}

// Etiquetas de estado del Anexo A (A.5, A.7, A.18). El color nunca va solo: siempre ícono y texto.
export const COMPANY_STATUS: Readonly<Record<CompanyStatus, StatusMeta>> = {
  pendiente: { label: "Pendiente", tone: "neutral" },
  en_revision: { label: "En revisión", tone: "progress" },
  observada: { label: "Observada", tone: "warning" },
  aprobada: { label: "Aprobada", tone: "success" },
  rechazada: { label: "Rechazada", tone: "danger" },
  suspendida: { label: "Suspendida", tone: "danger" },
};

export const JOB_STATUS: Readonly<Record<JobStatus, StatusMeta>> = {
  borrador: { label: "Borrador", tone: "neutral" },
  en_revision: { label: "En revisión", tone: "progress" },
  observada: { label: "Observada", tone: "warning" },
  rechazada: { label: "Rechazada", tone: "danger" },
  publicada: { label: "Publicada", tone: "success" },
  pausada: { label: "Pausada", tone: "neutral" },
  cerrada: { label: "Cerrada", tone: "neutral" },
  vencida: { label: "Vencida", tone: "danger" },
};

export const APPLICATION_STATUS: Readonly<
  Record<ApplicationStatus, StatusMeta>
> = {
  enviada: { label: "Enviada", tone: "neutral" },
  en_revision: { label: "En revisión", tone: "progress" },
  preseleccionada: { label: "Preseleccionada", tone: "progress" },
  entrevista: { label: "Entrevista", tone: "progress" },
  evaluacion: { label: "Evaluación", tone: "progress" },
  oferta: { label: "Oferta", tone: "success" },
  contratada: { label: "Contratada", tone: "success" },
  descartada: { label: "No seleccionada", tone: "danger" },
  retirada: { label: "Retirada", tone: "neutral" },
};

// A.4.5: el perfil es visible para las empresas solo si está completo y la persona lo autorizó.
export const PROFILE_VISIBILITY: Readonly<
  Record<"visible" | "oculto", StatusMeta>
> = {
  visible: { label: "Visible para empresas", tone: "success" },
  oculto: { label: "No visible para empresas", tone: "neutral" },
};

// Fase 4 del SOP: verificación de los certificados del candidato (las etiquetas vienen del catálogo, que también usa la hoja de vida).
export const CERTIFICATE_STATUS: Readonly<Record<CertificateStatus, StatusMeta>> = {
  en_verificacion: { label: CERTIFICATE_STATUS_LABEL.en_verificacion, tone: "progress" },
  verificado: { label: CERTIFICATE_STATUS_LABEL.verificado, tone: "success" },
  observado: { label: CERTIFICATE_STATUS_LABEL.observado, tone: "warning" },
};

const TONE_STYLE: Readonly<
  Record<Tone, { readonly className: string; readonly icon: LucideIcon }>
> = {
  neutral: { className: "bg-foreground/8 text-foreground", icon: CircleDashed },
  progress: { className: "bg-info/12 text-info", icon: Clock },
  success: { className: "bg-success/12 text-success", icon: CircleCheck },
  // El ámbar puro no llega a 4,5:1 sobre su fondo tintado: se mezcla con el color de texto para oscurecerlo.
  warning: {
    className: "bg-warning/15 text-[color-mix(in_oklab,var(--warning)_55%,var(--foreground))]",
    icon: Eye,
  },
  danger: { className: "bg-destructive/10 text-destructive", icon: CircleX },
};

export function StatusBadge({
  meta,
  className,
}: {
  readonly meta: StatusMeta;
  readonly className?: string;
}) {
  const { className: toneClass, icon: Icon } = TONE_STYLE[meta.tone];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-sm font-medium whitespace-nowrap",
        toneClass,
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-4" />
      {meta.label}
    </span>
  );
}
