import type { Metadata } from "next";
import { MatchingPageClient } from "@/features/matching/ui/matching-page-client";

export const metadata: Metadata = {
  title: { absolute: "Tus competencias y las vacantes · Empleo ULEAM" },
};

export default function MatchingPage() {
  return <MatchingPageClient />;
}
