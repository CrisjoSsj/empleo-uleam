const STOP_WORDS = new Set(["del", "de", "la", "el", "y", "s.a.", "cía.", "ltda."]);
const MAX_INITIALS = 2;

// «Conservera del Pacífico» → «CP»: iniciales de las dos primeras palabras con significado.
export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter((word) => word && !STOP_WORDS.has(word.toLowerCase()))
    .slice(0, MAX_INITIALS)
    .map((word) => word[0]?.toUpperCase() ?? "")
    .join("");
}
