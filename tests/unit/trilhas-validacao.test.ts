// T008 (feature 019): validação da FORMA dos dados das trilhas (a regra final é do banco).
import { describe, expect, it } from "vitest";
import { validarDescricao, validarEscopo, validarNome, validarPassos, validarVersao } from "@/lib/trilhas/validacao";

const ID_A = "00000000-0000-0000-0000-00000000000a";
const ID_B = "00000000-0000-0000-0000-00000000000b";

describe("validação das trilhas", () => {
  it("nome: não aceita vazio nem só espaços; apara; limita a 80", () => {
    expect(validarNome("   ").ok).toBe(false);
    expect(validarNome(undefined).ok).toBe(false);
    expect(validarNome("  Primeiros passos  ")).toEqual({ ok: true, valor: "Primeiros passos" });
    expect(validarNome("a".repeat(81)).ok).toBe(false);
    expect(validarNome("a".repeat(80)).ok).toBe(true);
  });
  it("descrição: pode ser vazia; limita a 300", () => {
    expect(validarDescricao("")).toEqual({ ok: true, valor: "" });
    expect(validarDescricao("d".repeat(301)).ok).toBe(false);
  });
  it("escopo: 'geral' vira nulo; id de ministério passa; o resto não", () => {
    expect(validarEscopo("geral")).toEqual({ ok: true, valor: null });
    expect(validarEscopo(ID_A)).toEqual({ ok: true, valor: ID_A });
    expect(validarEscopo("qualquer").ok).toBe(false);
  });
  it("versão: inteiro a partir de 1", () => {
    expect(validarVersao(1).ok).toBe(true);
    expect(validarVersao(0).ok).toBe(false);
    expect(validarVersao("1").ok).toBe(false);
  });
  it("passos: monta o JSON do banco na ordem, com observação vazia virando nula", () => {
    const r = validarPassos([{ estudoId: ID_B, observacao: "  leia antes  " }, { estudoId: ID_A, observacao: "" }]);
    expect(r).toEqual({ ok: true, valor: [{ estudo: ID_B, observacao: "leia antes" }, { estudo: ID_A, observacao: null }] });
  });
  it("passos: recusa repetido, inválido, muitos e observação longa", () => {
    expect(validarPassos([{ estudoId: ID_A, observacao: "" }, { estudoId: ID_A, observacao: "" }]).ok).toBe(false);
    expect(validarPassos([{ estudoId: "x", observacao: "" }]).ok).toBe(false);
    expect(validarPassos("nada").ok).toBe(false);
    expect(validarPassos(Array.from({ length: 31 }, (_, i) => ({ estudoId: `00000000-0000-0000-0000-${String(i).padStart(12, "0")}`, observacao: "" }))).ok).toBe(false);
    expect(validarPassos([{ estudoId: ID_A, observacao: "o".repeat(201) }]).ok).toBe(false);
  });
});
