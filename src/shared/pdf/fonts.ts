// Fuentes estándar de PDF (Type1, sin incrustar): Helvetica y Helvetica-Bold con WinAnsiEncoding.
// WinAnsi cubre el español completo (á é í ó ú ñ ü ¿ ¡ « ») en un byte por carácter.

export type PdfFont = "Helvetica" | "Helvetica-Bold";

const FIRST_CODE = 32;
const QUESTION_MARK = 0x3f;
const SPACE = 0x20;
const UNITS_PER_EM = 1000;

// Anchos AFM (milésimas del cuerpo) de los códigos WinAnsi 32 a 255, en filas de 16. 0 = código sin carácter.
// prettier-ignore
const WIDTHS: Readonly<Record<PdfFont, readonly number[]>> = {
  Helvetica: [
    278, 278, 355, 556, 556, 889, 667, 191, 333, 333, 389, 584, 278, 333, 278, 278, // 32
    556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 278, 278, 584, 584, 584, 556, // 48
    1015, 667, 667, 722, 722, 667, 611, 778, 722, 278, 500, 667, 556, 833, 722, 778, // 64
    667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 278, 278, 278, 469, 556, // 80
    333, 556, 556, 500, 556, 556, 278, 556, 556, 222, 222, 500, 222, 833, 556, 556, // 96
    556, 556, 333, 500, 278, 556, 500, 722, 500, 500, 500, 334, 260, 334, 584, 0, // 112
    556, 0, 222, 556, 333, 1000, 556, 556, 333, 1000, 667, 333, 1000, 0, 611, 0, // 128
    0, 222, 222, 333, 333, 350, 556, 1000, 333, 1000, 500, 333, 944, 0, 500, 667, // 144
    278, 333, 556, 556, 556, 556, 260, 556, 333, 737, 370, 556, 584, 333, 737, 333, // 160
    400, 584, 333, 333, 333, 556, 537, 278, 333, 333, 365, 556, 834, 834, 834, 611, // 176
    667, 667, 667, 667, 667, 667, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278, // 192
    722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611, // 208
    556, 556, 556, 556, 556, 556, 889, 500, 556, 556, 556, 556, 278, 278, 278, 278, // 224
    556, 556, 556, 556, 556, 556, 556, 584, 611, 556, 556, 556, 556, 500, 556, 500, // 240
  ],
  "Helvetica-Bold": [
    278, 333, 474, 556, 556, 889, 722, 238, 333, 333, 389, 584, 278, 333, 278, 278, // 32
    556, 556, 556, 556, 556, 556, 556, 556, 556, 556, 333, 333, 584, 584, 584, 611, // 48
    975, 722, 722, 722, 722, 667, 611, 778, 722, 278, 556, 722, 611, 833, 722, 778, // 64
    667, 778, 722, 667, 611, 722, 667, 944, 667, 667, 611, 333, 278, 333, 584, 556, // 80
    333, 556, 611, 556, 611, 556, 333, 611, 611, 278, 278, 556, 278, 889, 611, 611, // 96
    611, 611, 389, 556, 333, 611, 556, 778, 556, 556, 500, 389, 280, 389, 584, 0, // 112
    556, 0, 278, 556, 500, 1000, 556, 556, 333, 1000, 667, 333, 1000, 0, 611, 0, // 128
    0, 278, 278, 500, 500, 350, 556, 1000, 333, 1000, 556, 333, 944, 0, 500, 667, // 144
    278, 333, 556, 556, 556, 556, 280, 556, 333, 737, 370, 556, 584, 333, 737, 333, // 160
    400, 584, 333, 333, 333, 611, 556, 278, 333, 333, 365, 556, 834, 834, 834, 611, // 176
    722, 722, 722, 722, 722, 722, 1000, 722, 667, 667, 667, 667, 278, 278, 278, 278, // 192
    722, 722, 778, 778, 778, 778, 778, 584, 778, 722, 722, 722, 722, 667, 667, 611, // 208
    556, 556, 556, 556, 556, 556, 889, 556, 556, 556, 556, 556, 278, 278, 278, 278, // 224
    611, 611, 611, 611, 611, 611, 611, 584, 611, 611, 611, 611, 611, 556, 611, 556, // 240
  ],
};

