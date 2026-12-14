import type { Metadata } from "next";
import { CandidateHomePageClient } from "@/features/candidate/ui/candidate-home-page-client";

export const metadata: Metadata = {
  title: { absolute: "Mi búsqueda de empleo · Empleo ULEAM" },
};

export default function CandidateHomePage() {
  return <CandidateHomePageClient />;
}
