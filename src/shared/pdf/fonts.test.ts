import { describe, expect, it } from "vitest";
import { encodeWinAnsi, textWidth, wrapText } from "./fonts";

const LONG_TEXT =
  "Ingeniera de Software graduada de la ULEAM con prácticas en desarrollo web y soporte de sistemas en el sector pesquero. Me interesa construir productos digitales útiles para empresas de Manabí.";

describe("encodeWinAnsi", () => {
  it("keeps ASCII as single bytes", () => {
    expect([...encodeWinAnsi("Manta 2026")]).toEqual([...Buffer.from("Manta 2026", "latin1")]);
  });

  it("encodes Spanish letters and punctuation with their WinAnsi bytes", () => {
    expect([...encodeWinAnsi("á")]).toEqual([0xe1]);
    expect([...encodeWinAnsi("ñ")]).toEqual([0xf1]);
    expect([...encodeWinAnsi("éíóúüÑ¿¡«»")]).toEqual([0xe9, 0xed, 0xf3, 0xfa, 0xfc, 0xd1, 0xbf, 0xa1, 0xab, 0xbb]);
  });

  it("maps the WinAnsi-only characters of the 0x80–0x9F range", () => {
    expect([...encodeWinAnsi("€•–—“”")]).toEqual([0x80, 0x95, 0x96, 0x97, 0x93, 0x94]);
  });

  it("composes decomposed accents before encoding", () => {
    expect([...encodeWinAnsi("á")]).toEqual([0xe1]);
  });

  it("replaces characters outside WinAnsi with a question mark", () => {
    expect([...encodeWinAnsi("日本🙂")]).toEqual([0x3f, 0x3f, 0x3f]);
  });

  it("turns tabs and line breaks into spaces", () => {
    expect([...encodeWinAnsi("a\tb\nc")]).toEqual([0x61, 0x20, 0x62, 0x20, 0x63]);
  });
});

describe("textWidth", () => {
  it("uses the Helvetica AFM widths scaled to the font size", () => {
    expect(textWidth("A", "Helvetica", 1000)).toBe(667);
    expect(textWidth("i", "Helvetica", 1000)).toBe(222);
    expect(textWidth("ñ", "Helvetica", 1000)).toBe(556);
    expect(textWidth("Mi", "Helvetica", 10)).toBeCloseTo(10.55);
  });

  it("uses the bold widths for Helvetica-Bold", () => {
    expect(textWidth("i", "Helvetica-Bold", 1000)).toBe(278);
    expect(textWidth("b", "Helvetica-Bold", 1000)).toBe(611);
  });
});

describe("wrapText", () => {
  it("keeps every line within the maximum width and loses no word", () => {
    const lines = wrapText(LONG_TEXT, "Helvetica", 10, 180);
    expect(lines.length).toBeGreaterThan(3);
    lines.forEach((line) => expect(textWidth(line, "Helvetica", 10)).toBeLessThanOrEqual(180));
    expect(lines.join(" ")).toBe(LONG_TEXT);
  });

  it("fills each line before breaking it", () => {
    const lines = wrapText(LONG_TEXT, "Helvetica", 10, 180);
    lines.slice(0, -1).forEach((line, index) => {
      const nextWord = lines[index + 1]?.split(" ")[0] ?? "";
      expect(textWidth(`${line} ${nextWord}`, "Helvetica", 10)).toBeGreaterThan(180);
    });
  });

  it("returns a single line when the text fits and nothing for blank text", () => {
    expect(wrapText("  Manta,   Manabí ", "Helvetica", 10, 400)).toEqual(["Manta, Manabí"]);
    expect(wrapText("   ", "Helvetica", 10, 400)).toEqual([]);
  });

  it("splits a word longer than the width by characters", () => {
    const url = "https://portafolio-de-una-persona-ficticia.example.ec/proyectos/sistema-de-trazabilidad";
    const lines = wrapText(url, "Helvetica", 10, 120);
    expect(lines.length).toBeGreaterThan(1);
    lines.forEach((line) => expect(textWidth(line, "Helvetica", 10)).toBeLessThanOrEqual(120));
    expect(lines.join("")).toBe(url);
  });

  it("uses a narrower first line and leaves it empty when the first word only fits on a full line", () => {
    const lines = wrapText(LONG_TEXT, "Helvetica", 10, 180, 60);
    expect(textWidth(lines[0] ?? "", "Helvetica", 10)).toBeLessThanOrEqual(60);
    lines.slice(1).forEach((line) => expect(textWidth(line, "Helvetica", 10)).toBeLessThanOrEqual(180));
    expect(lines.join(" ")).toBe(LONG_TEXT);

    const url = "https://valentina-zambrano.example.ec";
    expect(wrapText(url, "Helvetica", 10, 400, 40)).toEqual(["", url]);
  });
});
