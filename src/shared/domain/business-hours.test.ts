import { describe, expect, it } from "vitest";
import { addBusinessHours } from "./business-hours";

// Fechas en hora de Ecuador (UTC−5), sin importar la zona horaria del equipo que corre las pruebas:
// el lunes 14 de diciembre de 2026 abre la semana de prueba.
function at(day: number, hour: number, minute = 0): Date {
  return new Date(Date.UTC(2026, 11, day, hour + 5, minute));
}

describe("addBusinessHours (Monday to Friday, 08:00–16:00)", () => {
  it("adds 48 business hours from Monday 10:00 to Tuesday 10:00 of the following week", () => {
    expect(addBusinessHours(at(14, 10), 48)).toEqual(at(22, 10));
  });

  it("stays within the same day when the hours fit before 16:00", () => {
    expect(addBusinessHours(at(14, 10), 3)).toEqual(at(14, 13));
    expect(addBusinessHours(at(14, 8), 8)).toEqual(at(14, 16));
  });

  it("carries the remainder over the weekend from Friday 15:00", () => {
    expect(addBusinessHours(at(18, 15), 2)).toEqual(at(21, 9));
    expect(addBusinessHours(at(18, 15), 48)).toEqual(at(28, 15));
  });

  it("starts counting on Monday at 08:00 when the start falls on a weekend", () => {
    expect(addBusinessHours(at(19, 11), 1)).toEqual(at(21, 9));
    expect(addBusinessHours(at(20, 23, 30), 48)).toEqual(at(28, 16));
  });

  it("starts counting at 08:00 when the start is before opening", () => {
    expect(addBusinessHours(at(15, 6, 30), 2)).toEqual(at(15, 10));
    expect(addBusinessHours(at(15, 6, 30), 48)).toEqual(at(22, 16));
  });

  it("starts counting the next business morning when the start is after 16:00", () => {
    expect(addBusinessHours(at(16, 18), 1)).toEqual(at(17, 9));
    expect(addBusinessHours(at(18, 19), 1)).toEqual(at(21, 9));
  });

  it("treats exactly 16:00 as closed", () => {
    expect(addBusinessHours(at(16, 16), 1)).toEqual(at(17, 9));
    expect(addBusinessHours(at(16, 16), 48)).toEqual(at(24, 16));
  });

  it("keeps minutes and handles fractions of an hour", () => {
    expect(addBusinessHours(at(14, 15, 45), 0.5)).toEqual(at(15, 8, 15));
  });

  it("does not change the start date it receives", () => {
    const start = at(14, 10);
    addBusinessHours(start, 48);
    expect(start).toEqual(at(14, 10));
  });

  it("rejects negative or non-finite hours", () => {
    expect(() => addBusinessHours(at(14, 10), -1)).toThrow(RangeError);
    expect(() => addBusinessHours(at(14, 10), Number.NaN)).toThrow(RangeError);
  });
});

// En hora de Ecuador, las 17:00 del lunes ya son las 22:00Z y las 20:00 del viernes, el sábado en UTC.
describe("addBusinessHours across UTC midnight", () => {
  it("moves an after-hours Monday start to Tuesday 08:00 Ecuador", () => {
    expect(addBusinessHours(at(14, 17), 1)).toEqual(at(15, 9));
    expect(addBusinessHours(at(14, 21), 1)).toEqual(at(15, 9));
  });

  it("moves a Friday night start (already Saturday in UTC) to Monday", () => {
    expect(addBusinessHours(at(18, 20), 1)).toEqual(at(21, 9));
  });
});
