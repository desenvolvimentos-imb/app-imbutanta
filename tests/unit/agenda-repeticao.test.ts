import { describe, expect, it } from "vitest";
import { ateMaximo, contarOcorrencias, dataValida, datasDaSerie, somarDias, temDiaAjustado, textoDaRegra } from "@/lib/agenda/repeticao";

describe("datasDaSerie", () => {
  it("não repete: só a data", () => {
    expect(datasDaSerie("2026-12-20", "nao_repete", null)).toEqual(["2026-12-20"]);
  });
  it("semanal inclui a data final", () => {
    expect(datasDaSerie("2026-12-20", "semanal", "2027-01-10")).toEqual(["2026-12-20", "2026-12-27", "2027-01-03", "2027-01-10"]);
  });
  it("quinzenal", () => {
    expect(datasDaSerie("2026-12-20", "quinzenal", "2027-01-20")).toEqual(["2026-12-20", "2027-01-03", "2027-01-17"]);
  });
  it("mensal no dia 31 cai no último dia de meses curtos, sem derivar", () => {
    expect(datasDaSerie("2026-01-31", "mensal", "2026-05-31")).toEqual(["2026-01-31", "2026-02-28", "2026-03-31", "2026-04-30", "2026-05-31"]);
  });
  it("mensal em ano bissexto", () => {
    expect(datasDaSerie("2027-12-31", "mensal", "2028-03-31")).toEqual(["2027-12-31", "2028-01-31", "2028-02-29", "2028-03-31"]);
  });
  it("semanal por um ano dá 53 ocorrências, abaixo do limite de 60", () => {
    const inicio = "2026-12-20";
    expect(contarOcorrencias(inicio, "semanal", ateMaximo(inicio))).toBe(53);
  });
});

describe("limites de data", () => {
  it("ateMaximo: um ano depois, e 29/02 vira 28/02", () => {
    expect(ateMaximo("2026-12-20")).toBe("2027-12-20");
    expect(ateMaximo("2028-02-29")).toBe("2029-02-28");
  });
  it("dataValida", () => {
    expect(dataValida("2026-02-29")).toBe(false);
    expect(dataValida("2028-02-29")).toBe(true);
    expect(dataValida("2026-13-01")).toBe(false);
    expect(dataValida("26-1-1")).toBe(false);
  });
  it("somarDias atravessa meses e anos", () => {
    expect(somarDias("2026-12-31", 1)).toBe("2027-01-01");
    expect(somarDias("2026-03-01", -1)).toBe("2026-02-28");
  });
  it("textos da regra", () => {
    expect(textoDaRegra("semanal")).toBe("Repete toda semana");
    expect(textoDaRegra("quinzenal")).toBe("Repete a cada 2 semanas");
    expect(textoDaRegra("mensal")).toBe("Repete todo mês no mesmo dia");
    expect(textoDaRegra("nao_repete")).toBe("");
    expect(temDiaAjustado("2026-01-31", "mensal")).toBe(true);
    expect(temDiaAjustado("2026-01-15", "mensal")).toBe(false);
  });
});
