import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  normalizeEmail,
  parseDate,
  validateAmount,
  validateBirthDate,
  validateCedula,
  validateChoice,
  validateChoices,
  validateConsent,
  validateDate,
  validateDateRange,
  validateEmail,
  validateHttpsUrl,
  validateImageFile,
  validateMobile,
  validatePastDate,
  validatePassword,
  validatePasswordConfirmation,
  validatePdfFile,
  validatePersonName,
  validateRuc,
  validateText,
} from "./rules";

const MB = 1024 * 1024;

describe("validateCedula (A.1: 10 dígitos, provincia, tercer dígito y módulo 10)", () => {
  it.each(["1301234561", "1310456783", "0912345675", "1709876542"])(
    "accepts the valid fictitious cédula %s",
    (cedula) => {
      expect(validateCedula(cedula)).toBeNull();
    },
  );

  it("rejects a cédula whose check digit does not match", () => {
    expect(validateCedula("1301234562")).toMatch(/dígito verificador/);
  });

  it("rejects fewer than 10 digits and says how many are needed", () => {
    expect(validateCedula("130123456")).toMatch(/10 dígitos/);
  });

  it("rejects letters", () => {
    expect(validateCedula("13012345a1")).toMatch(/solo números/);
  });

  it("rejects a province code above 24 other than 30", () => {
    expect(validateCedula("2501234567")).toMatch(/provincia/);
  });

  it("rejects a third digit of 6 or more", () => {
    expect(validateCedula("1361234567")).toMatch(/tercer dígito/);
  });
});

describe("validateRuc (A.1: 13 dígitos y estructura)", () => {
  it("accepts a natural-person RUC built from a valid cédula plus 001", () => {
    expect(validateRuc("1301234561001")).toBeNull();
  });

  it("accepts a private-company RUC with third digit 9", () => {
    expect(validateRuc("1390012345001")).toBeNull();
  });

  it("accepts a public-entity RUC with third digit 6 ending in 0001", () => {
    expect(validateRuc("1360012340001")).toBeNull();
  });

  it("rejects a RUC that is not 13 digits", () => {
    expect(validateRuc("130123456100")).toMatch(/13 dígitos/);
  });

  it("rejects a natural-person RUC that does not end in 001", () => {
    expect(validateRuc("1301234561000")).toMatch(/001/);
  });

  it("rejects a natural-person RUC whose cédula part is invalid", () => {
    expect(validateRuc("1301234562001")).toMatch(/cédula/);
  });

  it("rejects a third digit of 7 or 8", () => {
    expect(validateRuc("1370012345001")).toMatch(/tercer dígito/);
  });
});

describe("email (A.1: formato, minúsculas, máximo 120)", () => {
  it("normalizes to lowercase without surrounding spaces", () => {
    expect(normalizeEmail("  Ana.Perez@Ejemplo.EC ")).toBe(
      "ana.perez@ejemplo.ec",
    );
  });

  it("accepts a valid lowercase email", () => {
    expect(validateEmail("ana.perez@ejemplo.ec")).toBeNull();
  });

  it("rejects an email with uppercase letters", () => {
    expect(validateEmail("Ana@ejemplo.ec")).toMatch(/minúsculas/);
  });

  it("rejects an email without a domain", () => {
    expect(validateEmail("ana.perez@")).toMatch(/nombre@dominio/);
  });

  it("rejects an email longer than 120 characters", () => {
    const longEmail = `${"a".repeat(111)}@correo.ec`;
    expect(longEmail.length).toBe(121);
    expect(validateEmail(longEmail)).toMatch(/120/);
  });

  it("accepts an email of exactly 120 characters", () => {
    const email = `${"a".repeat(110)}@correo.ec`;
    expect(email.length).toBe(120);
    expect(validateEmail(email)).toBeNull();
  });
});

