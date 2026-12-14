import { describe, expect, it } from "vitest";
import { formatDateTime, formatEcuadorDate, formatFileSize } from "./format";

const KB = 1024;
const MB = 1024 * KB;

describe("formatFileSize (es-EC)", () => {
  it("shows kilobytes below 1 MB, rounded up and never as 0 KB for a non-empty file", () => {
    expect(formatFileSize(45)).toBe("1 KB");
    expect(formatFileSize(482_133)).toBe("471 KB");
  });

  it("shows megabytes with one decimal and a decimal comma, rounded up", () => {
    expect(formatFileSize(1.5 * MB)).toBe("1,5 MB");
    expect(formatFileSize(1.41 * MB)).toBe("1,5 MB");
    expect(formatFileSize(5 * MB + 1)).toBe("5,1 MB");
    expect(formatFileSize(6 * MB)).toBe("6 MB");
  });
});

// Los plazos del SOP se leen en hora de Ecuador aunque el dispositivo esté en otra zona.
describe("formatEcuadorDate y formatDateTime (hora de Ecuador)", () => {
  // Lunes 14/12/2026 a las 22:00 en Guayaquil: en UTC y en Tokio ya es martes 15/12.
  const MONDAY_NIGHT = "2026-12-15T03:00:00.000Z";

  it("muestra el día de Ecuador, no el del dispositivo", () => {
    expect(formatEcuadorDate(MONDAY_NIGHT)).toBe("14/12/2026");
  });

  it("muestra la hora de Ecuador junto al día", () => {
    // es-EC usa reloj de 12 horas; el espacio antes de «p. m.» puede ser uno fino según el motor.
    expect(formatDateTime(MONDAY_NIGHT)).toMatch(/^14\/12\/2026 a las 10:00\s?p\.\s?m\.$/u);
    expect(formatDateTime("2026-12-22T15:00:00.000Z")).toMatch(/^22\/12\/2026 a las 10:00\s?a\.\s?m\.$/u);
  });
});
