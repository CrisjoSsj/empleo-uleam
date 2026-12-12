"use client";

import { RequireRole } from "@/features/auth/session";
import { AdminHome } from "@/features/admin/ui/admin-home";

export default function AdminHomePage() {
  return <RequireRole role="admin">{(user) => <AdminHome user={user} />}</RequireRole>;
}
