import type { ReactNode } from "react";
import { PageBody, PageHero } from "./page-shell";

interface LegalSection {
  readonly title: string;
  readonly body: ReactNode;
}

export function LegalPage({
  title,
  version,
  intro,
  sections,
}: {
  readonly title: string;
  readonly version: string;
  readonly intro: string;
  readonly sections: readonly LegalSection[];
}) {
  return (
    <>
      <PageHero width="narrow" title={title} subtitle={`Versión ${version}. Texto simulado para un prototipo académico.`} />
      <PageBody width="narrow">
        <p className="text-lg">{intro}</p>
        {sections.map((section) => (
          <section key={section.title} className="space-y-2">
            <h2 className="text-2xl font-bold">{section.title}</h2>
            <div className="space-y-2 leading-relaxed [&_li]:ml-5 [&_li]:list-disc">{section.body}</div>
          </section>
        ))}
      </PageBody>
    </>
  );
}
