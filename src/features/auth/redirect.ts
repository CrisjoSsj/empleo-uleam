// Solo permite volver a rutas internas del mismo origen tras ingresar (evita redirecciones abiertas).
// La barra invertida se rechaza porque los navegadores la leen como "/" y "/\evil.com" saldría del sitio.
export function safeNextPath(next: string | null, origin: string): string | null {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return null;
  try {
    const url = new URL(next, origin);
    return url.origin === origin ? `${url.pathname}${url.search}${url.hash}` : null;
  } catch {
    return null;
  }
}
