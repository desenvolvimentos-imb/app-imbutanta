// T091: `explicarAusencia`: por que alguém tem zero participações, INFERIDO do estado atual. Quem marcou
// "disponível" nunca é descrito como indisponível; sem resposta nunca vira "indisponível".
import { describe, expect, it } from "vitest";
import { explicarAusencia } from "@/lib/louvor/relatorio";
import { criarCenario, type EscalaExistenteFabrica, type OpcoesCenario } from "./fabrica";

const D1 = "2026-11-08";
const D2 = "2026-11-15";
const solo = (data: string, funcao: string, pessoa: string): EscalaExistenteFabrica => ({ data, situacao: "rascunho", vagas: [{ funcao, rotulo: funcao, pessoa }] });

function motivo(o: OpcoesCenario, nome = "Pessoa 01") {
  const c = criarCenario(o);
  return explicarAusencia(c.dados, c.idPessoa(nome));
}

describe("explicarAusencia", () => {
  it("sem resposta em nenhuma data: o texto padrão", () => {
    expect(motivo({ pessoas: [{ nome: "Pessoa 01", aptidoes: ["Bateria"], semResposta: true }] })).toBe("Disponibilidade não informada para as datas solicitadas");
  });

  it("marcou indisponível nas datas em que respondeu: diz isso, sem inventar disponibilidade", () => {
    const t = motivo({ pessoas: [{ nome: "Pessoa 01", aptidoes: ["Bateria"], indisponivel: [D1, D2] }], datas: [D1, D2] });
    expect(t).toMatch(/Indisponível em 08\/11 e 15\/11/);
  });

  it("misto de indisponível e sem resposta: cada data com a sua situação", () => {
    const t = motivo({ pessoas: [{ nome: "Pessoa 01", aptidoes: ["Bateria"], indisponivel: [D1], disponivel: [] }], datas: [D1, D2] });
    expect(t).toMatch(/Indisponível em 08\/11/);
    expect(t).toMatch(/sem resposta em 15\/11/i);
  });

  it("disponível, mas sem aptidão em nenhuma função com vaga (só tem Cajon)", () => {
    const t = motivo({ pessoas: [{ nome: "Pessoa 01", aptidoes: ["Cajon"] }], funcoes: ["Áudio", "Vocal", "Bateria", "Cajon"], datas: [D1], escalasExistentes: [{ data: D1, vagas: [{ funcao: "Bateria", pessoa: null }] }] });
    expect(t).toMatch(/Disponível em 08\/11, mas não foi escalada/);
    expect(t).toMatch(/aptidão/);
    expect(t).not.toMatch(/indispon/i);
  });

  it("disponível, mas as vagas das funções dela estavam ocupadas por outras pessoas", () => {
    const t = motivo({
      pessoas: [{ nome: "Pessoa 01", aptidoes: ["Bateria"] }, { nome: "Pessoa 02", aptidoes: ["Bateria"] }],
      datas: [D1], escalasExistentes: [solo(D1, "Bateria", "Pessoa 02")],
    });
    expect(t).toMatch(/vagas das funções em que é apta/);
  });

  it("restrição do mês impede a função", () => {
    const t = motivo({
      pessoas: [{ nome: "Pessoa 01", aptidoes: ["Bateria"] }], datas: [D1],
      restricoes: [{ tipo: "funcao_proibida", pessoa: "Pessoa 01", funcao: "Bateria" }],
      escalasExistentes: [{ data: D1, vagas: [{ funcao: "Bateria", pessoa: null }] }],
    });
    expect(t).toMatch(/restrição do mês/);
  });

  it("dependência: depende de alguém que não estava escalado", () => {
    const t = motivo({
      pessoas: [{ nome: "Pessoa 01", aptidoes: ["Bateria"] }, { nome: "Pessoa 02", aptidoes: ["Teclado"], indisponivel: [D1] }],
      datas: [D1], dependencias: [["Pessoa 01", "Pessoa 02"]],
      escalasExistentes: [{ data: D1, vagas: [{ funcao: "Bateria", pessoa: null }] }],
    });
    expect(t).toMatch(/depende de Pessoa 02/);
  });

  it("sem sexo informado, em função da composição vocal", () => {
    const t = motivo({
      pessoas: [{ nome: "Pessoa 01", sexo: null, aptidoes: ["Vocal"] }], datas: [D1],
      escalasExistentes: [{ data: D1, vagas: [{ funcao: "Vocal", rotulo: "Vocal 1", pessoa: null }] }],
    });
    expect(t).toMatch(/sexo informado/);
  });

  it("limite máximo do mês já atingido", () => {
    const t = motivo({
      pessoas: [{ nome: "Pessoa 01", aptidoes: ["Bateria"] }], datas: [D2],
      restricoes: [{ tipo: "limite_participacoes", pessoa: "Pessoa 01", limitePreferido: 0, limiteMaximo: 0 }],
      escalasExistentes: [{ data: D2, vagas: [{ funcao: "Bateria", pessoa: null }] }],
    });
    expect(t).toMatch(/limite máximo/);
  });

  it("data sem escala criada: diz que não há escala", () => {
    const t = motivo({ pessoas: [{ nome: "Pessoa 01", aptidoes: ["Bateria"] }], datas: [D1] });
    expect(t).toMatch(/não há escala/);
  });

  it("jamais usa 'indisponível' para quem tem alguma resposta 'disponível'", () => {
    const t = motivo({
      pessoas: [{ nome: "Pessoa 01", aptidoes: ["Bateria"], disponivel: [D1], indisponivel: [D2] }, { nome: "Pessoa 02", aptidoes: ["Bateria"] }],
      datas: [D1, D2], escalasExistentes: [solo(D1, "Bateria", "Pessoa 02")],
    });
    expect(t).toMatch(/Disponível em 08\/11/);
    expect(t).not.toMatch(/indispon/i);
  });
});
