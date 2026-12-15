import Link from "next/link";
import { BrandMark } from "./brand-mark";

const LINKS = [
  { href: "/terminos", label: "Términos de uso" },
  { href: "/privacidad", label: "Política de privacidad" },
  { href: "/creditos", label: "Créditos de las fotos" },
] as const;

export function SiteFooter() {
  return (
    <footer className="bg-brand text-brand-foreground">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 in-[body:has([data-tab-bar])]:pb-26 md:flex-row md:items-center md:justify-between md:px-6 md:in-[body:has([data-tab-bar])]:pb-10">
        <div className="space-y-1">
          <p className="flex items-center gap-2 text-lg font-bold">
            <BrandMark className="size-7" />
            Empleo ULEAM
          </p>
          <p className="text-brand-foreground/80">Prototipo académico IS-701 · ULEAM · Datos 100 % ficticios</p>
        </div>
        <ul className="flex flex-col md:flex-row md:gap-6">
          {LINKS.map(({ href, label }) => (
            <li key={href}>
              <Link href={href} className="inline-flex min-h-11 items-center underline-offset-4 hover:underline">
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
