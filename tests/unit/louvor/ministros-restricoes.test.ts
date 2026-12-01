// T078: ministros do mês e restrições do mês (cenários 1 a 11 da História 4 da spec). As restrições
// são regras OBRIGATÓRIAS; a lista de ministros vale só para a geração. Cenários fictícios.
import { describe, expect, it } from "vitest";
import { gerar } from "@/lib/louvor/gerar";
import type { ResultadoGeracao } from "@/lib/louvor/tipos";
import { criarCenario, type Cenario, type OpcoesCenario } from "./fabrica";

const D0 = "2026-11-01";
const D00 = "2026-11-02";
const D1 = "2026-11-08";
const D2 = "2026-11-15";
const D3 = "2026-11-22";

const quem = (c: Cenario, r: ResultadoGeracao, data: string, rotulo: string): string | null => {
  const v = r.escalas.find((e) => e.data === data)?.vagas.find((x) => x.rotulo === rotulo);
  return v?.pessoaId ? c.nomeDaPessoa(v.pessoaId) : null;
};
const ministroDe = (c: Cenario, r: ResultadoGeracao, data: string) => quem(c, r, data, "Ministro de Louvor");
const gerarCom = (o: OpcoesCenario) => { const c = criarCenario(o); return { c, r: gerar(c.dados, c.pedido) }; };

// Três mulheres aptas a ministrar, mais um homem e uma terceira voz para a composição
const base: OpcoesCenario["pessoas"] = [
  { nome: "Pessoa 01", sexo: "feminino", aptidoes: ["Ministro de Louvor", "Vocal"] },
  { nome: "Pessoa 02", sexo: "feminino", aptidoes: ["Ministro de Louvor", "Vocal"] },
  { nome: "Pessoa 03", sexo: "feminino", aptidoes: ["Ministro de Louvor", "Vocal"] },
  { nome: "Pessoa 04", sexo: "masculino", aptidoes: ["Vocal", "Ministro de Louvor"] },
];

const participacao = (data: string, funcao: string, pessoa: string) => ({ data, vagas: [{ funcao, rotulo: funcao, pessoa }] });

describe("ministros do mês", () => {
  it("com data definida, cada pessoa ministra na data informada", () => {
    const { c, r } = gerarCom({
      pessoas: base, datas: [D1, D2],
      ministros: [{ pessoa: "Pessoa 02", data: D1 }, { pessoa: "Pessoa 03", data: D2 }],
    });
    expect(ministroDe(c, r, D1)).toBe("Pessoa 02");
    expect(ministroDe(c, r, D2)).toBe("Pessoa 03");
  });

  it("só com nomes, distribui uma ministração por pessoa, respeitando a disponibilidade", () => {
    const pessoas = base.slice(0, 3).map((p) =>
      p.nome === "Pessoa 01" ? { ...p, disponivel: [D1] }                  // só pode no 1º
      : p.nome === "Pessoa 02" ? { ...p, disponivel: [D1, D2] }            // 1º ou 2º
      : p);                                                                  // qualquer data
    const { c, r } = gerarCom({
      pessoas: [...pessoas, base[3]], datas: [D1, D2, D3],
      ministros: [{ pessoa: "Pessoa 01" }, { pessoa: "Pessoa 02" }, { pessoa: "Pessoa 03" }],
    });
    expect(ministroDe(c, r, D1)).toBe("Pessoa 01");
    expect(ministroDe(c, r, D2)).toBe("Pessoa 02");
    expect(ministroDe(c, r, D3)).toBe("Pessoa 03");
  });

  it("mistura: as datas definidas valem e as demais pessoas se distribuem nas datas que sobram", () => {
    const { c, r } = gerarCom({
      pessoas: base, datas: [D1, D2, D3],
      ministros: [{ pessoa: "Pessoa 03", data: D2 }, { pessoa: "Pessoa 01" }, { pessoa: "Pessoa 02" }],
    });
    expect(ministroDe(c, r, D2)).toBe("Pessoa 03");
    expect([ministroDe(c, r, D1), ministroDe(c, r, D3)].sort()).toEqual(["Pessoa 01", "Pessoa 02"]);
  });

  it("sem lista, sugere ministros de forma equilibrada: ninguém ministra duas vezes havendo outras opções", () => {
    const { c, r } = gerarCom({ pessoas: base.slice(0, 3), datas: [D1, D2, D3] });
    const ministros = [D1, D2, D3].map((d) => ministroDe(c, r, d));
    expect(new Set(ministros).size).toBe(3);
  });

  it("ministro com data em que está indisponível: a vaga fica em aberto, com limitação, e ele não é escalado", () => {
    const pessoas = base.map((p) => (p.nome === "Pessoa 02" ? { ...p, indisponivel: [D1] } : p));
    const { c, r } = gerarCom({ pessoas, datas: [D1], ministros: [{ pessoa: "Pessoa 02", data: D1 }] });
    expect(ministroDe(c, r, D1)).toBeNull();
    const nomes = r.escalas[0].vagas.filter((v) => v.pessoaId).map((v) => c.nomeDaPessoa(v.pessoaId!));
    expect(nomes).not.toContain("Pessoa 02");
    const l = r.limitacoes.find((x) => x.vaga === "Ministro de Louvor");
    expect(l?.motivo).toMatch(/Pessoa 02/);
    expect(l?.motivo).toMatch(/ministro definido/i);
    expect(l?.motivo).not.toMatch(/marcou indispon.*sem resposta/);
  });

  it("ministro definido sem resposta: o motivo diz que não marcou disponibilidade, nunca 'indisponível'", () => {
    const pessoas = base.map((p) => (p.nome === "Pessoa 02" ? { ...p, semResposta: true } : p));
    const { r } = gerarCom({ pessoas, datas: [D1], ministros: [{ pessoa: "Pessoa 02", data: D1 }] });
    const l = r.limitacoes.find((x) => x.vaga === "Ministro de Louvor");
    expect(l?.motivo).toMatch(/não marcou disponibilidade/);
    expect(l?.motivo).not.toMatch(/marcou indispon/);
  });

  it("o ministro definido não é usado em outra vaga do mesmo culto", () => {
    const { c, r } = gerarCom({
      pessoas: [...base, { nome: "Pessoa 05", sexo: "masculino", aptidoes: ["Vocal"] }], datas: [D1],
      ministros: [{ pessoa: "Pessoa 01", data: D1 }],
    });
    const vagasDela = r.escalas[0].vagas.filter((v) => v.pessoaId === c.idPessoa("Pessoa 01")).map((v) => v.rotulo);
    expect(vagasDela).toEqual(["Ministro de Louvor"]);
  });
});

