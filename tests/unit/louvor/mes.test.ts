// T014: utilidades de mês e de data (sem relógio do sistema).
import { describe, expect, it } from "vitest";
import {
  dataCompleta, dataCurta, dataIsoValida, dataNoMes, datasOrdenadas, mesmoMes, primeiroDiaDoMes, rotuloDoMes,
} from "@/lib/louvor/mes";

describe("mes", () => {
  it("primeiro dia do mês", () => {
    expect(primeiroDiaDoMes("2026-11-20")).toBe("2026-11-01");
    expect(primeiroDiaDoMes("2027-01-31")).toBe("2027-01-01");
  });

  it("mesmo mês: virada de ano e meses diferentes", () => {
    expect(mesmoMes(["2026-12-06", "2026-12-27"])).toBe(true);
    expect(mesmoMes(["2026-12-27", "2027-01-03"])).toBe(false);
    expect(mesmoMes(["2026-11-29", "2026-12-06"])).toBe(false);
    expect(mesmoMes([])).toBe(true);
  });

  it("data no mês", () => {
    expect(dataNoMes("2026-11-29", "2026-11-01")).toBe(true);
    expect(dataNoMes("2026-12-01", "2026-11-01")).toBe(false);
  });

  it("rótulo do mês em português", () => {
    expect(rotuloDoMes("2026-11-01")).toBe("novembro de 2026");
    expect(rotuloDoMes("2027-03-01")).toBe("março de 2027");
  });

  it("formatação brasileira", () => {
    expect(dataCurta("2026-11-08")).toBe("08/11");
    expect(dataCompleta("2026-11-08")).toBe("08/11/2026");
  });

  it("valida datas de calendário, inclusive fevereiro bissexto", () => {
    expect(dataIsoValida("2028-02-29")).toBe(true);
    expect(dataIsoValida("2027-02-29")).toBe(false);
    expect(dataIsoValida("2026-13-01")).toBe(false);
    expect(dataIsoValida("08/11/2026")).toBe(false);
  });

  it("ordena e remove repetidas", () => {
    expect(datasOrdenadas(["2026-11-15", "2026-11-08", "2026-11-15"])).toEqual(["2026-11-08", "2026-11-15"]);
  });
});
