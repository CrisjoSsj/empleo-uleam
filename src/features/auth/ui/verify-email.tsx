"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CircleAlert, CircleCheck, Mail } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { formatRelative } from "@/shared/format";
import { useDatabase, useIsHydrated } from "@/shared/storage/store";
import { confirmEmail, resendEmail, type ActionResult } from "../actions";
import { authMessage } from "../messages";

// "Revisa tu correo": el envío es simulado, así que la bandeja se muestra aquí y el enlace verifica en el acto.
export function CheckInbox() {
  const email = useSearchParams().get("correo") ?? "";
  const db = useDatabase();
  const isHydrated = useIsHydrated();
  const [outcome, setOutcome] = useState<ActionResult<{
    email: string;
  }> | null>(null);

  const user = db.users.find((item) => item.email === email);
  const latest = db.emailVerifications
    .filter((item) => item.userId === user?.id && !item.usedAt)
    .toSorted((a, b) => b.expiresAt.localeCompare(a.expiresAt))[0];

  function handleResend() {
    const result = resendEmail(email);
    setOutcome(null);
    if (result.ok)
      toast.success("Te enviamos un enlace nuevo. Revisa la bandeja.");
    else toast.error(authMessage(result.error));
  }

  if (!isHydrated)
    return (
      <div
        aria-busy="true"
        aria-label="Cargando"
        className="h-40 animate-pulse rounded-card bg-muted"
      />
    );

  if (outcome?.ok || user?.status === "activa") {
    return (
      <div className="space-y-4">
        <p
          role="status"
          className="flex items-center gap-2 text-lg font-medium text-success"
        >
          <CircleCheck aria-hidden="true" className="size-6" />
          Tu correo quedó verificado.
        </p>
        <p className="text-muted-foreground">
          Ya puedes ingresar con tu correo y contraseña.
        </p>
        <Link href="/ingresar" className={buttonVariants({ size: "lg" })}>
          Ingresar
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <p className="text-lg">
        Enviamos un enlace de verificación a{" "}
        <strong className="break-all">{email || "tu correo"}</strong>. Ábrelo
        para activar tu cuenta; dura 24 horas.
      </p>
      {outcome && !outcome.ok && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-control bg-destructive/10 p-4 text-destructive"
        >
          <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
          {authMessage(outcome.error)}
        </p>
      )}
      <section
        aria-labelledby="bandeja-titulo"
        className="rounded-card bg-muted"
      >
        <h2
          id="bandeja-titulo"
          className="flex items-center gap-2 border-b px-5 py-4 text-base font-semibold"
        >
          <Mail aria-hidden="true" className="size-5 text-muted-foreground" />
          Bandeja simulada del prototipo
        </h2>
        {latest ? (
          <div className="space-y-4 p-5">
            <p className="font-medium">Empleo ULEAM: verifica tu correo</p>
            <p className="text-muted-foreground">
              Confirma tu correo para empezar. El enlace vence{" "}
              {formatRelative(latest.expiresAt)}.
            </p>
            <Button
              size="lg"
              onClick={() => setOutcome(confirmEmail(latest.token))}
            >
              Verificar mi correo
            </Button>
          </div>
        ) : (
          <p className="p-4 text-muted-foreground">
            No hay enlaces pendientes para este correo. Pide uno nuevo.
          </p>
        )}
      </section>
      <div className="flex flex-wrap gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={handleResend}
          disabled={!user}
        >
          Reenviar enlace
        </Button>
        <Link href="/ingresar" className={buttonVariants({ variant: "ghost" })}>
          Ir a ingresar
        </Link>
      </div>
    </div>
  );
}