describe("validateMobile (A.1: 10 dígitos iniciando en 09 o +593)", () => {
  it.each(["0991234567", "+593991234567"])("accepts %s", (phone) => {
    expect(validateMobile(phone)).toBeNull();
  });

  it("rejects a number that does not start with 09", () => {
    expect(validateMobile("0891234567")).toMatch(/09/);
  });

  it("rejects 9 digits", () => {
    expect(validateMobile("099123456")).toMatch(/10 dígitos/);
  });
});

describe("validatePassword (A.1: 10+ con mayúscula, minúscula, número y símbolo)", () => {
  it("accepts a password meeting every rule", () => {
    expect(validatePassword("Manta*2026ok")).toBeNull();
  });

  it("lists every missing rule", () => {
    const error = validatePassword("manta");
    expect(error).toMatch(/10 caracteres/);
    expect(error).toMatch(/mayúscula/);
    expect(error).toMatch(/número/);
    expect(error).toMatch(/símbolo/);
    expect(error).not.toMatch(/minúscula/);
  });

  it("rejects 9 characters even with every character class", () => {
    expect(validatePassword("Mant*2026")).toMatch(/10 caracteres/);
  });

  it("rejects a confirmation that differs", () => {
    expect(
      validatePasswordConfirmation("Manta*2026ok", "Manta*2026oK"),
    ).toMatch(/no coinciden/);
    expect(
      validatePasswordConfirmation("Manta*2026ok", "Manta*2026ok"),
    ).toBeNull();
  });
});

describe("dates (A.1: dd/mm/aaaa y coherencia inicio-fin)", () => {
  it("parses a real dd/mm/aaaa date", () => {
    expect(parseDate("29/02/2024")?.getFullYear()).toBe(2024);
  });

  it("rejects an impossible date", () => {
    expect(parseDate("31/02/2026")).toBeNull();
    expect(validateDate("31/02/2026")).toMatch(/no existe/);
  });

  it("rejects the ISO format and shows the expected one", () => {
    expect(validateDate("2026-12-16")).toMatch(/dd\/mm\/aaaa/);
  });

  it("rejects an end date before the start date", () => {
    expect(validateDateRange("10/12/2026", "09/12/2026")).toMatch(/anterior/);
  });

  it("accepts the same start and end date", () => {
    expect(validateDateRange("10/12/2026", "10/12/2026")).toBeNull();
  });
});

describe("validatePastDate (a date that already happened: no future dates)", () => {
  const NOW = new Date(2026, 11, 13, 15, 0);

  it("accepts today and past dates", () => {
    expect(validatePastDate("13/12/2026", NOW)).toBeNull();
    expect(validatePastDate("01/01/2000", NOW)).toBeNull();
  });

  it("rejects tomorrow and later dates", () => {
    expect(validatePastDate("14/12/2026", NOW)).toBe(
      "La fecha no puede ser posterior a hoy.",
    );
    expect(validatePastDate("01/01/2030", NOW)).toMatch(/posterior a hoy/);
  });

  it("reports the format before the future check", () => {
    expect(validatePastDate("2030-01-01", NOW)).toMatch(/dd\/mm\/aaaa/);
    expect(validatePastDate("31/02/2020", NOW)).toMatch(/no existe/);
  });
});

describe("validateBirthDate (no future date and at least 15 years, Ecuador's minimum working age)", () => {
  const NOW = new Date(2026, 11, 13, 15, 0);

  it("accepts someone who turns 15 today or is older", () => {
    expect(validateBirthDate("13/12/2011", NOW)).toBeNull();
    expect(validateBirthDate("14/03/2001", NOW)).toBeNull();
  });

  it("rejects someone who turns 15 tomorrow", () => {
    expect(validateBirthDate("14/12/2011", NOW)).toBe(
      "Debes tener al menos 15 años, la edad mínima para trabajar en Ecuador.",
    );
  });

  it("rejects a birth date in the future and a malformed one", () => {
    expect(validateBirthDate("14/12/2026", NOW)).toMatch(/posterior a hoy/);
    expect(validateBirthDate("14-03-2001", NOW)).toMatch(/dd\/mm\/aaaa/);
  });
});

