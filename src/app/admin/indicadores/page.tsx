import type { Metadata } from "next";
import { IndicatorsPageClient } from "@/features/admin/ui/indicators-page-client";

export const metadata: Metadata = {
  title: { absolute: "Indicadores de la plataforma · Empleo ULEAM" },
};

export default function IndicatorsPage() {
  return <IndicatorsPageClient />;
}
