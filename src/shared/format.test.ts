import { describe, expect, it } from "vitest";
import { formatFileSize } from "./format";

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