// WinAnsi (Windows-1252) usa 0x80–0x9F para comillas tipográficas, rayas, viñeta y euro.
const WIN_ANSI_EXTRA: ReadonlyMap<number, number> = new Map([
  [0x20ac, 0x80], [0x201a, 0x82], [0x0192, 0x83], [0x201e, 0x84], [0x2026, 0x85], [0x2020, 0x86],
  [0x2021, 0x87], [0x02c6, 0x88], [0x2030, 0x89], [0x0160, 0x8a], [0x2039, 0x8b], [0x0152, 0x8c],
  [0x017d, 0x8e], [0x2018, 0x91], [0x2019, 0x92], [0x201c, 0x93], [0x201d, 0x94], [0x2022, 0x95],
  [0x2013, 0x96], [0x2014, 0x97], [0x02dc, 0x98], [0x2122, 0x99], [0x0161, 0x9a], [0x203a, 0x9b],
  [0x0153, 0x9c], [0x017e, 0x9e], [0x0178, 0x9f],
]);

const LAYOUT_WHITESPACE = new Set([0x09, 0x0a, 0x0b, 0x0c, 0x0d]);

function winAnsiByte(codePoint: number): number {
  const isAscii = codePoint >= FIRST_CODE && codePoint <= 0x7e;
  const isLatin1 = codePoint >= 0xa0 && codePoint <= 0xff;
  if (isAscii || isLatin1) return codePoint;
  if (LAYOUT_WHITESPACE.has(codePoint)) return SPACE;
  return WIN_ANSI_EXTRA.get(codePoint) ?? QUESTION_MARK;
}

// Texto a bytes WinAnsi; lo que la codificación no tiene (emojis, otros alfabetos) queda como «?».
export function encodeWinAnsi(text: string): Uint8Array<ArrayBuffer> {
  const codePoints = Array.from(text.normalize("NFC"), (char) => char.codePointAt(0) ?? QUESTION_MARK);
  return Uint8Array.from(codePoints, winAnsiByte);
}

// Ancho del texto en puntos con el cuerpo indicado.
export function textWidth(text: string, font: PdfFont, size: number): number {
  const widths = WIDTHS[font];
  const units = encodeWinAnsi(text).reduce((total, byte) => total + (widths[byte - FIRST_CODE] ?? 0), 0);
  return (units * size) / UNITS_PER_EM;
}

// Corta una palabra que no cabe en ninguna línea (un enlace largo) en trozos que sí caben.
function splitLongWord(word: string, fits: (text: string) => boolean): string[] {
  const pieces: string[] = [];
  let current = "";
  for (const char of word) {
    if (current && !fits(current + char)) {
      pieces.push(current);
      current = char;
    } else {
      current += char;
    }
  }
  return current ? [...pieces, current] : pieces;
}

// Reparte el texto en líneas que no pasan de maxWidth. La primera puede ser más angosta (firstLineWidth),
// por ejemplo cuando empieza después de una etiqueta; si la primera palabra no cabe ahí, la línea queda vacía.
export function wrapText(
  text: string,
  font: PdfFont,
  size: number,
  maxWidth: number,
  firstLineWidth: number = maxWidth,
): string[] {
  const lines: string[] = [];
  const limit = () => (lines.length === 0 ? firstLineWidth : maxWidth);
  const fits = (value: string) => textWidth(value, font, size) <= limit();
  let current = "";

  for (const word of text.split(/\s+/).filter(Boolean)) {
    const candidate = current ? `${current} ${word}` : word;
    if (fits(candidate)) {
      current = candidate;
      continue;
    }
    if (current) {
      lines.push(current);
      current = "";
    } else if (limit() < maxWidth && textWidth(word, font, size) <= maxWidth) {
      lines.push("");
    }
    if (fits(word)) {
      current = word;
      continue;
    }
    const pieces = splitLongWord(word, fits);
    current = pieces.pop() ?? "";
    lines.push(...pieces);
  }
  return current ? [...lines, current] : lines;
}
