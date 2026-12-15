// Símbolo de Empleo ULEAM: la «U» de la universidad recibe un punto rojo, la persona que ocupa su plaza.
export function BrandMark({ className }: { readonly className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M4.500 8.500V13a7.500 7.500 0 0 0 15 0V8.500" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
      <circle cx="12" cy="6" r="3.500" className="fill-brand-accent" />
    </svg>
  );
}
