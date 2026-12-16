// Escritor mínimo de PDF 1.4 hecho en el proyecto, sin bibliotecas: páginas A4, texto con Helvetica y
// Helvetica-Bold (WinAnsi), ajuste de líneas al ancho, paginación automática y tabla xref con posiciones exactas.

import { encodeWinAnsi, textWidth, wrapText, type PdfFont } from "./fonts";

export type PdfBlock =
  | { readonly kind: "title"; readonly text: string }
  | { readonly kind: "heading"; readonly text: string }
  | { readonly kind: "subheading"; readonly text: string }
  | { readonly kind: "paragraph"; readonly text: string; readonly isMuted?: boolean }
  | { readonly kind: "field"; readonly label: string; readonly value: string }
  | { readonly kind: "bullets"; readonly items: readonly string[] }
  | { readonly kind: "rule" };

export interface PdfDocument {
  // Título de las propiedades del archivo (lo muestra el visor en la pestaña).
  readonly title: string;
  readonly blocks: readonly PdfBlock[];
  // Texto al pie de cada página, junto a «Página n de N».
  readonly footer?: string;
}

const PAGE_WIDTH = 595; // A4 en puntos
const PAGE_HEIGHT = 842;
const MARGIN = 56; // unos 2 cm
const CONTENT_WIDTH = PAGE_WIDTH - 2 * MARGIN;
const FOOTER_BASELINE = 32;
const BULLET_INDENT = 12;
const BODY_SIZE = 10.5;
const BODY_LEADING = 14.5;
const TEXT_GRAY = 0.1;
const MUTED_GRAY = 0.4;
const RULE_GRAY = 0.75;

const REGULAR: PdfFont = "Helvetica";
const BOLD: PdfFont = "Helvetica-Bold";
const FONT_RESOURCE: Readonly<Record<PdfFont, string>> = { Helvetica: "F1", "Helvetica-Bold": "F2" };

type DrawOp =
  | {
      readonly kind: "text";
      readonly text: string;
      readonly font: PdfFont;
      readonly size: number;
      readonly x: number;
      readonly y: number;
      readonly gray: number;
    }
  | { readonly kind: "line"; readonly x1: number; readonly x2: number; readonly y: number; readonly gray: number };

interface TextStyle {
  readonly font: PdfFont;
  readonly size: number;
  readonly leading: number;
  readonly gray: number;
}

const BODY: TextStyle = { font: REGULAR, size: BODY_SIZE, leading: BODY_LEADING, gray: TEXT_GRAY };
const MUTED: TextStyle = { ...BODY, gray: MUTED_GRAY };
const STYLES = {
  title: { font: BOLD, size: 18, leading: 22, gray: TEXT_GRAY },
  heading: { font: BOLD, size: 12, leading: 16, gray: TEXT_GRAY },
  subheading: { font: BOLD, size: BODY_SIZE, leading: BODY_LEADING, gray: TEXT_GRAY },
} as const satisfies Record<string, TextStyle>;
const SPACE_BEFORE_HEADING = 14;
const SPACE_AFTER_BLOCK = 4;

// ── Composición: de bloques a operaciones de dibujo por página ──