// "Hoy" es la fecha de Ecuador, no la del navegador: a las 10:00 del 13/12 en Guayaquil, en Tokio ya es 14/12.
describe("date rules use Ecuador's calendar day whatever the browser time zone", () => {
  const ECUADOR_MORNING = new Date("2026-12-13T15:00:00Z");
  let previousTimeZone: string | undefined;

  beforeAll(() => {
    previousTimeZone = process.env.TZ;
    process.env.TZ = "Asia/Tokyo";
  });

  afterAll(() => {
    if (previousTimeZone === undefined) delete process.env.TZ;
    else process.env.TZ = previousTimeZone;
  });

  it("still rejects tomorrow (Ecuador) as a past date", () => {
    expect(validatePastDate("14/12/2026", ECUADOR_MORNING)).toBe(
      "La fecha no puede ser posterior a hoy.",
    );
    expect(validatePastDate("13/12/2026", ECUADOR_MORNING)).toBeNull();
  });

  it("still rejects someone who turns 15 tomorrow in Ecuador", () => {
    expect(validateBirthDate("14/12/2011", ECUADOR_MORNING)).toMatch(
      /al menos 15 años/,
    );
    expect(validateBirthDate("13/12/2011", ECUADOR_MORNING)).toBeNull();
  });
});

describe("validateAmount (A.1: positivo con hasta 2 decimales)", () => {
  it.each(["482", "482.5", "482.50"])("accepts %s", (amount) => {
    expect(validateAmount(amount)).toBeNull();
  });

  it("rejects three decimals", () => {
    expect(validateAmount("482.505")).toMatch(/2 decimales/);
  });

  it("rejects zero and negatives", () => {
    expect(validateAmount("0")).toMatch(/mayor que 0/);
    expect(validateAmount("-5")).toMatch(/mayor que 0/);
  });

  it("rejects an amount below the given minimum and names it", () => {
    expect(validateAmount("400", { min: 482, minLabel: "el SBU" })).toMatch(
      /SBU/,
    );
    expect(validateAmount("482", { min: 482, minLabel: "el SBU" })).toBeNull();
  });
});

describe("files (A.1: PDF hasta 5 MB; JPG o PNG hasta 2 MB)", () => {
  it("accepts a PDF of exactly 5 MB", () => {
    expect(
      validatePdfFile({
        name: "titulo.pdf",
        type: "application/pdf",
        size: 5 * MB,
      }),
    ).toBeNull();
  });

  it("rejects a PDF one byte over 5 MB", () => {
    expect(
      validatePdfFile({
        name: "titulo.pdf",
        type: "application/pdf",
        size: 5 * MB + 1,
      }),
    ).toMatch(/5 MB/);
  });

  it("rejects a Word file where a PDF is required", () => {
    expect(
      validatePdfFile({
        name: "cv.docx",
        type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        size: 1000,
      }),
    ).toMatch(/PDF/);
  });

  it("accepts a PNG under 2 MB and rejects a GIF", () => {
    expect(
      validateImageFile({ name: "logo.png", type: "image/png", size: MB }),
    ).toBeNull();
    expect(
      validateImageFile({ name: "logo.gif", type: "image/gif", size: MB }),
    ).toMatch(/JPG o PNG/);
  });

  it("rejects an image over 2 MB", () => {
    expect(
      validateImageFile({
        name: "logo.jpg",
        type: "image/jpeg",
        size: 2 * MB + 1,
      }),
    ).toMatch(/2 MB/);
  });

  it("reports the size in es-EC format, rounded up so it never reads as the limit itself", () => {
    expect(
      validatePdfFile({
        name: "titulo.pdf",
        type: "application/pdf",
        size: 5 * MB + 1,
      }),
    ).toBe("El PDF pesa 5,1 MB; el máximo es 5 MB.");
    expect(
      validateImageFile({
        name: "logo.png",
        type: "image/png",
        size: 2.5 * MB,
      }),
    ).toBe("La imagen pesa 2,5 MB; el máximo es 2 MB.");
  });

  it("rejects an empty PDF or image with its own message", () => {
    expect(
      validatePdfFile({ name: "ruc.pdf", type: "application/pdf", size: 0 }),
    ).toBe("El archivo está vacío. Elige otro.");
    expect(
      validateImageFile({ name: "logo.png", type: "image/png", size: 0 }),
    ).toBe("El archivo está vacío. Elige otro.");
  });
});

