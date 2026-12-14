import { describe, expect, it } from "vitest";
import { renderPdf, type PdfDocument } from "./writer";

// Lee los bytes del PDF como texto de un byte por carácter, para buscar en él y calcular posiciones exactas.
function latin1(bytes: Uint8Array): string {
  return Buffer.from(bytes).toString("latin1");
}

const SHORT: PdfDocument = {
  title: "Hoja de vida de prueba",
  footer: "Documento ficticio",
  blocks: [
    { kind: "title", text: "Valentina Prueba Ficticia" },
    { kind: "field", label: "Correo", value: "persona@demo.ec" },
    { kind: "heading", text: "Perfil profesional" },
    { kind: "paragraph", text: "Más de dos años en Manta, Manabí." },
    { kind: "bullets", items: ["React (nivel intermedio)", "SQL (nivel básico)"] },
    { kind: "rule" },
  ],
};

function longDocument(paragraphs: number): PdfDocument {
  const text =
    "Coordiné prácticas de desarrollo web para una cooperativa ficticia de Manabí, con revisiones semanales y pruebas automatizadas.";
  return {
    title: "Documento largo",
    footer: "Pie de página",
    blocks: Array.from({ length: paragraphs }, (_, index) => ({ kind: "paragraph", text: `${index + 1}. ${text}` }) as const),
  };
}

function pageCount(pdf: string): number {
  return pdf.match(/\/Type \/Page\b(?!s)/g)?.length ?? 0;
}

describe("renderPdf", () => {
  it("writes a PDF 1.4 header and ends with %%EOF", () => {
    const pdf = latin1(renderPdf(SHORT));
    expect(pdf.startsWith("%PDF-1.4\n")).toBe(true);
    expect(pdf.trimEnd().endsWith("%%EOF")).toBe(true);
  });

  it("points every xref entry at its object and startxref at the table", () => {
    const pdf = latin1(renderPdf(longDocument(80)));
    const startxref = Number(/startxref\n(\d+)\n%%EOF/.exec(pdf)?.[1]);
    expect(pdf.slice(startxref, startxref + 4)).toBe("xref");

    const [, first, count] = /^xref\n(\d+) (\d+)\n/.exec(pdf.slice(startxref)) ?? [];
    expect(first).toBe("0");
    const entries = pdf.slice(startxref).split("\n").slice(2, 2 + Number(count));
    expect(entries[0]).toBe("0000000000 65535 f ");
    entries.slice(1).forEach((entry, index) => {
      expect(entry).toMatch(/^\d{10} 00000 n $/);
      const offset = Number(entry.slice(0, 10));
      expect(pdf.slice(offset).startsWith(`${index + 1} 0 obj\n`)).toBe(true);
    });
    expect(pdf).toContain(`/Size ${count}`);
    expect(pdf).toMatch(/\/Root 1 0 R/);
  });

  it("declares the exact length of every content stream", () => {
    const bytes = renderPdf(longDocument(80));
    const pdf = latin1(bytes);
    const streams = [...pdf.matchAll(/<< \/Length (\d+) >>\nstream\n/g)];
    expect(streams.length).toBe(pageCount(pdf));
    streams.forEach((match) => {
      const start = (match.index ?? 0) + match[0].length;
      expect(pdf.slice(start + Number(match[1]), start + Number(match[1]) + 10)).toBe("\nendstream");
    });
  });

  it("uses standard Helvetica fonts with WinAnsiEncoding", () => {
    const pdf = latin1(renderPdf(SHORT));
    expect(pdf).toContain("/BaseFont /Helvetica /Encoding /WinAnsiEncoding");
    expect(pdf).toContain("/BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding");
    expect(pdf).toContain("/MediaBox [0 0 595 842]");
  });

  it("escapes parentheses and backslashes in text strings", () => {
    const pdf = latin1(
      renderPdf({ title: "x", blocks: [{ kind: "paragraph", text: "Cargo (Manta) con barra \\ final" }] }),
    );
    expect(pdf).toContain("(Cargo \\(Manta\\) con barra \\\\ final) Tj");
  });

  it("writes accented text as WinAnsi bytes", () => {
    const bytes = renderPdf(SHORT);
    const pdf = latin1(bytes);
    // «Más» y «Manabí» quedan con á (0xE1) e í (0xED) de un byte, no en UTF-8.
    expect(pdf).toContain("(M\xe1s de dos a\xf1os en Manta, Manab\xed.) Tj");
    expect(pdf).not.toContain("M\xc3\xa1s");
  });

  it("keeps a short document on one page with the footer and page number", () => {
    const pdf = latin1(renderPdf(SHORT));
    expect(pageCount(pdf)).toBe(1);
    expect(pdf).toContain("/Count 1");
    expect(pdf).toContain("(Documento ficticio) Tj");
    expect(pdf).toContain("(P\xe1gina 1 de 1) Tj");
  });

  it("adds pages automatically when the content does not fit", () => {
    const pdf = latin1(renderPdf(longDocument(80)));
    expect(pageCount(pdf)).toBeGreaterThanOrEqual(2);
    expect(pdf).toContain(`/Count ${pageCount(pdf)}`);
    expect(pdf).toContain(`(P\xe1gina 2 de ${pageCount(pdf)}) Tj`);
    expect(pdf).toContain("(80. Coordin");
  });

  it("stores the title in the document information as UTF-16", () => {
    const pdf = latin1(renderPdf({ title: "Ñandú", blocks: [] }));
    expect(pdf).toContain("/Title <FEFF00D10061006E006400FA>");
  });

  it("is deterministic: the same document gives the same bytes", () => {
    expect(renderPdf(SHORT)).toEqual(renderPdf(SHORT));
  });
});
