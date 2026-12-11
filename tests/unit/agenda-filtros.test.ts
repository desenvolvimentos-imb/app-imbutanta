import { describe, expect, it } from "vitest";
import { aplicarFiltro, janelaDaLista, lerParametros } from "@/lib/agenda/filtros";

const hoje = "2026-12-20";
const ID = "123e4567-e89b-12d3-a456-426614174000";

describe("lerParametros", () => {
  it("padrões", () => {
    expect(lerParametros({}, hoje)).toEqual({ mes: "2026-12", filtro: { tipo: "todos" }, dias: 30, anteriores: false });
  });
  it("valores válidos", () => {
    const p = lerParametros({ mes: "2027-02", filtro: `m:${ID}`, dias: "60", anteriores: "1" }, hoje);
    expect(p).toEqual({ mes: "2027-02", filtro: { tipo: "ministerio", ministerioId: ID }, dias: 60, anteriores: true });
  });
  it("valores inválidos caem no padrão, sem erro", () => {
    const p = lerParametros({ mes: "2027-13", filtro: "m:abc", dias: "7", anteriores: "x" }, hoje);
    expect(p).toEqual({ mes: "2026-12", filtro: { tipo: "todos" }, dias: 30, anteriores: false });
    expect(lerParametros({ dias: "99999" }, hoje).dias).toBe(30);
  });
});

describe("aplicarFiltro", () => {
  const itens = [{ ministerio_id: null }, { ministerio_id: "a" }, { ministerio_id: "b" }];
  it("todos, igreja, meus e ministério", () => {
    expect(aplicarFiltro(itens, { tipo: "todos" }, new Set())).toHaveLength(3);
    expect(aplicarFiltro(itens, { tipo: "igreja" }, new Set())).toEqual([{ ministerio_id: null }]);
    expect(aplicarFiltro(itens, { tipo: "meus" }, new Set(["a"]))).toEqual([{ ministerio_id: "a" }]);
    expect(aplicarFiltro(itens, { tipo: "ministerio", ministerioId: "b" }, new Set())).toEqual([{ ministerio_id: "b" }]);
  });
});

describe("janelaDaLista", () => {
  it("próximos dias e anteriores", () => {
    expect(janelaDaLista(hoje, 30, false)).toEqual({ de: "2026-12-20", ate: "2027-01-18" });
    expect(janelaDaLista(hoje, 30, true)).toEqual({ de: "2026-11-20", ate: "2026-12-19" });
  });
});
