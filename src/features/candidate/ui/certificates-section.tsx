"use client";

import { useLayoutEffect, useRef, useState, type ChangeEvent } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { CandidateCertificate, User } from "@/shared/domain/types";
import { formatDateTime, formatEcuadorDate, formatFileSize } from "@/shared/format";
import { useDatabase } from "@/shared/storage/store";
import { ConfirmDialog } from "@/shared/ui/confirm-dialog";
import { FormField } from "@/shared/ui/form-field";
import { Section } from "@/shared/ui/page-shell";
import { CERTIFICATE_STATUS, StatusBadge } from "@/shared/ui/status";
import { candidateMessage, deleteCertificate, uploadCertificate } from "../actions";
import {
  CERTIFICATE_REVIEW_HOURS,
  MAX_CERTIFICATES,
  certificateFileError,
  verificationDeadline,
} from "../certificates";

const INPUT_ID = "certificado-archivo";
const ACCEPTED_FILES = "application/pdf,.pdf,image/jpeg,.jpg,.jpeg,image/png,.png";
const FORMAT_LABEL: Readonly<Record<string, string>> = {
  "application/pdf": "PDF",
  "image/jpeg": "JPG",
  "image/png": "PNG",
};

function CertificateItem({
  certificate,
  now,
  onRemove,
}: {
  readonly certificate: CandidateCertificate;
  readonly now: Date;
  readonly onRemove: () => void;
}) {
  const { verification } = certificate;
  const deadline = verificationDeadline(certificate, now);
  return (
    <li className="flex flex-wrap items-start justify-between gap-3 p-4 md:px-5">
      <div className="min-w-0 flex-1 space-y-2">
        <p className="font-semibold break-words">{certificate.name}</p>
        <p className="text-sm text-muted-foreground">
          {FORMAT_LABEL[certificate.mimeType] ?? "Archivo"} · {formatFileSize(certificate.sizeBytes)} · Subido el{" "}
          {formatEcuadorDate(certificate.uploadedAt)}
        </p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <StatusBadge meta={CERTIFICATE_STATUS[verification.status]} />
          {deadline &&
            (deadline.isOverdue ? (
              <span className="text-sm">
                El plazo de verificación venció el {formatDateTime(deadline.dueAt)}; la Unidad de Empleabilidad aún no responde.
              </span>
            ) : (
              <span className="text-sm text-muted-foreground">Respuesta hasta el {formatDateTime(deadline.dueAt)}</span>
            ))}
        </div>
        {verification.status === "observado" && (
          <div className="space-y-1 text-sm">
            {verification.note && <p className="wrap-anywhere">Qué corregir: {verification.note}</p>}
            <p className="text-muted-foreground">
              Quita este certificado y sube uno corregido para que la Unidad de Empleabilidad lo verifique de nuevo.
            </p>
          </div>
        )}
      </div>
      <Button type="button" variant="ghost" onClick={onRemove} aria-label={`Quitar ${certificate.name}`}>
        <Trash2 aria-hidden="true" />
        Quitar
      </Button>
    </li>
  );
}

