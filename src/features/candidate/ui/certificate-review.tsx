"use client";

import { useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import type { CandidateCertificate, Id, User } from "@/shared/domain/types";
import { formatDateTime, formatEcuadorDate, formatFileSize } from "@/shared/format";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { FormField, focusFirstInvalid } from "@/shared/ui/form-field";
import { certificateReviewMessage, resolveCertificate } from "../actions";
import {
  CERTIFICATE_NOTE_LIMITS,
  certificateNoteError,
  verificationDeadline,
  type CertificateDecision,
} from "../certificates";

// result abre el aviso que confirma la decisión; quien la muestra agrega el archivo y la persona.
// Al verificar no se usa el texto de «Qué debe corregir»: si hay un borrador, la confirmación avisa que se descarta.
const DISCARDED_NOTE = " Se descartará el texto que escribiste en «Qué debe corregir».";

const DECISIONS: Record<CertificateDecision, { title: string; result: string; detail: string }> = {
  verificado: {
    title: "¿Marcar este certificado como verificado?",
    result: "Marcaste como verificado",
    detail: "La persona verá «Verificado» en su perfil y en su hoja de vida.",
  },
  observado: {
    title: "¿Observar este certificado?",
    result: "Observaste",
    detail: "La persona verá qué debe corregir junto al certificado y podrá subir uno corregido.",
  },
};

// Revisión de un certificado en verificación (fase 4 del SOP), como la curaduría de vacantes.
export function CertificateReview({
  reviewer,
  candidateUserId,
  certificate,
  now,
  onSuccess,
}: {
  readonly reviewer: User;
  readonly candidateUserId: Id;
  readonly certificate: CandidateCertificate;
  readonly now: Date;
  readonly onSuccess: (message: string) => void;
}) {
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [decision, setDecision] = useState<CertificateDecision>("verificado");
  const [isConfirming, setIsConfirming] = useState(false);
  const form = useRef<HTMLFormElement>(null);
  const deadline = verificationDeadline(certificate, now);
  const noteId = `observacion-certificado-${certificate.id}`;
  const discardsNote = decision === "verificado" && note.trim().length > 0;

  function ask(next: CertificateDecision) {
    const error = certificateNoteError(next, note);
    setNoteError(error);
    setMessage("");
    if (error) {
      requestAnimationFrame(() => focusFirstInvalid(form.current));
      return;
    }
    setDecision(next);
    setIsConfirming(true);
  }

  function observe(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    ask("observado");
  }

  function confirm() {
    setIsConfirming(false);
    const result = resolveCertificate(reviewer.id, { candidateUserId, certificateId: certificate.id, decision, note });
    if (!result.ok) {
      setMessage(certificateReviewMessage(result.error));
      return;
    }
    if (decision === "verificado") setNote("");
    onSuccess(DECISIONS[decision].result);
  }

  const details = [
    ["Archivo", `${certificate.name} · ${formatFileSize(certificate.sizeBytes)}`],
    ["Subido el", formatEcuadorDate(certificate.uploadedAt)],
    [
      "Plazo de respuesta",
      deadline
        ? `${deadline.isOverdue ? "Venció el" : "Hasta el"} ${formatDateTime(deadline.dueAt)} (hora de Ecuador)`
        : "Sin plazo pendiente",
    ],
  ];

  return (
    <div className="space-y-4 border-t bg-muted/30 p-4 md:p-5">
      <h3 className="text-lg font-bold">Datos del certificado</h3>
      <dl className="grid gap-3 wrap-anywhere sm:grid-cols-2">
        {details.map(([label, value]) => (
          <div key={label}>
            <dt className="font-medium">{label}</dt>
            <dd className="text-muted-foreground">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-muted-foreground">
        El prototipo guarda solo los datos del archivo: compáralos con el certificado que la persona entregó a la Unidad.
      </p>
      <form ref={form} noValidate onSubmit={observe} className="max-w-xl space-y-4">
        <FormField
          id={noteId}
          label="Qué debe corregir"
          hint={`Solo para observar. La persona verá este texto junto al certificado. Escribe entre ${CERTIFICATE_NOTE_LIMITS.min} y ${CERTIFICATE_NOTE_LIMITS.max} caracteres.`}
          error={noteError}
        >
          {(control) => (
            <Textarea
              {...control}
              value={note}
              rows={3}
              onChange={(event) => {
                setNote(event.target.value);
                setNoteError(null);
                setMessage("");
              }}
            />
          )}
        </FormField>
        {message && (
          <p role="alert" className="text-destructive">
            {message}
          </p>
        )}
        <div className="flex flex-wrap gap-3">
          <Button type="button" onClick={() => ask("verificado")}>
            Marcar como verificado
          </Button>
          <Button type="submit" variant="outline">
            Observar
          </Button>
        </div>
      </form>
      <ConfirmDialog
        isOpen={isConfirming}
        onOpenChange={setIsConfirming}
        title={DECISIONS[decision].title}
        description={`${DECISIONS[decision].detail}${discardsNote ? DISCARDED_NOTE : ""}`}
        confirmLabel="Confirmar"
        onConfirm={confirm}
      />
    </div>
  );
}
