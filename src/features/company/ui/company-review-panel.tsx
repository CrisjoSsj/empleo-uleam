"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { Company, User } from "@/shared/domain/types";
import { formatDate } from "@/shared/format";
import { FormField } from "@/shared/ui/form-field";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { beginCompanyReview, companyMessage, resolveCompany } from "../actions";
import { MIN_REVIEW_REASON_LENGTH, type ReviewDecision } from "../domain";

const DOCUMENT_LABELS = {
  ruc: "RUC",
  appointment: "Nombramiento",
  representativeId: "Cédula del representante",
} as const;

// Panel de la Unidad de Empleabilidad para decidir sobre una empresa (A.17, fase 4 del SOP).
export function CompanyReviewPanel({ company, admin }: { readonly company: Company; readonly admin: User }) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<ReviewDecision | null>(null);
  const [confirmApproval, setConfirmApproval] = useState(false);
  const rep = company.legalRepresentative;

  function start() {
    const result = beginCompanyReview(company.id, admin.id);
    if (!result.ok) setError(companyMessage(result.error));
  }

  function decide(decision: ReviewDecision) {
    if (decision !== "aprobada" && reason.trim().length < MIN_REVIEW_REASON_LENGTH) {
      setError(companyMessage("motivo_requerido"));
      document.getElementById(`motivo-${company.id}`)?.focus();
      return;
    }
    if (decision === "aprobada" && !confirmApproval) {
      setConfirmApproval(true);
      return;
    }
    // Rechazar es definitivo (estado final): pide confirmación antes de aplicar.
    if (decision === "rechazada" && pending !== "rechazada") {
      setPending("rechazada");
      return;
    }
    const result = resolveCompany(company.id, decision, reason, admin.id);
    if (!result.ok) setError(companyMessage(result.error));
    setPending(null);
    setConfirmApproval(false);
  }

  return (
    <div className="space-y-5 pb-6 md:pl-19">
      <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
        <div><dt className="text-muted-foreground">Nombre comercial</dt><dd className="font-medium">{company.tradeName}</dd></div>
        <div><dt className="text-muted-foreground">Ubicación</dt><dd className="font-medium">{company.canton}, {company.province}</dd></div>
        <div><dt className="text-muted-foreground">Correo institucional</dt><dd className="font-medium break-all">{company.institutionalEmail}</dd></div>
        <div><dt className="text-muted-foreground">Representante legal</dt><dd className="font-medium">{rep.fullName} · {rep.position}</dd></div>
        <div><dt className="text-muted-foreground">Cédula del representante</dt><dd className="font-medium">{rep.documentNumber}</dd></div>
        <div><dt className="text-muted-foreground">Enviado</dt><dd className="font-medium">{company.submittedAt ? formatDate(company.submittedAt) : "Sin enviar"}</dd></div>
      </dl>
      <ul className="flex flex-wrap gap-2" aria-label="Documentos cargados">
        {(Object.keys(DOCUMENT_LABELS) as (keyof typeof DOCUMENT_LABELS)[]).map((key) => (
          <li key={key} className="rounded-control border bg-card px-3 py-1.5">
            {DOCUMENT_LABELS[key]}: {company.documents[key]?.name ?? "falta"}
          </li>
        ))}
      </ul>
      <p className="rounded-control border border-warning/40 bg-warning/10 p-3 text-sm text-foreground">
        Esta demo conserva solo el nombre y el tamaño de cada PDF; el contenido del archivo no está disponible para revisión.
      </p>
      {company.reviews.length > 0 && (
        <ul className="space-y-1 text-sm text-muted-foreground">
          {company.reviews.map((review) => (
            <li key={review.decidedAt}>{formatDate(review.decidedAt)} · {review.decision}: {review.reason || "sin comentarios"}</li>
          ))}
        </ul>
      )}

      {company.status === "pendiente" && (
        <Button onClick={start}>Iniciar revisión</Button>
      )}

      {company.status === "en_revision" && (
        <div className="space-y-4">
          <FormField
            id={`motivo-${company.id}`}
            label="Motivo o comentarios"
            hint="Obligatorio al observar o rechazar; la empresa lo verá."
            error={error}
            isRequired={false}
          >
            {(control) => (
              <Textarea {...control} value={reason} onChange={(event) => { setReason(event.target.value); setError(null); }} />
            )}
          </FormField>
          <div className="flex flex-wrap gap-3">
            <Button onClick={() => setConfirmApproval(true)}>Aprobar</Button>
            <Button variant="outline" onClick={() => decide("observada")}>Observar</Button>
            <Button variant="destructive" onClick={() => decide("rechazada")}>
              {pending === "rechazada" ? "Confirmar rechazo definitivo" : "Rechazar"}
            </Button>
            {pending === "rechazada" && <Button variant="ghost" onClick={() => setPending(null)}>Cancelar</Button>}
          </div>
        </div>
      )}
      {error && company.status !== "en_revision" && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <ConfirmDialog
        isOpen={confirmApproval}
        onOpenChange={setConfirmApproval}
        title="Confirmar aprobación de empresa"
        description={<>Vas a aprobar a <strong>{company.tradeName || company.legalName}</strong>. La empresa podrá publicar vacantes después de esta decisión.</>}
        confirmLabel="Sí, aprobar empresa"
        onConfirm={() => decide("aprobada")}
      />
    </div>
  );
}
