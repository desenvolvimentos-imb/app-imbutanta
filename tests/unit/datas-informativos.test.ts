import { describe, expect, it } from "vitest";
import {
  diaEmSaoPaulo,
  formatarDataHoraInformativo,
  formatarDataInformativo,
  formatarHoraInformativo,
} from "@/lib/informativos/datas";

describe("datas dos informativos (RF-042: sempre em São Paulo)", () => {
  it("data de calendário (validade) é mostrada por extenso, sem mudar de dia", () => {
    expect(formatarDataInformativo("2026-12-06")).toBe("6 de dezembro de 2026");
    expect(formatarDataInformativo("2027-01-01")).toBe("1 de janeiro de 2027");
    expect(formatarDataInformativo("2028-02-29")).toBe("29 de fevereiro de 2028");
  });

  it("23h30 em São Paulo é o dia seguinte em UTC, mas continua no dia certo", () => {
    // 2026-12-09 23:30 em São Paulo (UTC-3) = 2026-12-10 02:30 em UTC
    const instante = "2026-12-10T02:30:00Z";
    expect(diaEmSaoPaulo(instante)).toBe("2026-12-09");
    expect(formatarDataInformativo(instante)).toBe("9 de dezembro de 2026");
    expect(formatarHoraInformativo(instante)).toBe("23h30");
    expect(formatarDataHoraInformativo(instante)).toBe("9 de dezembro de 2026, às 23h30");
  });

  it("virada de ano: 31/12 à noite em São Paulo é 1º/01 em UTC", () => {
    const instante = "2027-01-01T02:00:00Z";
    expect(diaEmSaoPaulo(instante)).toBe("2026-12-31");
    expect(formatarDataInformativo(instante)).toBe("31 de dezembro de 2026");
  });

  it("meio-dia em UTC continua no mesmo dia, e aceita Date", () => {
    expect(diaEmSaoPaulo("2026-12-10T12:00:00Z")).toBe("2026-12-10");
    expect(formatarDataInformativo(new Date("2026-12-10T12:00:00Z"))).toBe("10 de dezembro de 2026");
    expect(formatarHoraInformativo(new Date("2026-12-10T12:00:00Z"))).toBe("09h00");
  });

  it("meia-noite em São Paulo (03h UTC) já é o dia novo", () => {
    expect(diaEmSaoPaulo("2026-12-10T03:00:00Z")).toBe("2026-12-10");
    expect(diaEmSaoPaulo("2026-12-10T02:59:59Z")).toBe("2026-12-09");
  });
});
