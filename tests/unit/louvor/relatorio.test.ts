// T090: relatório de participações do mês (cenários 4 a 12 da História 5): todos os participantes,
// inclusive com zero; observações exatamente como na spec; coluna vazia sem justificativa; sempre
// calculado das escalas ATUAIS. Cenários fictícios.
import { describe, expect, it } from "vitest";
import { montarRelatorio } from "@/lib/louvor/relatorio";
import { criarCenario, type EscalaExistenteFabrica, type OpcoesCenario } from "./fabrica";

const D1 = "2026-11-08";
const D2 = "2026-11-15";
const D3 = "2026-11-22";

const solo = (data: string, funcao: string, pessoa: string, rotulo = funcao): EscalaExistenteFabrica => ({
  data, situacao: "rascunho", vagas: [{ funcao, rotulo, pessoa }],
});

function relatorio(o: OpcoesCenario) {
  const c = criarCenario(o);
  const linhas = montarRelatorio(c.dados);
  const de = (nome: string) => linhas.find((l) => l.pessoaId === c.idPessoa(nome))!;
  return { c, linhas, de };
}

describe("relatório de participações", () => {
  it("lista TODOS os participantes ativos, inclusive com zero, em ordem alfabética, com a contagem", () => {
    const { linhas, de } = relatorio({
      pessoas: [
        { nome: "Pessoa 03", aptidoes: ["Bateria"] },
        { nome: "Pessoa 01", aptidoes: ["Bateria"] },
        { nome: "Pessoa 02", aptidoes: ["Violão"] },
      ],
      datas: [D1, D2],
      escalasExistentes: [solo(D1, "Bateria", "Pessoa 01"), solo(D2, "Bateria", "Pessoa 01")],
    });
    expect(linhas.map((l) => l.nome)).toEqual(["Pessoa 01", "Pessoa 02", "Pessoa 03"]);
    expect(de("Pessoa 01").participacoes).toBe(2);
    expect(de("Pessoa 02").participacoes).toBe(0);
    expect(de("Pessoa 03").participacoes).toBe(0);
  });

  it("acúmulo de função no mesmo culto conta uma única participação", () => {
    const { de } = relatorio({
      pessoas: [{ nome: "Pessoa 01", aptidoes: ["Ministro de Louvor", "Guitarra"] }],
      excecoesAcumulo: [["Pessoa 01", "Ministro de Louvor", "Guitarra"]],
      escalasExistentes: [{
        data: D1, situacao: "rascunho",
        vagas: [{ funcao: "Ministro de Louvor", rotulo: "Ministro de Louvor", pessoa: "Pessoa 01" }, { funcao: "Guitarra", rotulo: "Guitarra", pessoa: "Pessoa 01" }],
      }],
    });
    expect(de("Pessoa 01").participacoes).toBe(1);
  });

  it("quem não respondeu a nenhuma data do mês: 'Disponibilidade não informada para as datas solicitadas'", () => {
    const { de } = relatorio({
      pessoas: [{ nome: "Pessoa 01", aptidoes: ["Bateria"], semResposta: true }, { nome: "Pessoa 02", aptidoes: ["Bateria"] }],
      escalasExistentes: [solo(D1, "Bateria", "Pessoa 02")],
    });
    expect(de("Pessoa 01").observacoes).toBe("Disponibilidade não informada para as datas solicitadas");
  });

  it("mês sem nenhuma consulta: ninguém é descrito como 'sem resposta'", () => {
    const { de } = relatorio({ pessoas: [{ nome: "Pessoa 01", aptidoes: ["Bateria"] }], semConsulta: true });
    expect(de("Pessoa 01").observacoes).not.toMatch(/Disponibilidade não informada/);
    expect(de("Pessoa 01").observacoes).toMatch(/nenhuma consulta/i);
  });

  it("quem marcou 'disponível' e ficou fora recebe um motivo concreto e NUNCA é descrito como indisponível", () => {
    const { de } = relatorio({
      pessoas: [{ nome: "Pessoa 01", aptidoes: ["Bateria"] }, { nome: "Pessoa 02", aptidoes: ["Bateria"] }],
      datas: [D1], escalasExistentes: [solo(D1, "Bateria", "Pessoa 02")],
    });
    const obs = de("Pessoa 01").observacoes;
    expect(obs).toMatch(/Disponível em 08\/11/);
    expect(obs).toMatch(/ocupadas/);
    expect(obs).not.toMatch(/indispon/i);
  });

  it("quem tem mais de duas participações recebe a justificativa de cada participação acima de duas", () => {
    const { de } = relatorio({
      pessoas: [{ nome: "Pessoa 01", aptidoes: ["Bateria"] }],
      datas: [D1, D2, D3],
      escalasExistentes: [solo("2026-11-01", "Bateria", "Pessoa 01"), solo(D1, "Bateria", "Pessoa 01"), solo(D2, "Bateria", "Pessoa 01"), solo(D3, "Bateria", "Pessoa 01")],
    });
    const obs = de("Pessoa 01").observacoes;
    expect(obs).toContain("3ª participação no mês (o limite é 2) em 15/11, necessária para preencher a vaga de Bateria");
    expect(obs).toContain("4ª participação no mês (o limite é 2) em 22/11");
    expect(de("Pessoa 01").participacoes).toBe(4);
  });

  it("grupo familiar escalado só em parte: a observação traz o motivo, para quem foi e para quem ficou", () => {
    const { de } = relatorio({
      pessoas: [
        { nome: "Pessoa 01", aptidoes: ["Teclado"] },
        { nome: "Pessoa 02", aptidoes: ["Violão"], indisponivel: [D1] },
      ],
      grupos: [{ nome: "Família Exemplo", integrantes: ["Pessoa 01", "Pessoa 02"] }],
      datas: [D1], escalasExistentes: [solo(D1, "Teclado", "Pessoa 01")],
    });
    for (const nome of ["Pessoa 01", "Pessoa 02"]) {
      expect(de(nome).observacoes, nome).toContain("Grupo “Família Exemplo” escalado só em parte em 08/11");
    }
    expect(de("Pessoa 02").observacoes).toContain("marcou indisponível");
  });

  it("a pessoa de quem outra depende escalada sem a dependente: a observação explica o motivo", () => {
    const { de } = relatorio({
      pessoas: [{ nome: "Pessoa 01", aptidoes: ["Bateria"] }, { nome: "Pessoa 02", aptidoes: ["Áudio"], indisponivel: [D1] }],
      dependencias: [["Pessoa 02", "Pessoa 01"]], datas: [D1], escalasExistentes: [solo(D1, "Bateria", "Pessoa 01")],
    });
    expect(de("Pessoa 01").observacoes).toContain("Pessoa 01 escalada(o) sem Pessoa 02 em 08/11: a outra pessoa marcou indisponível");
  });

  it("pessoa de Vocal 3: a situação aparece nas observações", () => {
    const { de } = relatorio({
      pessoas: [
        { nome: "Pessoa 01", aptidoes: ["Vocal 3"] },
        { nome: "Pessoa 02", aptidoes: ["Vocal 3"], semResposta: true },
      ],
      datas: [D1], escalasExistentes: [solo(D1, "Vocal 3", "Pessoa 01")],
    });
    expect(de("Pessoa 01").observacoes).toContain("Vocal 3: escalada uma vez no mês");
    expect(de("Pessoa 02").observacoes).toMatch(/^Vocal 3: não escalada/);
  });

  it("a coluna de observações fica VAZIA quando não há o que justificar", () => {
    const { de } = relatorio({
      pessoas: [{ nome: "Pessoa 01", aptidoes: ["Bateria"] }],
      datas: [D1], escalasExistentes: [solo(D1, "Bateria", "Pessoa 01")],
    });
    expect(de("Pessoa 01").observacoes).toBe("");
  });

  it("reflete as edições: mudar as escalas muda o relatório", () => {
    const base: OpcoesCenario = { pessoas: [{ nome: "Pessoa 01", aptidoes: ["Bateria"] }, { nome: "Pessoa 02", aptidoes: ["Bateria"] }], datas: [D1] };
    const antes = relatorio({ ...base, escalasExistentes: [solo(D1, "Bateria", "Pessoa 01")] });
    const depois = relatorio({ ...base, escalasExistentes: [solo(D1, "Bateria", "Pessoa 02")] });
    expect(antes.de("Pessoa 01").participacoes).toBe(1);
    expect(depois.de("Pessoa 01").participacoes).toBe(0);
    expect(depois.de("Pessoa 02").participacoes).toBe(1);
  });

  it("a observação 'exceção feita pelo líder' aparece só para quem tem o registro", () => {
    const base: OpcoesCenario = {
      pessoas: [{ nome: "Pessoa 01", aptidoes: ["Vocal 3", "Áudio"] }, { nome: "Pessoa 02", aptidoes: ["Vocal 3", "Áudio"] }],
      datas: [D1, D2],
      escalasExistentes: [
        solo(D1, "Vocal 3", "Pessoa 01", "Vocal 3"), solo(D2, "Áudio", "Pessoa 01", "Áudio 1"),
        solo(D1, "Vocal 3", "Pessoa 02", "Vocal 3"),
      ],
    };
    const sem = relatorio(base);
    expect(sem.de("Pessoa 01").observacoes).not.toMatch(/exceção feita pelo líder/);
    const com = relatorio({ ...base, excecoesDoLider: [{ escala: "escala-existente-2", pessoa: "Pessoa 01", regra: "vocal3_complementar" }] });
    expect(com.de("Pessoa 01").observacoes).toMatch(/exceção feita pelo líder/);
    expect(com.de("Pessoa 02").observacoes).not.toMatch(/exceção feita pelo líder/);
  });
});
