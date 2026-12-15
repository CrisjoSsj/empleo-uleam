import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { PageBody, PageHero } from "@/shared/ui/page-shell";

export default function NotFound() {
  return (
    <>
      <PageHero width="narrow" title="No encontramos esta página" />
      <PageBody width="narrow">
        <p className="text-lg">El enlace puede estar incompleto o la página ya no existe.</p>
        <Link href="/" className={buttonVariants({ size: "lg" })}>Volver a las vacantes</Link>
      </PageBody>
    </>
  );
}
