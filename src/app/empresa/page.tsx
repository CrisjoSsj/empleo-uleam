"use client";

import { RequireRole } from "@/features/auth/session";
import { CompanyHome } from "@/features/company/ui/company-home";

export default function CompanyHomePage() {
  return <RequireRole role="empresa">{(user) => <CompanyHome user={user} />}</RequireRole>;
}