describe("validateHttpsUrl (A.1: inicia con https://)", () => {
  it("accepts an https URL", () => {
    expect(validateHttpsUrl("https://empresa.ec")).toBeNull();
  });

  it("rejects an http URL", () => {
    expect(validateHttpsUrl("http://empresa.ec")).toMatch(/https:\/\//);
  });
});

describe("validateConsent (A.1: casillas no premarcadas)", () => {
  it("rejects an unchecked required consent", () => {
    expect(validateConsent(false)).toMatch(/aceptar/);
  });

  it("accepts a checked consent", () => {
    expect(validateConsent(true)).toBeNull();
  });
});

describe("validatePersonName (A.2: 2 a 60 letras, tildes, espacios, guion y apóstrofe)", () => {
  it.each(["María José", "O'Neill", "Zambrano-Mendoza", "Ñusta"])(
    "accepts %s",
    (name) => {
      expect(validatePersonName(name)).toBeNull();
    },
  );

  it("rejects digits", () => {
    expect(validatePersonName("Ana2")).toMatch(/solo letras/);
  });

  it("rejects one character", () => {
    expect(validatePersonName("A")).toMatch(/2 y 60/);
  });
});

describe("validateText (A.1: longitud y bloqueo de código)", () => {
  it("rejects HTML or script tags", () => {
    expect(
      validateText("<script>alert(1)</script> texto largo", {
        min: 5,
        max: 100,
      }),
    ).toMatch(/etiquetas/);
  });

  it("counts length after trimming", () => {
    expect(validateText("   abc   ", { min: 5, max: 100 })).toMatch(
      /al menos 5/,
    );
  });

  it("rejects text over the maximum and shows the current count", () => {
    expect(validateText("a".repeat(101), { min: 5, max: 100 })).toMatch(/101/);
  });
});

describe("validateChoice (Anexo A: listas controladas, no texto libre)", () => {
  const OPTIONS = ["Manta", "Portoviejo"] as const;

  it("accepts a value from the list", () => {
    expect(validateChoice("Manta", OPTIONS, "el cantón")).toBeNull();
  });

  it("rejects an empty value and says what to choose", () => {
    expect(validateChoice("", OPTIONS, "el cantón")).toBe(
      "Elige el cantón de la lista.",
    );
  });

  it("rejects free text outside the list", () => {
    expect(validateChoice("Quito", OPTIONS, "el cantón")).toMatch(
      /de la lista/,
    );
  });
});

describe("validateChoices (Anexo A: selección múltiple de un catálogo)", () => {
  const OPTIONS = ["Trabajo en equipo", "Liderazgo"] as const;

  it("accepts values from the list", () => {
    expect(
      validateChoices(["Liderazgo"], OPTIONS, "una habilidad blanda"),
    ).toBeNull();
  });

  it("requires at least one choice when a label is given", () => {
    expect(validateChoices([], OPTIONS, "una habilidad blanda")).toBe(
      "Elige al menos una habilidad blanda.",
    );
  });

  it("allows an empty optional selection", () => {
    expect(validateChoices([], OPTIONS, null)).toBeNull();
  });

  it("rejects values outside the list and repeated values", () => {
    expect(validateChoices(["Liderazgo", "Simpatía"], OPTIONS, null)).toMatch(
      /de la lista/,
    );
    expect(validateChoices(["Liderazgo", "Liderazgo"], OPTIONS, null)).toMatch(
      /una sola vez/,
    );
  });
});
