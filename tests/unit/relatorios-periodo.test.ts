import { describe, expect, it } from "vitest";
import { calcularPeriodo, dataValida, formatarData, hojeEmSaoPaulo, validarPersonalizado } from "@/lib/relatorios/periodo";
import { lerPedido } from "@/lib/relatorios/pedido";

describe("períodos dos relatórios", () => {
  it("este mês vai do primeiro ao último dia", () => {
    expect(calcularPeriodo("este-mes", "2026-12-10")).toEqual({ ok: true, de: "2026-12-01", ate: "2026-12-31" });
    expect(calcularPeriodo("este-mes", "2028-02-15")).toEqual({ ok: true, de: "2028-02-01", ate: "2028-02-29" });
  });
  it("mês passado, inclusive na virada do ano", () => {
    expect(calcularPeriodo("mes-passado", "2026-12-10")).toEqual({ ok: true, de: "2026-11-01", ate: "2026-11-30" });
    expect(calcularPeriodo("mes-passado", "2027-01-05")).toEqual({ ok: true, de: "2026-12-01", ate: "2026-12-31" });
  });
  it("últimos 3 meses são o mês atual e os dois anteriores", () => {
    expect(calcularPeriodo("ultimos-3-meses", "2026-12-10")).toEqual({ ok: true, de: "2026-10-01", ate: "2026-12-31" });
    expect(calcularPeriodo("ultimos-3-meses", "2027-02-10")).toEqual({ ok: true, de: "2026-12-01", ate: "2027-02-28" });
  });
  it("personalizado precisa de datas existentes, em ordem e com até 12 meses", () => {
    expect(calcularPeriodo("personalizado", "2026-12-10", { de: "2026-01-01", ate: "2027-01-02" })).toEqual({ ok: true, de: "2026-01-01", ate: "2027-01-02" });
    const longo = validarPersonalizado("2026-01-01", "2027-01-03");
    expect(longo.ok).toBe(false);
    expect(!longo.ok && longo.erro).toContain("12 meses");
    expect(validarPersonalizado("2026-12-31", "2026-12-01").ok).toBe(false);
    expect(validarPersonalizado("", "2026-12-01").ok).toBe(false);
    expect(validarPersonalizado("2026-02-30", "2026-03-01").ok).toBe(false);
  });
  it("chave desconhecida é recusada", () => {
    expect(calcularPeriodo("ontem", "2026-12-10").ok).toBe(false);
  });
  it("datas e formatação", () => {
    expect(dataValida("2026-12-01")).toBe(true);
    expect(dataValida("2026-13-01")).toBe(false);
    expect(formatarData("2026-12-01")).toBe("01/12/2026");
  });
  it("hoje é o dia de São Paulo, não o do relógio do servidor", () => {
    expect(hojeEmSaoPaulo(new Date("2026-12-10T01:30:00Z"))).toBe("2026-12-09");
    expect(hojeEmSaoPaulo(new Date("2026-12-10T12:00:00Z"))).toBe("2026-12-10");
  });
});

describe("pedido de relatório", () => {
  const id = "00000000-0000-0000-0000-00000000c001";
  it("lê escopo e período do endereço", () => {
    const r = lerPedido(new URLSearchParams({ escopo: id, periodo: "mes-passado" }), "2026-12-10");
    expect(r).toEqual({ ok: true, pedido: { escopo: id, chave: "mes-passado", de: "2026-11-01", ate: "2026-11-30" } });
  });
  it("aceita 'todos' e recusa escopo malformado", () => {
    expect(lerPedido(new URLSearchParams({ escopo: "todos" }), "2026-12-10").ok).toBe(true);
    expect(lerPedido(new URLSearchParams({ escopo: "x'; drop" }), "2026-12-10").ok).toBe(false);
    expect(lerPedido(new URLSearchParams(), "2026-12-10").ok).toBe(false);
  });
  it("período personalizado inválido é recusado", () => {
    expect(lerPedido(new URLSearchParams({ escopo: id, periodo: "personalizado", de: "2026-01-01", ate: "2028-01-01" }), "2026-12-10").ok).toBe(false);
  });
});
