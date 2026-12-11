import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = { title: "Mi búsqueda de empleo" };

export default function Layout({ children }: { readonly children: ReactNode }) {
  return children;
}
