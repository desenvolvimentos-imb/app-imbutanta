// T049 (006): comparação do teste de regras, com ordem estável. Só dados fictícios.
import { describe, expect, it } from "vitest";
import { compararResultados, type ResultadoComRelatorio } from "@/lib/louvor/comparar-resultados";
import type { Limitacao } from "@/lib/louvor/tipos";

const nomes: Record<string, string> = { a: "Ana", b: "Bia", c: "Caio" };
const nomeDe = (id: string) => nomes[id] ?? id;

const lado = (
  vagas: Record<string, (string | null)[]>, participacoes: Record<string, number>, limitacoes: Limitacao[] = [],
): ResultadoComRelatorio => ({
  escalas: Object.entries(vagas).map(([data, pessoas]) => ({
    data, vagas: ["Teclado", "Bateria", "Baixo"].slice(0, pessoas.length).map((rotulo, i) => ({ funcaoId: `f${i}`, rotulo, pessoaId: pessoas[i] })),
  })),
  limitacoes, flexibilizacoes: [],
  relatorio: Object.entries(participacoes).map(([id, n]) => ({ pessoaId: id, nome: nomeDe(id), participacoes: n, observacoes: "" })),
});

const limitacao = (data: string, vaga: string, motivo = "nenhuma pessoa apta e disponível"): Limitacao =>
  ({ data, vaga, regra: null, codigo: "vaga_em_aberto", motivo, gravidade: "limitacao" });

describe("compararResultados", () => {
  it("vagas que passaram a ser preenchidas, a ficar em aberto e a ter outra pessoa", () => {
    const vigente = lado({ "2026-11-08": ["a", null, "b"], "2026-11-15": ["a", "b", null] }, { a: 2, b: 2, c: 0 });
    const edicao = lado({ "2026-11-08": ["a", "c", null], "2026-11-15": ["c", "b", "b"] }, { a: 1, b: 2, c: 2 });
    const d = compararResultados(vigente, edicao, nomeDe);
    expect(d.vagasPassaramAPreencher).toEqual([{ data: "2026-11-08", vaga: "Bateria" }, { data: "2026-11-15", vaga: "Baixo" }]);
    expect(d.vagasPassaramAFicarEmAberto).toEqual([{ data: "2026-11-08", vaga: "Baixo" }]);
    expect(d.vagasComOutraPessoa).toEqual([{ data: "2026-11-15", vaga: "Teclado", antes: "Ana", depois: "Caio" }]);
    expect(d.semDiferencas).toBe(false);
  });

  it("participações: só quem mudou, com antes e depois, em ordem alfabética", () => {
    const d = compararResultados(lado({}, { a: 2, b: 2, c: 0 }), lado({}, { a: 1, b: 2, c: 2 }), nomeDe);
    expect(d.participacoes).toEqual([{ nome: "Ana", antes: 2, depois: 1 }, { nome: "Caio", antes: 0, depois: 2 }]);
  });

  it("limitações novas e resolvidas", () => {
    const vigente = lado({}, {}, [limitacao("2026-11-08", "Baixo"), limitacao("2026-11-15", "Bateria")]);
    const edicao = lado({}, {}, [limitacao("2026-11-15", "Bateria"), limitacao("2026-11-22", "Teclado")]);
    const d = compararResultados(vigente, edicao, nomeDe);
    expect(d.limitacoesNovas.map((l) => `${l.data} ${l.vaga}`)).toEqual(["2026-11-22 Teclado"]);
    expect(d.limitacoesResolvidas.map((l) => `${l.data} ${l.vaga}`)).toEqual(["2026-11-08 Baixo"]);
  });

  it("resultados iguais: sem diferenças", () => {
    const igual = lado({ "2026-11-08": ["a", "b", null] }, { a: 1, b: 1 }, [limitacao("2026-11-08", "Baixo")]);
    expect(compararResultados(igual, igual, nomeDe)).toMatchObject({ semDiferencas: true, vagasPassaramAPreencher: [], participacoes: [] });
  });

  it("a ordem é estável: data, depois a ordem das vagas do modelo", () => {
    const vigente = lado({ "2026-11-15": [null, null, null], "2026-11-08": [null, null, null] }, {});
    const edicao = lado({ "2026-11-15": ["a", "b", "c"], "2026-11-08": ["c", "b", "a"] }, {});
    const d = compararResultados(vigente, edicao, nomeDe);
    expect(d.vagasPassaramAPreencher.map((v) => `${v.data} ${v.vaga}`)).toEqual([
      "2026-11-08 Teclado", "2026-11-08 Bateria", "2026-11-08 Baixo", "2026-11-15 Teclado", "2026-11-15 Bateria", "2026-11-15 Baixo",
    ]);
  });
});
