// Solo permite volver a rutas internas del mismo origen tras ingresar (evita redirecciones abiertas).
// Se valida la entrada y también la ruta normalizada: "/.//evil.com" se normaliza a "//evil.com",
// que el navegador trata como otro dominio. La barra invertida se rechaza porque se lee como "/".

function isSafeRelativePath(path: string): boolean {
  return path.startsWith("/") && !path.startsWith("//") && !path.includes("\\");
}

export function safeNextPath(
  next: string | null,
  origin: string,
): string | null {
  if (!next || !isSafeRelativePath(next)) return null;
  try {
    const url = new URL(next, origin);
    if (url.origin !== origin) return null;
    const path = `${url.pathname}${url.search}${url.hash}`;
    return isSafeRelativePath(path) ? path : null;
  } catch {
    return null;
  }
}