describe("restrições do mês", () => {
  it("'não pode a função no mês': a pessoa nunca é escalada nela", () => {
    const { c, r } = gerarCom({
      pessoas: base, datas: [D1, D2, D3],
      restricoes: [{ tipo: "funcao_proibida", pessoa: "Pessoa 01", funcao: "Ministro de Louvor" }],
    });
    for (const d of [D1, D2, D3]) expect(ministroDe(c, r, d)).not.toBe("Pessoa 01");
  });

  it("'só pode a função em datas específicas': só nessas datas", () => {
    const { c, r } = gerarCom({
      pessoas: [base[0]], datas: [D1, D2, D3],
      restricoes: [{ tipo: "funcao_em_datas", pessoa: "Pessoa 01", funcao: "Ministro de Louvor", datas: [D2] }],
    });
    expect(ministroDe(c, r, D1)).toBeNull();
    expect(ministroDe(c, r, D2)).toBe("Pessoa 01");
    expect(ministroDe(c, r, D3)).toBeNull();
  });

  it("limite diferente do padrão: busca o preferido, chega ao máximo se necessário e nunca o ultrapassa", () => {
    // Uma única baterista, quatro datas: o limite padrão (2) seria ultrapassado para preencher a vaga;
    // com preferido 1 e máximo 2, ela toca em exatamente 2 datas.
    const { c, r } = gerarCom({
      pessoas: [{ nome: "Pessoa 01", aptidoes: ["Bateria"] }], datas: [D1, D2, D3, "2026-11-29"],
      restricoes: [{ tipo: "limite_participacoes", pessoa: "Pessoa 01", limitePreferido: 1, limiteMaximo: 2 }],
    });
    const vezes = r.escalas.filter((e) => quem(c, r, e.data, "Bateria") === "Pessoa 01").length;
    expect(vezes).toBe(2);
    const limitacoes = r.limitacoes.filter((l) => l.vaga === "Bateria");
    expect(limitacoes).toHaveLength(2);
    expect(limitacoes[0].motivo).toMatch(/limite máximo/);
  });

  it("sem máximo, o limite preferido da restrição ainda pode ser ultrapassado para vaga principal", () => {
    const { c, r } = gerarCom({
      pessoas: [{ nome: "Pessoa 01", aptidoes: ["Bateria"] }], datas: [D1, D2, D3],
      restricoes: [{ tipo: "limite_participacoes", pessoa: "Pessoa 01", limitePreferido: 1 }],
    });
    expect(r.escalas.filter((e) => quem(c, r, e.data, "Bateria") === "Pessoa 01")).toHaveLength(3);
  });

  it("limite máximo menor que as participações que ela já tem no mês: não é escalada e o motivo aparece", () => {
    const { c, r } = gerarCom({
      pessoas: [{ nome: "Pessoa 01", aptidoes: ["Bateria"] }], datas: [D1],
      restricoes: [{ tipo: "limite_participacoes", pessoa: "Pessoa 01", limitePreferido: 1, limiteMaximo: 1 }],
      escalasExistentes: [participacao(D0, "Bateria", "Pessoa 01"), participacao(D00, "Bateria", "Pessoa 01")],
    });
    expect(quem(c, r, D1, "Bateria")).toBeNull();
    expect(r.limitacoes.find((l) => l.vaga === "Bateria")?.motivo).toMatch(/limite máximo/);
  });
});
