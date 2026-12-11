import { describe, expect, it } from "vitest";
import { dataCurta, hojeEmBrasilia, nomeDoMes, rotuloDoDia, textoDaData, textoDoHorario } from "@/lib/agenda/formatar";

describe("formatar", () => {
  it("hoje em Brasília não é o dia de UTC à noite", () => {
    // 02:30 UTC do dia 21 ainda é 23:30 do dia 20 em Brasília
    expect(hojeEmBrasilia(new Date("2026-12-21T02:30:00Z"))).toBe("2026-12-20");
    expect(hojeEmBrasilia(new Date("2026-12-21T03:00:00Z"))).toBe("2026-12-21");
  });
  it("rotulo do dia", () => {
    expect(rotuloDoDia("2026-12-20", "2026-12-20")).toBe("Hoje");
    expect(rotuloDoDia("2026-12-21", "2026-12-20")).toBe("Amanhã");
    expect(rotuloDoDia("2026-12-25", "2026-12-20")).toBe("sexta-feira, 25 de dezembro");
    expect(rotuloDoDia("2027-01-01", "2026-12-31")).toBe("Amanhã");
  });
  it("texto do horário", () => {
    const base = { dia_inteiro: false };
    expect(textoDoHorario({ ...base, hora_inicio: "19:00:00", hora_fim: null })).toBe("19h");
    expect(textoDoHorario({ ...base, hora_inicio: "19:30", hora_fim: "20:30" })).toBe("19h30 às 20h30");
    expect(textoDoHorario({ ...base, hora_inicio: "22:00", hora_fim: "01:00" })).toBe("22h à 1h (dia seguinte)");
    expect(textoDoHorario({ dia_inteiro: true, hora_inicio: null, hora_fim: null })).toBe("Dia inteiro");
  });
  it("datas", () => {
    expect(textoDaData("2026-12-20")).toBe("20 de dezembro de 2026");
    expect(dataCurta("2026-12-20")).toBe("20/12/2026");
    expect(nomeDoMes("2027-01")).toBe("janeiro de 2027");
  });
});
