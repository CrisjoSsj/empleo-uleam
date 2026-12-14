"use client";

import { useLayoutEffect } from "react";
import { RequireRole } from "@/features/auth/session";
import { MatchingScreen } from "./matching-screen";

export function MatchingPageClient() {
  useLayoutEffect(() => {
    document.title = "Tus competencias y las vacantes · Empleo ULEAM";
  }, []);

  return (
    <RequireRole role="candidato">
      {(user) => <MatchingScreen user={user} />}
    </RequireRole>
  );
}
