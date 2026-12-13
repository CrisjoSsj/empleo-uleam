"use client";

import { RequireRole } from "@/features/auth/session";
import { MatchingScreen } from "@/features/matching/ui/matching-screen";

export default function MatchingPage() {
  return <RequireRole role="candidato">{(user) => <MatchingScreen user={user} />}</RequireRole>;
}
