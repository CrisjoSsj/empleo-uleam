import type { Metadata } from "next";
import Image from "next/image";
import { PHOTOS } from "@/assets/photos";
import { PageBody, PageHero } from "@/shared/ui/page-shell";

export const metadata: Metadata = { title: "Créditos de las fotos" };

const LINK = "font-medium text-primary underline underline-offset-4";

export default function CreditsPage() {
  return (
    <>
      <PageHero
        title="Créditos de las fotos"
        subtitle="Fotografías con licencia abierta, recortadas para la pantalla. Los logos de las empresas son ficticios y se dibujaron para este prototipo."
      />
      <PageBody>
        <ul className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {Object.values(PHOTOS).map((photo) => (
            <li key={photo.sourceUrl} className="space-y-3">
              <Image src={photo.image} alt={photo.alt} sizes="(min-width: 1024px) 360px, (min-width: 640px) 50vw, 100vw" className="aspect-3/2 w-full rounded-card object-cover" />
              <p>
                <a href={photo.sourceUrl} className={LINK}>
                  {photo.title}
                </a>
                , de {photo.author}. Licencia{" "}
                <a href={photo.licenseUrl} className={LINK}>
                  {photo.license}
                </a>
                .
              </p>
            </li>
          ))}
        </ul>
      </PageBody>
    </>
  );
}