function layout(blocks: readonly PdfBlock[]): DrawOp[][] {
  const pages: DrawOp[][] = [[]];
  let cursor = PAGE_HEIGHT - MARGIN; // borde superior de la próxima línea

  const page = () => pages[pages.length - 1] ?? [];
  const isPageEmpty = () => page().length === 0;
  const ensureSpace = (height: number) => {
    if (cursor - height >= MARGIN || isPageEmpty()) return;
    pages.push([]);
    cursor = PAGE_HEIGHT - MARGIN;
  };
  const skip = (height: number) => {
    if (!isPageEmpty()) cursor -= height;
  };
  const line = (text: string, style: TextStyle, x = MARGIN) => {
    ensureSpace(style.leading);
    if (text) page().push({ kind: "text", text, font: style.font, size: style.size, x, y: cursor - style.size, gray: style.gray });
    cursor -= style.leading;
  };
  const rule = () => {
    page().push({ kind: "line", x1: MARGIN, x2: PAGE_WIDTH - MARGIN, y: cursor - 3, gray: RULE_GRAY });
    cursor -= 8;
  };
  const wrapped = (text: string, style: TextStyle, x = MARGIN, width = CONTENT_WIDTH) =>
    text.split(/\n+/).forEach((paragraph) =>
      wrapText(paragraph, style.font, style.size, width).forEach((part) => line(part, style, x)),
    );

  for (const block of blocks) {
    switch (block.kind) {
      case "title":
        wrapped(block.text, STYLES.title);
        cursor -= SPACE_AFTER_BLOCK;
        break;
      case "heading":
        skip(SPACE_BEFORE_HEADING);
        // El título de sección nunca queda solo al final de la página: pide lugar para una línea más.
        ensureSpace(STYLES.heading.leading + 8 + BODY_LEADING);
        line(block.text, STYLES.heading);
        rule();
        break;
      case "subheading":
        skip(SPACE_AFTER_BLOCK);
        ensureSpace(STYLES.subheading.leading + BODY_LEADING);
        wrapped(block.text, STYLES.subheading);
        break;
      case "paragraph":
        wrapped(block.text, block.isMuted ? MUTED : BODY);
        cursor -= SPACE_AFTER_BLOCK;
        break;
      case "field": {
        const label = `${block.label}: `;
        const labelWidth = textWidth(label, BOLD, BODY_SIZE);
        const parts = wrapText(block.value, REGULAR, BODY_SIZE, CONTENT_WIDTH, CONTENT_WIDTH - labelWidth);
        line(label.trim(), { ...BODY, font: BOLD });
        const [first = "", ...rest] = parts;
        if (first) page().push({ kind: "text", text: first, font: REGULAR, size: BODY_SIZE, x: MARGIN + labelWidth, y: cursor + BODY_LEADING - BODY_SIZE, gray: TEXT_GRAY });
        rest.forEach((part) => line(part, BODY));
        break;
      }
      case "bullets":
        for (const item of block.items) {
          wrapText(item, REGULAR, BODY_SIZE, CONTENT_WIDTH - BULLET_INDENT).forEach((part, index) => {
            line(part, BODY, MARGIN + BULLET_INDENT);
            if (index === 0) page().push({ kind: "text", text: "•", font: REGULAR, size: BODY_SIZE, x: MARGIN + 2, y: cursor + BODY_LEADING - BODY_SIZE, gray: TEXT_GRAY });
          });
        }
        cursor -= SPACE_AFTER_BLOCK;
        break;
      case "rule":
        ensureSpace(8);
        rule();
        break;
    }
  }
  return pages;
}

function withFooter(pages: DrawOp[][], footer: string | undefined): DrawOp[][] {
  const footerStyle = { font: REGULAR, size: 8.5, y: FOOTER_BASELINE, gray: MUTED_GRAY } as const;
  return pages.map((ops, index) => {
    const pageNumber = `Página ${index + 1} de ${pages.length}`;
    const numberX = PAGE_WIDTH - MARGIN - textWidth(pageNumber, REGULAR, footerStyle.size);
    return [
      ...ops,
      ...(footer ? [{ kind: "text", text: footer, x: MARGIN, ...footerStyle } as const] : []),
      { kind: "text", text: pageNumber, x: numberX, ...footerStyle } as const,
    ];
  });
}

// ── Serialización a bytes ──

const ASCII = new TextEncoder();
const BACKSLASH = 0x5c;
const ESCAPED_BYTES = new Set([0x28, 0x29, BACKSLASH]); // ( ) \

function number(value: number): string {
  return String(Math.round(value * 100) / 100);
}

// Cadena literal de PDF: «(», «)» y «\» van precedidos de «\».
function stringLiteral(text: string): Uint8Array {
  const bytes: number[] = [0x28];
  encodeWinAnsi(text).forEach((byte) => {
    if (ESCAPED_BYTES.has(byte)) bytes.push(BACKSLASH);
    bytes.push(byte);
  });
  bytes.push(0x29);
  return Uint8Array.from(bytes);
}

