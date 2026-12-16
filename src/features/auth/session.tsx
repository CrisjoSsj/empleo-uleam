"use client";

import { useEffect, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import type { Role, User } from "@/shared/domain/types";
import { useDatabase, useIsHydrated } from "@/shared/storage/store";
import { buttonVariants } from "@/components/ui/button";
import { PageBody, PageHero } from "@/shared/ui/page-shell";
import { getSessionUser } from "./domain";

export const ROLE_HOME: Readonly<Record<Role, string>> = {
  candidato: "/candidato",
  empresa: "/empresa",
  admin: "/admin",
};

export const ROLE_LABEL: Readonly<Record<Role, string>> = {
  candidato: "Candidato",
  empresa: "Empresa",
  admin: "Administración",
};

export type SessionState =
  | { readonly status: "loading" }
  | { readonly status: "anonymous" }
  | { readonly status: "authenticated"; readonly user: User };

export function useSession(): SessionState {
  const isHydrated = useIsHydrated();
  const db = useDatabase();
  if (!isHydrated) return { status: "loading" };
  const user = getSessionUser(db, new Date());
  return user ? { status: "authenticated", user } : { status: "anonymous" };
}

function PageSkeleton() {
  return (
    <div aria-busy="true" aria-label="Cargando" className="flex flex-1 flex-col">
      <PageHero title={<span className="inline-block h-9 w-2/3 animate-pulse rounded-control bg-muted" />} />
      <PageBody>
        <div className="h-32 animate-pulse rounded-card bg-muted" />
        <div className="h-48 animate-pulse rounded-card bg-muted" />
      </PageBody>
    </div>
  );
}

interface RequireRoleProps {
  readonly role: Role;
  readonly children: (user: User) => ReactNode;
}

// Protege una pantalla por rol: sin sesión lleva a ingresar y luego regresa a la misma página.
export function RequireRole({ role, children }: RequireRoleProps) {
  const session = useSession();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (session.status === "anonymous") {
      // Con la consulta (por ejemplo ?volver=/vacantes/j-7), que se lee de window.location para no exigir
      // useSearchParams, y con él un Suspense, en cada pantalla protegida. /ingresar la valida con safeNextPath.
      router.replace(`/ingresar?siguiente=${encodeURIComponent(`${pathname}${window.location.search}`)}`);
    }
  }, [session.status, router, pathname]);

  if (session.status !== "authenticated") return <PageSkeleton />;
  if (session.user.role !== role) {
    return (
      <section className="mx-auto w-full max-w-6xl space-y-5 px-4 py-12 md:px-6">
        <h1 className="text-3xl font-bold">
          Esta sección es para {ROLE_LABEL[role].toLowerCase()}
        </h1>
        <p className="text-muted-foreground">
          Ingresaste como {ROLE_LABEL[session.user.role].toLowerCase()}. Vuelve
          a tu inicio para seguir.
        </p>
        <Link href={ROLE_HOME[session.user.role]} className={buttonVariants()}>
          Ir a mi inicio
        </Link>
      </section>
    );
  }
  return <>{children(session.user)}</>;
}
