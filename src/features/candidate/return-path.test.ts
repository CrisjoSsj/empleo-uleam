import { describe, expect, it } from "vitest";
import { profilePathFromJob, safeJobReturnPath } from "./return-path";

describe("safeJobReturnPath (?volver= solo lleva al detalle de una vacante)", () => {
  it("acepta el detalle de una vacante", () => {
    expect(safeJobReturnPath("/vacantes/job-1")).toBe("/vacantes/job-1");
    expect(safeJobReturnPath("/vacantes/abc_DEF-123")).toBe("/vacantes/abc_DEF-123");
  });

  it.each([
    ["sin valor", null],
    ["vacío", ""],
    ["otro sitio con //", "//evil.example/vacantes/1"],
    ["URL absoluta", "https://evil.example/vacantes/1"],
    ["esquema javascript", "javascript:alert(1)"],
    ["subir de carpeta", "/vacantes/../admin"],
    ["barra invertida", "/vacantes/1\\evil"],
    ["ruta interna ajena", "/admin"],
    ["listado sin id", "/vacantes/"],
    ["con consulta", "/vacantes/1?x=https://evil.example"],
    ["con fragmento", "/vacantes/1#x"],
    ["subruta", "/vacantes/1/editar"],
  ])("rechaza %s", (_case, value) => {
    expect(safeJobReturnPath(value)).toBeNull();
  });
});

describe("profilePathFromJob", () => {
  it("arma el enlace al perfil con la vacante codificada, y vuelve a pasar la validación", () => {
    const path = profilePathFromJob("job-1");
    expect(path).toBe("/candidato/perfil?volver=%2Fvacantes%2Fjob-1");
    const volver = new URL(path, "https://empleo.example").searchParams.get("volver");
    expect(safeJobReturnPath(volver)).toBe("/vacantes/job-1");
  });
});
