"use client";

import { RequireRole } from "@/features/auth/session";
import { IndicatorsDashboard } from "@/features/admin/ui/indicators-dashboard";

export default function IndicatorsPage() {
  return <RequireRole role="admin">{() => <IndicatorsDashboard />}</RequireRole>;
}
