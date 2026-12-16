"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Job } from "@/shared/domain/types";
import { canTransitionJob } from "@/shared/domain/workflows";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { canEditJob, type JobCompanyAction } from "../publication";
import { changeJobPublication } from "../publication-actions";

const ACTIONS: Record<JobCompanyAction, { label: string; description: string; success: string }> = {
  pausada: { label: "Pausar", description: "Se detendrán las nuevas postulaciones. Podrás reanudarla antes del cierre.", success: "Vacante pausada." },
  publicada: { label: "Reanudar", description: "La vacante volverá a recibir postulaciones dentro de su plazo.", success: "Vacante reanudada." },
  cerrada: { label: "Cerrar", description: "La vacante dejará de recibir postulaciones. Las postulaciones en curso se cerrarán con un motivo visible.", success: "Vacante cerrada." },
};
const OWNER_ACTIONS = ["pausada", "publicada", "cerrada"] as const;

export function JobPublicationStatus({ job, canManage }: { readonly job: Job; readonly canManage: boolean }) {
  const [confirmation, setConfirmation] = useState<JobCompanyAction | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const status = useRef<HTMLParagraphElement>(null);
  const review = job.reviews?.at(-1);
  const editable = canManage && canEditJob(job);
  const canChangeState = canManage && (job.status === "publicada" || job.status === "pausada");
  const actions = canChangeState ? OWNER_ACTIONS.filter((next) => canTransitionJob(job.status, next)) : [];
  const action = confirmation ? ACTIONS[confirmation] : null;

  function confirm() {
    if (!confirmation) return;
    setConfirmation(null);
    const result = changeJobPublication(job.id, confirmation);
    if (!result.ok) {
      setError(result.error.message);
      return;
    }
    setMessage(ACTIONS[confirmation].success);
    requestAnimationFrame(() => status.current?.focus());
  }

  if (!review && !editable && actions.length === 0 && !message && job.status !== "en_revision") return null;

  return <section aria-label="Publicación de la vacante" className={cn("space-y-4", (review || job.status === "en_revision") && "rounded-card bg-muted p-5 md:p-6")}>
    <p ref={status} role="status" tabIndex={-1} className={message ? "font-medium" : "sr-only"}>{message}</p>
    {error && <p role="alert" className="text-destructive">{error}</p>}
    {review && <div className="space-y-1"><h2 className="font-bold">Motivo de curaduría</h2><p className="wrap-anywhere">{review.reason}</p></div>}
    {job.status === "en_revision" && <p>La Unidad de Empleabilidad está revisando tu vacante.</p>}
    {editable && <Link href={`/empresa/vacantes/${job.id}/editar`} className={buttonVariants()}>{job.status === "observada" ? "Corregir vacante" : "Editar borrador"}</Link>}
    {actions.length > 0 && <div className="flex flex-wrap gap-3">{actions.map((next) =>
      <Button key={next} type="button" variant="outline" onClick={() => { setError(""); setMessage(""); setConfirmation(next); }}>{ACTIONS[next].label} vacante</Button>
    )}</div>}
    {action && <ConfirmDialog isOpen={true} onOpenChange={(open) => { if (!open) setConfirmation(null); }} title={`¿${action.label} esta vacante?`} description={action.description} confirmLabel="Confirmar" onConfirm={confirm} isDestructive={confirmation === "cerrada"} />}
  </section>;
}
