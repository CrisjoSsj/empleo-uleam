import type { Metadata } from "next";
import { JobPublicationScreen } from "@/features/jobs/ui/job-publication-form";

export const metadata: Metadata = { title: "Nueva vacante" };

export default function NewJobPage() {
  return <JobPublicationScreen />;
}
