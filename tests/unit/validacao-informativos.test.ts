import { describe, expect, it } from "vitest";
import {
  lerFiltrosDaGestao,
  lerFiltrosDaLista,
  lerLimite,
  lerMarcacao,
  validarDadosDoInformativo,
  validarDescricaoImagem,
  validarEscopo,
  validarTexto,
  validarTitulo,
  validarValidade,
} from "@/lib/informativos/validacao";

const ID = "5b1c2d3e-4f50-4a6b-8c7d-9e0f1a2b3c4d";

describe("validarTitulo (RF-008)", () => {
  it("aceita de 1 a 120 caracteres e apara as pontas", () => {
    expect(validarTitulo("  Culto de domingo  ")).toEqual({ ok: true, valor: "Culto de domingo" });
    expect(validarTitulo("a".repeat(120)).ok).toBe(true);
  });
  it("recusa vazio, só espaços e mais de 120", () => {
    for (const v of ["", "   ", "a".repeat(121), undefined, null, 5]) expect(validarTitulo(v).ok).toBe(false);
  });
});

describe("validarTexto (RF-008, RF-009)", () => {
  it("limpa o texto antes de validar", () => {
    expect(validarTexto("Olá <script>alert(1)</script>**mundo**")).toEqual({ ok: true, valor: "Olá **mundo**" });
  });
  it("texto que só tem marcas vira vazio e é recusado", () => {
    expect(validarTexto("<script>x</script>   ").ok).toBe(false);
    expect(validarTexto("   ").ok).toBe(false);
  });
  it("texto só com formatação vazia é recusado como vazio (RF-008)", () => {
    for (const vazio of ["**  **", "****", "-", "- ", "- \n- ", "1. \n2.", "[](http://exemplo.com)", "[  ](https://exemplo.com)", "* \n  *"]) {
      const r = validarTexto(vazio);
      expect(r.ok, JSON.stringify(vazio)).toBe(false);
      if (!r.ok) expect(r.mensagem).toBe("Informe o texto do informativo.");
    }
  });
  it("texto com formatação e conteúdo continua aceito", () => {
    for (const bom of ["**olá**", "- item", "1. primeiro", "[site](https://exemplo.com)", "Vai ao <3 e a --- também", "---", "!!!"]) {
      expect(validarTexto(bom).ok, JSON.stringify(bom)).toBe(true);
    }
  });
  it("aceita 10.000 caracteres e recusa 10.001", () => {
    expect(validarTexto("a".repeat(10000)).ok).toBe(true);
    const r = validarTexto("a".repeat(10001));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.mensagem).toContain("10.000");
  });
});

describe("validarValidade (RF-016)", () => {
  it("vazia, ausente ou nula significa sem validade", () => {
    for (const v of ["", "  ", undefined, null]) expect(validarValidade(v)).toEqual({ ok: true, valor: null });
  });
  it("aceita só data real no formato AAAA-MM-DD; não compara com hoje (isso é do banco)", () => {
    expect(validarValidade("2026-12-31")).toEqual({ ok: true, valor: "2026-12-31" });
    expect(validarValidade("2020-01-01").ok).toBe(true);
    for (const v of ["2026-02-31", "31/12/2026", "2026-13-01", "amanhã"]) expect(validarValidade(v).ok).toBe(false);
  });
});

describe("validarDescricaoImagem (RF-010)", () => {
  it("exige de 1 a 200 caracteres", () => {
    expect(validarDescricaoImagem(" Cartaz do culto ")).toEqual({ ok: true, valor: "Cartaz do culto" });
    expect(validarDescricaoImagem("a".repeat(200)).ok).toBe(true);
    for (const v of ["", "   ", "a".repeat(201), undefined]) expect(validarDescricaoImagem(v).ok).toBe(false);
  });
});

describe("validarEscopo", () => {
  it('"geral" vira nulo; id de ministério passa; o resto é recusado', () => {
    expect(validarEscopo("geral")).toEqual({ ok: true, valor: null });
    expect(validarEscopo(ID)).toEqual({ ok: true, valor: ID });
    for (const v of ["", "todos", "123", undefined, "x".repeat(36)]) expect(validarEscopo(v).ok).toBe(false);
  });
});

describe("validarDadosDoInformativo", () => {
  it("junta os campos, limpa o texto e lê as caixas de seleção", () => {
    const r = validarDadosDoInformativo({
      titulo: " Alerta ",
      texto: "Oi <b>você</b>",
      validade: "",
      fixado: "on",
      publico: undefined,
    });
    expect(r).toEqual({
      ok: true,
      valor: { titulo: "Alerta", texto: "Oi você", validade: null, fixado: true, publico: false },
    });
  });
  it("devolve a primeira mensagem de erro (título antes de texto)", () => {
    const r = validarDadosDoInformativo({ titulo: "", texto: "" });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.mensagem).toMatch(/título/i);
  });
  it("lerMarcacao só aceita os valores de uma caixa marcada", () => {
    expect(["on", "true", "1", true].map(lerMarcacao)).toEqual([true, true, true, true]);
    expect(["", "off", "false", "0", null, undefined, false].map(lerMarcacao)).toEqual(Array(7).fill(false));
  });
});

describe("filtros de tela", () => {
  it("lerLimite: padrão 20, teto 100, valores estranhos voltam ao padrão", () => {
    expect(lerLimite(undefined)).toBe(20);
    expect(lerLimite("40")).toBe(40);
    expect(lerLimite("500")).toBe(100);
    for (const v of ["0", "-3", "1.5", "abc", ""]) expect(lerLimite(v)).toBe(20);
    expect(lerLimite(["30", "50"])).toBe(30);
  });

  it("lista: f = gerais, id de ministério ou (qualquer outra coisa) todos", () => {
    expect(lerFiltrosDaLista({})).toEqual({ filtro: { tipo: "todos" }, limite: 20 });
    expect(lerFiltrosDaLista({ f: "gerais", limite: "60" })).toEqual({ filtro: { tipo: "gerais" }, limite: 60 });
    // A lista dos leitores deixa "Mostrar mais" passar de 100 (200 informativos precisam caber, CS-007); teto 500.
    expect(lerFiltrosDaLista({ limite: "300" }).limite).toBe(300);
    expect(lerFiltrosDaLista({ limite: "9999" }).limite).toBe(500);
    expect(lerFiltrosDaLista({ f: ID.toUpperCase() }).filtro).toEqual({ tipo: "ministerio", id: ID });
    expect(lerFiltrosDaLista({ f: "'; drop table x; --" }).filtro).toEqual({ tipo: "todos" });
  });

  it("gestão: escopo, situação e limite com os mesmos cuidados", () => {
    expect(lerFiltrosDaGestao({})).toEqual({ escopo: { tipo: "todos" }, situacao: null, limite: 20 });
    expect(lerFiltrosDaGestao({ escopo: "geral", situacao: "rascunho" })).toEqual({
      escopo: { tipo: "geral" },
      situacao: "rascunho",
      limite: 20,
    });
    expect(lerFiltrosDaGestao({ escopo: ID, situacao: "arquivado", limite: "1000" })).toEqual({
      escopo: { tipo: "ministerio", id: ID },
      situacao: "arquivado",
      limite: 100,
    });
    expect(lerFiltrosDaGestao({ situacao: "apagado" }).situacao).toBeNull();
  });
});
