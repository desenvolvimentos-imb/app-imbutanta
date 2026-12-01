// T024: validação dos formulários de cadastros de apoio do Louvor.
import { describe, expect, it } from "vitest";
import { validarDependencia, validarExcecao, validarFormularioGeracao, validarGrupo, validarMinistros, validarRestricoes, validarSexo } from "@/lib/louvor/validacao";

const A = "00000000-0000-4000-8000-00000000000a";
const B = "00000000-0000-4000-8000-00000000000b";
const C = "00000000-0000-4000-8000-00000000000c";

describe("validarSexo", () => {
  it("aceita masculino, feminino e vazio (não informado)", () => {
    expect(validarSexo("masculino")).toEqual({ ok: true, valor: "masculino" });
    expect(validarSexo("feminino")).toEqual({ ok: true, valor: "feminino" });
    expect(validarSexo("")).toEqual({ ok: true, valor: null });
    expect(validarSexo(null)).toEqual({ ok: true, valor: null });
  });
  it("recusa qualquer outro valor", () => {
    expect(validarSexo("outro").ok).toBe(false);
  });
});

describe("validarGrupo", () => {
  it("aceita nome e pelo menos 2 integrantes, sem repetir", () => {
    const r = validarGrupo({ nome: "  Família Exemplo ", integrantes: [A, B, A] });
    expect(r).toEqual({ ok: true, valor: { nome: "Família Exemplo", integrantes: [A, B] } });
  });
  it("recusa nome curto, vazio ou longo", () => {
    expect(validarGrupo({ nome: "", integrantes: [A, B] })).toMatchObject({ ok: false, mensagem: "Informe o nome do grupo." });
    expect(validarGrupo({ nome: "X", integrantes: [A, B] }).ok).toBe(false);
    expect(validarGrupo({ nome: "x".repeat(61), integrantes: [A, B] }).ok).toBe(false);
  });
  it("recusa menos de 2 pessoas (a mesma pessoa repetida conta uma vez)", () => {
    expect(validarGrupo({ nome: "Grupo", integrantes: [A] })).toMatchObject({ ok: false, mensagem: "Escolha pelo menos duas pessoas para o grupo." });
    expect(validarGrupo({ nome: "Grupo", integrantes: [A, A] }).ok).toBe(false);
  });
  it("recusa identificador inválido", () => {
    expect(validarGrupo({ nome: "Grupo", integrantes: [A, "abc"] }).ok).toBe(false);
  });
});

describe("validarDependencia", () => {
  it("aceita duas pessoas diferentes", () => {
    expect(validarDependencia({ dependente: A, requerida: B })).toEqual({ ok: true, valor: { dependente: A, requerida: B } });
  });
  it("recusa a mesma pessoa e escolhas vazias", () => {
    expect(validarDependencia({ dependente: A, requerida: A })).toMatchObject({ ok: false, mensagem: "Escolha duas pessoas diferentes." });
    expect(validarDependencia({ dependente: "", requerida: B }).ok).toBe(false);
  });
});

describe("validarExcecao", () => {
  it("aceita a pessoa e duas funções diferentes", () => {
    expect(validarExcecao({ pessoa: A, funcaoA: B, funcaoB: C })).toEqual({ ok: true, valor: { pessoa: A, funcaoA: B, funcaoB: C } });
  });
  it("recusa funções iguais, ausentes ou pessoa vazia", () => {
    expect(validarExcecao({ pessoa: A, funcaoA: B, funcaoB: B })).toMatchObject({ ok: false, mensagem: "Escolha duas funções diferentes." });
    expect(validarExcecao({ pessoa: A, funcaoA: B, funcaoB: "" }).ok).toBe(false);
    expect(validarExcecao({ pessoa: "", funcaoA: B, funcaoB: C }).ok).toBe(false);
  });
});

describe("validarFormularioGeracao", () => {
  const consulta = "00000000-0000-4000-8000-0000000000c1";
  it("aceita consulta, datas, evento e horário; ordena e remove datas repetidas", () => {
    const r = validarFormularioGeracao({ consulta, datas: ["2026-11-15", "2026-11-08", "2026-11-15"], evento: " Culto de domingo ", horario: "19:00" });
    expect(r).toEqual({ ok: true, valor: { consulta, datas: ["2026-11-08", "2026-11-15"], evento: "Culto de domingo", horario: "19:00" } });
  });
  it("o evento em branco vira o padrão 'Culto'", () => {
    const r = validarFormularioGeracao({ consulta, datas: ["2026-11-08"], evento: "  ", horario: "09:30" });
    expect(r).toMatchObject({ ok: true, valor: { evento: "Culto" } });
  });
  it("recusa sem datas, horário inválido e consulta inválida", () => {
    expect(validarFormularioGeracao({ consulta, datas: [], evento: "Culto", horario: "19:00" })).toMatchObject({ ok: false, mensagem: "Escolha pelo menos uma data." });
    expect(validarFormularioGeracao({ consulta, datas: ["2026-11-08"], evento: "Culto", horario: "25:00" }).ok).toBe(false);
    expect(validarFormularioGeracao({ consulta, datas: ["2026-11-08"], evento: "Culto", horario: "" }).ok).toBe(false);
    expect(validarFormularioGeracao({ consulta: "x", datas: ["2026-11-08"], evento: "Culto", horario: "19:00" }).ok).toBe(false);
  });
  it("recusa nome de evento longo demais", () => {
    expect(validarFormularioGeracao({ consulta, datas: ["2026-11-08"], evento: "x".repeat(81), horario: "19:00" }).ok).toBe(false);
  });
});

describe("validarMinistros e validarRestricoes", () => {
  it("ministros: pessoa e data opcional (vazio vira null)", () => {
    const r = validarMinistros([{ pessoa: A, data: "2026-11-08" }, { pessoa: B, data: "" }, { pessoa: C }]);
    expect(r).toEqual({ ok: true, valor: [{ pessoa: A, data: "2026-11-08" }, { pessoa: B, data: null }, { pessoa: C, data: null }] });
    expect(validarMinistros([]).ok).toBe(true);
    expect(validarMinistros([{ pessoa: "x" }]).ok).toBe(false);
    expect(validarMinistros([{ pessoa: A, data: "08/11" }]).ok).toBe(false);
  });

  it("restrições dos três tipos", () => {
    const r = validarRestricoes([
      { tipo: "funcao_proibida", pessoa: A, funcao: B },
      { tipo: "funcao_em_datas", pessoa: A, funcao: B, datas: ["2026-11-29"] },
      { tipo: "limite_participacoes", pessoa: C, limitePreferido: 2, limiteMaximo: 3 },
      { tipo: "limite_participacoes", pessoa: C, limitePreferido: 1 },
    ]);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.valor[3]).toMatchObject({ limiteMaximo: null });
  });

  it("recusa máximo menor que o preferido, função em datas sem data e tipo desconhecido", () => {
    expect(validarRestricoes([{ tipo: "limite_participacoes", pessoa: A, limitePreferido: 3, limiteMaximo: 2 }])).toMatchObject({
      ok: false, mensagem: "O limite máximo não pode ser menor que o preferido.",
    });
    expect(validarRestricoes([{ tipo: "funcao_em_datas", pessoa: A, funcao: B, datas: [] }]).ok).toBe(false);
    expect(validarRestricoes([{ tipo: "inventado", pessoa: A }]).ok).toBe(false);
    expect(validarRestricoes([{ tipo: "limite_participacoes", pessoa: A, limitePreferido: 11 }]).ok).toBe(false);
  });
});
