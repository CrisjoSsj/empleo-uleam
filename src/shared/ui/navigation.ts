import {
  Building2,
  ChartColumn,
  House,
  ListChecks,
  ShieldCheck,
  UserRoundPen,
  type LucideIcon,
} from "lucide-react";
import type { Role } from "@/shared/domain/types";

export interface NavItem {
  readonly href: string;
  readonly label: string;
  // Texto corto para la barra inferior del celular; el nombre accesible sigue siendo `label`.
  readonly shortLabel?: string;
  readonly icon: LucideIcon;
}

// Navegación por rol. Cada flujo agrega aquí su entrada cuando su pantalla existe (máximo 5 por rol).
export const ROLE_NAVIGATION: Readonly<Record<Role, readonly NavItem[]>> = {
  candidato: [
    { href: "/candidato", label: "Inicio", icon: House },
    { href: "/candidato/perfil", label: "Mi perfil", icon: UserRoundPen },
    { href: "/candidato/emparejamiento", label: "Comparar competencias", shortLabel: "Comparar", icon: ListChecks },
  ],
  empresa: [{ href: "/empresa", label: "Inicio", icon: Building2 }],
  admin: [
    { href: "/admin", label: "Inicio", icon: ShieldCheck },
    { href: "/admin/indicadores", label: "Indicadores", icon: ChartColumn },
  ],
};
