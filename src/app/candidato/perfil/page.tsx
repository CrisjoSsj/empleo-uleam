"use client";

import { Suspense } from "react";
import { RequireRole } from "@/features/auth/session";
import { CertificatesSection } from "@/features/candidate/ui/certificates-section";
import { ProfileForm } from "@/features/candidate/ui/profile-form";
import { ResumeSection } from "@/features/candidate/ui/resume-section";
import { PageBody, PageHero } from "@/shared/ui/page-shell";

export default function CandidateProfilePage() {
  return (
    <RequireRole role="candidato">
      {(user) => (
        <>
          <PageHero
            size="compact"
            title="Mi perfil"
            subtitle="Tu perfil por competencias es gratis para estudiantes y graduados ULEAM. Puedes guardar y seguir después."
          />
          <PageBody width="narrow">
            {/* La sesión se comparte entre pestañas: si otra cambia de cuenta, el asistente empieza de cero con el nuevo usuario. */}
            {/* ProfileForm lee ?volver= con useSearchParams, que en un prerender necesita un Suspense alrededor. */}
            <Suspense fallback={null}>
              <ProfileForm key={user.id} user={user} />
            </Suspense>
            {/* Fuera del formulario por pasos; también se reinician al cambiar de cuenta (keys distintas entre hermanos). */}
            <CertificatesSection key={`certificados-${user.id}`} user={user} />
            <ResumeSection key={`hoja-de-vida-${user.id}`} user={user} />
          </PageBody>
        </>
      )}
    </RequireRole>
  );
}
