// T060: `verificar` lista as PREFERÊNCIAS que cederam, a partir das escalas dadas, sem tratá-las como
// violação obrigatória (cenários da conferência e do relatório).
import { describe, expect, it } from "vitest";
import { verificar } from "@/lib/louvor/verificar";
import { criarCenario, type EscalaExistenteFabrica, type OpcoesCenario } from "./fabrica";

const escala = (data: string, vagas: EscalaExistenteFabrica["vagas"]): EscalaExistenteFabrica => ({ data, situacao: "rascunho", vagas });
const solo = (data: string, funcao: string, pessoa: string) => escala(data, [{ funcao, rotulo: funcao, pessoa }]);

describe("verificar: preferências flexibilizadas", () => {
  it("pessoa acima do limite de duas participações, com a justificativa pela vaga", () => {
    const c = criarCenario({
      pessoas: [{ nome: "Pessoa 01", aptidoes: ["Bateria", "Áudio"] }],
      escalasExistentes: [solo("2026-11-01", "Bateria", "Pessoa 01"), solo("2026-11-08", "Bateria", "Pessoa 01"), solo("2026-11-15", "Áudio", "Pessoa 01")],
    });
    const v = verificar(c.dados);
    expect(v.violacoes).toEqual([]);
    const acima = v.flexibilizacoes.filter((f) => f.codigo === "acima_do_limite");
    expect(acima).toHaveLength(1);
    expect(acima[0]).toMatchObject({ data: "2026-11-15", pessoaId: c.idPessoa("Pessoa 01") });
    expect(acima[0].dados).toMatchObject({ participacao: 3, limite: 2 });
  });

  it("a restrição do mês muda o limite preferido da pessoa", () => {
    const c = criarCenario({
      pessoas: [{ nome: "Pessoa 01", aptidoes: ["Bateria"] }],
      restricoes: [{ tipo: "limite_participacoes", pessoa: "Pessoa 01", limitePreferido: 1, limiteMaximo: 3 }],
      escalasExistentes: [solo("2026-11-01", "Bateria", "Pessoa 01"), solo("2026-11-08", "Bateria", "Pessoa 01")],
    });
    const v = verificar(c.dados);
    expect(v.violacoes).toEqual([]);
    expect(v.flexibilizacoes.filter((f) => f.codigo === "acima_do_limite")).toHaveLength(1);
  });

  it("grupo familiar escalado só em parte, com o motivo da pessoa que ficou de fora", () => {
    const c = criarCenario({
      pessoas: [
        { nome: "Pessoa 01", aptidoes: ["Teclado"] },
        { nome: "Pessoa 02", aptidoes: ["Violão"], indisponivel: ["2026-11-08"] },
        { nome: "Pessoa 03", aptidoes: ["Violão"], semResposta: true },
      ],
      grupos: [{ nome: "Família Exemplo", integrantes: ["Pessoa 01", "Pessoa 02", "Pessoa 03"] }],
      escalasExistentes: [solo("2026-11-08", "Teclado", "Pessoa 01")],
    });
    const f = verificar(c.dados).flexibilizacoes.filter((x) => x.codigo === "familia_separada");
    expect(f).toHaveLength(2);
    expect(f.find((x) => x.pessoaId === c.idPessoa("Pessoa 02"))?.dados.motivo).toBe("indisponivel");
    expect(f.find((x) => x.pessoaId === c.idPessoa("Pessoa 03"))?.dados.motivo).toBe("sem_resposta");
  });

  it("grupo inteiro escalado ou ninguém do grupo escalado: sem separação", () => {
    const c = criarCenario({
      pessoas: [{ nome: "Pessoa 01", aptidoes: ["Teclado"] }, { nome: "Pessoa 02", aptidoes: ["Violão"] }],
      grupos: [{ nome: "Família Exemplo", integrantes: ["Pessoa 01", "Pessoa 02"] }],
      escalasExistentes: [
        escala("2026-11-08", [{ funcao: "Teclado", rotulo: "Teclado", pessoa: "Pessoa 01" }, { funcao: "Violão", rotulo: "Violão", pessoa: "Pessoa 02" }]),
        escala("2026-11-15", [{ funcao: "Bateria", rotulo: "Bateria", pessoa: null }]),
      ],
    });
    expect(verificar(c.dados).flexibilizacoes.filter((x) => x.codigo === "familia_separada")).toEqual([]);
  });

  it("Áudio com uma pessoa só ou nenhuma", () => {
    const c = criarCenario({
      pessoas: [{ nome: "Pessoa 01", aptidoes: ["Áudio"] }, { nome: "Pessoa 02", aptidoes: ["Áudio"] }],
      escalasExistentes: [
        escala("2026-11-08", [{ funcao: "Áudio", rotulo: "Áudio 1", pessoa: "Pessoa 01" }, { funcao: "Áudio", rotulo: "Áudio 2", pessoa: null }]),
        escala("2026-11-15", [{ funcao: "Áudio", rotulo: "Áudio 1", pessoa: "Pessoa 01" }, { funcao: "Áudio", rotulo: "Áudio 2", pessoa: "Pessoa 02" }]),
        escala("2026-11-22", [{ funcao: "Áudio", rotulo: "Áudio 1", pessoa: null }, { funcao: "Áudio", rotulo: "Áudio 2", pessoa: null }]),
      ],
    });
    const f = verificar(c.dados).flexibilizacoes.filter((x) => x.codigo === "audio_incompleto");
    expect(f.map((x) => x.data)).toEqual(["2026-11-08", "2026-11-22"]);
    expect(f.map((x) => x.dados.preenchidas)).toEqual([1, 0]);
  });

  it("requerida escalada sem o dependente apto ao Áudio", () => {
    const opcoes: OpcoesCenario = {
      pessoas: [{ nome: "Pessoa 01", aptidoes: ["Bateria"] }, { nome: "Pessoa 02", aptidoes: ["Áudio"], indisponivel: ["2026-11-08"] }],
      dependencias: [["Pessoa 02", "Pessoa 01"]],
      escalasExistentes: [solo("2026-11-08", "Bateria", "Pessoa 01")],
    };
    const c = criarCenario(opcoes);
    const v = verificar(c.dados);
    expect(v.violacoes).toEqual([]); // a requerida sozinha é permitida
    const f = v.flexibilizacoes.filter((x) => x.codigo === "requerida_sem_dependente");
    expect(f).toHaveLength(1);
    expect(f[0].dados).toMatchObject({ dependente: "Pessoa 02", motivo: "indisponivel" });
  });

  it("escalas sem nenhuma preferência cedida devolvem lista vazia; e nada disso vira violação obrigatória", () => {
    const c = criarCenario({
      pessoas: [{ nome: "Pessoa 01", aptidoes: ["Bateria"] }],
      escalasExistentes: [solo("2026-11-08", "Bateria", "Pessoa 01")],
    });
    const v = verificar(c.dados);
    expect(v.flexibilizacoes.filter((f) => f.codigo !== "audio_incompleto")).toEqual([]);
    expect(v.violacoes).toEqual([]);
  });
});