// Texto de las propiedades del documento en UTF-16BE (admite cualquier carácter).
function utf16Hex(text: string): string {
  const units = Array.from({ length: text.length }, (_, index) => text.charCodeAt(index).toString(16).padStart(4, "0"));
  return `<FEFF${units.join("").toUpperCase()}>`;
}

function concat(parts: readonly Uint8Array[]): Uint8Array<ArrayBuffer> {
  const result = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    result.set(part, offset);
    offset += part.length;
  }
  return result;
}

function contentStream(ops: readonly DrawOp[]): Uint8Array {
  const parts = ops.flatMap((op): Uint8Array[] =>
    op.kind === "line"
      ? [ASCII.encode(`${number(op.gray)} G 0.6 w ${number(op.x1)} ${number(op.y)} m ${number(op.x2)} ${number(op.y)} l S\n`)]
      : [
          ASCII.encode(`BT /${FONT_RESOURCE[op.font]} ${number(op.size)} Tf ${number(op.gray)} g ${number(op.x)} ${number(op.y)} Td `),
          stringLiteral(op.text),
          ASCII.encode(" Tj ET\n"),
        ],
  );
  return concat(parts);
}

function serialize(pages: readonly (readonly DrawOp[])[], title: string): Uint8Array<ArrayBuffer> {
  const FIRST_PAGE_OBJECT = 6;
  const pageRefs = pages.map((_, index) => `${FIRST_PAGE_OBJECT + 2 * index} 0 R`).join(" ");
  const font = (name: PdfFont) => `<< /Type /Font /Subtype /Type1 /BaseFont /${name} /Encoding /WinAnsiEncoding >>`;
  const objects: Uint8Array[] = [
    ASCII.encode("<< /Type /Catalog /Pages 2 0 R >>"),
    ASCII.encode(`<< /Type /Pages /Kids [${pageRefs}] /Count ${pages.length} >>`),
    ASCII.encode(font(REGULAR)),
    ASCII.encode(font(BOLD)),
    ASCII.encode(`<< /Title ${utf16Hex(title)} /Producer (Empleo ULEAM) >>`),
    ...pages.flatMap((ops, index) => {
      const content = contentStream(ops);
      return [
        ASCII.encode(
          `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH} ${PAGE_HEIGHT}] ` +
            `/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${FIRST_PAGE_OBJECT + 2 * index + 1} 0 R >>`,
        ),
        concat([ASCII.encode(`<< /Length ${content.length} >>\nstream\n`), content, ASCII.encode("\nendstream")]),
      ];
    }),
  ];

  // La cabecera binaria (bytes > 127) avisa a los programas que el archivo no es texto plano.
  const parts: Uint8Array[] = [ASCII.encode("%PDF-1.4\n"), Uint8Array.from([0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a])];
  let offset = parts.reduce((total, part) => total + part.length, 0);
  const offsets = objects.map((body, index) => {
    const object = concat([ASCII.encode(`${index + 1} 0 obj\n`), body, ASCII.encode("\nendobj\n")]);
    parts.push(object);
    const start = offset;
    offset += object.length;
    return start;
  });

  // Cada entrada de la tabla mide 20 bytes: 10 de posición, espacio, 5 de generación, espacio, n/f y fin de línea.
  const entries = offsets.map((start) => `${String(start).padStart(10, "0")} 00000 n \n`).join("");
  const size = objects.length + 1;
  parts.push(
    ASCII.encode(
      `xref\n0 ${size}\n0000000000 65535 f \n${entries}` +
        `trailer\n<< /Size ${size} /Root 1 0 R /Info 5 0 R >>\nstartxref\n${offset}\n%%EOF\n`,
    ),
  );
  return concat(parts);
}

export function renderPdf(document: PdfDocument): Uint8Array<ArrayBuffer> {
  return serialize(withFooter(layout(document.blocks), document.footer), document.title);
}
