"use client";

import { RequireRole } from "@/features/auth/session";
import { CandidateHome } from "@/features/candidate/ui/candidate-home";

export default function CandidateHomePage() {
  return <RequireRole role="candidato">{(user) => <CandidateHome user={user} />}</RequireRole>;
}