// Certificados del perfil con verificación simulada (fase 4 del SOP). Solo se guardan los datos del archivo.
export function CertificatesSection({ user }: { readonly user: User }) {
  const db = useDatabase();
  const inputRef = useRef<HTMLInputElement>(null);
  const limitRef = useRef<HTMLParagraphElement>(null);
  const errorFrameRef = useRef(0);
  const wasRemovedRef = useRef(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<CandidateCertificate | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const profile = db.candidates.find((item) => item.userId === user.id);
  const certificates = profile?.certificates ?? [];
  const now = new Date();

  // Next.js deja la ruta montada y oculta (Activity) al navegar: al ocultarla se descartan el error y la confirmación abierta.
  useLayoutEffect(
    () => () => {
      cancelAnimationFrame(errorFrameRef.current);
      setError(null);
      setIsConfirming(false);
    },
    [],
  );

  // Quita el error y lo vuelve a poner en el cuadro siguiente: así el aviso (role="alert") se anuncia
  // aunque la persona repita el mismo archivo y el texto sea idéntico.
  function showError(message: string | null) {
    cancelAnimationFrame(errorFrameRef.current);
    setError(null);
    if (message) errorFrameRef.current = requestAnimationFrame(() => setError(message));
  }

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    // El campo queda vacío para poder elegir de nuevo el mismo archivo; la lista o el error dicen qué pasó.
    input.value = "";
    if (!file) return;
    const fieldError = certificateFileError(file);
    const result = fieldError ? null : uploadCertificate(user.id, file);
    const message = fieldError ?? (result && !result.ok ? candidateMessage(result.error) : null);
    if (message) {
      showError(`No se agregó «${file.name}». ${message}`);
      input.focus();
      return;
    }
    showError(null);
    toast.success(
      `Subiste «${file.name}». La Unidad de Empleabilidad lo verificará en máximo ${CERTIFICATE_REVIEW_HOURS} horas laborables.`,
    );
    // Con el último cupo el campo desaparece: el foco pasa al aviso del máximo en vez de perderse.
    if (certificates.length + 1 >= MAX_CERTIFICATES) requestAnimationFrame(() => limitRef.current?.focus());
  }

  function handleRemove() {
    setIsConfirming(false);
    if (!pending) return;
    const result = deleteCertificate(user.id, pending.id);
    wasRemovedRef.current = result.ok;
    if (result.ok) toast.success(`Quitaste «${pending.name}» de tu perfil.`);
    else toast.error(candidateMessage(result.error));
  }

  return (
    <Section title="Certificados" index={0}>
      <p className="text-muted-foreground">
        Agrega tus títulos, cursos o reconocimientos. La Unidad de Empleabilidad los verifica en máximo{" "}
        {CERTIFICATE_REVIEW_HOURS} horas laborables (lunes a viernes, 08:00 a 16:00, sin contar feriados).
      </p>

      {!profile ? (
        <p className="rounded-card bg-muted p-6 text-muted-foreground">
          Para subir certificados primero guarda tus datos personales en el paso 1 de tu perfil.
        </p>
      ) : (
        <>
          {certificates.length === 0 ? (
            <p className="rounded-card bg-muted p-6 text-muted-foreground">
              Aún no subes certificados. Agrega tu título o un curso para que la Unidad de Empleabilidad lo verifique y
              aparezca en tu hoja de vida.
            </p>
          ) : (
            <ul aria-label="Tus certificados" className="divide-y overflow-hidden rounded-card border bg-card">
              {certificates.map((certificate) => (
                <CertificateItem
                  key={certificate.id}
                  certificate={certificate}
                  now={now}
                  onRemove={() => {
                    setPending(certificate);
                    setIsConfirming(true);
                  }}
                />
              ))}
            </ul>
          )}

          {certificates.length < MAX_CERTIFICATES ? (
            <FormField
              id={INPUT_ID}
              label="Agregar un certificado"
              hint="PDF de máximo 5 MB, o imagen JPG o PNG de máximo 2 MB. En este prototipo solo se guardan el nombre, el tipo y el tamaño del archivo, no su contenido; usa archivos ficticios."
              error={error}
              errorRole="alert"
            >
              {(control) => <Input {...control} ref={inputRef} type="file" accept={ACCEPTED_FILES} onChange={handleFile} />}
            </FormField>
          ) : (
            <p ref={limitRef} tabIndex={-1} className="text-muted-foreground outline-none">
              Llegaste al máximo de {MAX_CERTIFICATES} certificados. Quita uno para subir otro.
            </p>
          )}
        </>
      )}

      <ConfirmDialog
        isOpen={isConfirming}
        onOpenChange={setIsConfirming}
        title="¿Quitar este certificado?"
        description={`«${pending?.name ?? ""}» dejará de aparecer en tu perfil y en tu hoja de vida. Si lo necesitas otra vez, tendrás que subirlo y esperar una nueva verificación.`}
        confirmLabel="Sí, quitar"
        onConfirm={handleRemove}
        // El botón «Quitar» desaparece con el certificado: el foco pasa al campo para agregar otro.
        // Si no se pudo quitar, null devuelve el foco al botón, que sigue ahí.
        focusAfterConfirm={() => (wasRemovedRef.current ? inputRef.current : null)}
        isDestructive
      />
    </Section>
  );
}
