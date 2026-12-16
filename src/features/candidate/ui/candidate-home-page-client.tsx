"use client";

import { useLayoutEffect } from "react";
import { RequireRole } from "@/features/auth/session";
import { CandidateHome } from "./candidate-home";

export function CandidateHomePageClient() {
  useLayoutEffect(() => {
    document.title = "Mi búsqueda de empleo · Empleo ULEAM";
  }, []);

  return (
    <RequireRole role="candidato">
      {(user) => <CandidateHome user={user} />}
    </RequireRole>
  );
}
