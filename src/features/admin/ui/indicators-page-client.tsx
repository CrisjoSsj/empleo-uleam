"use client";

import { useLayoutEffect } from "react";
import { RequireRole } from "@/features/auth/session";
import { IndicatorsDashboard } from "./indicators-dashboard";

export function IndicatorsPageClient() {
  useLayoutEffect(() => {
    document.title = "Indicadores de la plataforma · Empleo ULEAM";
  }, []);

  return <RequireRole role="admin">{() => <IndicatorsDashboard />}</RequireRole>;
}
