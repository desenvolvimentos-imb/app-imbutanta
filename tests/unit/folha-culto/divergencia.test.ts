import { describe, expect, it } from "vitest";
import { avisosDoCulto, escalaDivergeDoCulto, textoDaDivergencia } from "@/lib/folha-culto/divergencia";

const culto = { data: "2026-12-28", hora_inicio: "19:00:00", dia_inteiro: false };
const escala = { evento: "Recepção", data: "2026-12-27", horario: "19:00:00" };

describe("divergência atual da escala", () => {
  it("compara data e hora, aceitando a hora com ou sem segundos iguais a zero", () => {
    expect(escalaDivergeDoCulto(escala, culto)).toBe(true);
    expect(escalaDivergeDoCulto({ ...escala, data: culto.data, horario: "18:00" }, culto)).toBe(true);
    expect(escalaDivergeDoCulto({ ...escala, data: culto.data, horario: "19:00" }, culto)).toBe(false);
  });

  it("compara só a data quando o culto é de dia inteiro", () => {
    const diaInteiro = { ...culto, dia_inteiro: true, hora_inicio: null };
    expect(escalaDivergeDoCulto(escala, diaInteiro)).toBe(true);
    expect(escalaDivergeDoCulto({ ...escala, data: culto.data }, diaInteiro)).toBe(false);
  });

  it("mostra o aviso atual e o remove quando as datas voltam a coincidir", () => {
    expect(textoDaDivergencia(escala, culto)).toMatch(/Recepção.*27\/12.*19:00.*28\/12.*19:00/);
    expect(textoDaDivergencia(escala, { ...culto, data: escala.data })).toBeNull();
    expect(avisosDoCulto({ divergente: true, cancelado: true })).toEqual([
      "Culto cancelado", "Data/horário diferente do culto",
    ]);
    expect(avisosDoCulto({ divergente: false, cancelado: false })).toEqual([]);
  });
});
