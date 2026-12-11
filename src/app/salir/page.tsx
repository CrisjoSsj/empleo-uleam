"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { signOut } from "@/features/auth/actions";
import { PageBody, PageHero } from "@/shared/ui/page-shell";

// Ruta propia para cerrar sesión: así ninguna pantalla protegida reacciona antes y manda a "Ingresar".
export default function SignOutPage() {
  const router = useRouter();
  const hasRun = useRef(false);

  useEffect(() => {
    if (hasRun.current) return;
    hasRun.current = true;
    signOut();
    toast.success("Cerraste sesión. Tus datos quedan guardados.");
    router.replace("/");
  }, [router]);

  return (
    <>
      <PageHero size="compact" title="Cerrando sesión…" />
      <PageBody width="narrow">
        <div aria-busy="true" aria-label="Cerrando sesión" className="h-16 animate-pulse rounded-card bg-muted" />
      </PageBody>
    </>
  );
}
