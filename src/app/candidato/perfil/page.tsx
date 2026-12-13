"use client";

import { RequireRole } from "@/features/auth/session";
import { ProfileForm } from "@/features/candidate/ui/profile-form";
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
            <ProfileForm user={user} />
          </PageBody>
        </>
      )}
    </RequireRole>
  );
}
