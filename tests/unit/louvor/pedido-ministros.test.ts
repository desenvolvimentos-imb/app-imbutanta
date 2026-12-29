// T079: `validarPedido` e a lista de ministros; `verificar` e as restrições do mês.
import { describe, expect, it } from "vitest";
import { validarPedido } from "@/lib/louvor/pedido";
import { verificar } from "@/lib/louvor/verificar";
import { criarCenario, type OpcoesCenario } from "./fabrica";

const D1 = "2026-11-08";
const D2 = "2026-11-15";
const pessoas: OpcoesCenario["pessoas"] = [
  { nome: "Pessoa 01", sexo: "feminino", aptidoes: ["Ministro de Louvor"] },
  { nome: "Pessoa 02", sexo: "feminino", aptidoes: ["Ministro de Louvor"] },
  { nome: "Pessoa 03", sexo: "masculino", aptidoes: ["Bateria"] },
];
const erros = (o: OpcoesCenario) => { const c = criarCenario(o); return validarPedido(c.dados, c.pedido); };
const codigos = (l: { codigo: string }[]) => l.map((x) => x.codigo);

describe("validarPedido: ministros", () => {
  it("lista vazia é válida", () => {
    expect(erros({ pessoas, datas: [D1, D2] }).erros).toEqual([]);
  });

  it("menos nomes do que datas é válido (o app escolhe o resto); mais nomes do que datas é erro", () => {
    expect(erros({ pessoas, datas: [D1, D2], ministros: [{ pessoa: "Pessoa 01" }] }).erros).toEqual([]);
    const r2 = erros({ pessoas, datas: [D1], ministros: [{ pessoa: "Pessoa 01" }, { pessoa: "Pessoa 02" }] });
    expect(r2.erros.find((x) => x.codigo === "ministros_quantidade")?.mensagem).toMatch(/^2 nomes para 1 data/);
  });

  it("a mesma pessoa em duas datas escolhidas pelo líder é válida", () => {
    expect(erros({ pessoas, datas: [D1, D2], ministros: [{ pessoa: "Pessoa 01", data: D1 }, { pessoa: "Pessoa 01", data: D2 }] }).erros).toEqual([]);
  });

  it("quando a quantidade bate, não há erro de quantidade", () => {
    const r = erros({ pessoas, datas: [D1, D2], ministros: [{ pessoa: "Pessoa 01" }, { pessoa: "Pessoa 02" }] });
    expect(codigos(r.erros)).not.toContain("ministros_quantidade");
  });

  it("nome que não é de participante ativo com aptidão em Ministro de Louvor é erro", () => {
    const r = erros({ pessoas, datas: [D1, D2], ministros: [{ pessoa: "Pessoa 01" }, { pessoa: "Pessoa 03" }] });
    expect(codigos(r.erros)).toContain("ministro_invalido");
    expect(r.erros.find((x) => x.codigo === "ministro_invalido")?.mensagem).toMatch(/Pessoa 03/);
  });

  it("pessoa repetida e data repetida ou fora do pedido são erros", () => {
    expect(codigos(erros({ pessoas, datas: [D1, D2], ministros: [{ pessoa: "Pessoa 01" }, { pessoa: "Pessoa 01" }] }).erros)).toContain("ministro_repetido");
    expect(codigos(erros({ pessoas, datas: [D1, D2], ministros: [{ pessoa: "Pessoa 01", data: D1 }, { pessoa: "Pessoa 02", data: D1 }] }).erros)).toContain("ministro_data_repetida");
    expect(codigos(erros({ pessoas, datas: [D1, D2], ministros: [{ pessoa: "Pessoa 01", data: "2026-11-29" }, { pessoa: "Pessoa 02" }] }).erros)).toContain("ministro_data_fora");
  });

  it("ministro com data em que está indisponível ou sem resposta é AVISO, com o motivo certo", () => {
    const comIndisponivel = pessoas.map((p) => (p.nome === "Pessoa 01" ? { ...p, indisponivel: [D1] } : p));
    const r = erros({ pessoas: comIndisponivel, datas: [D1, D2], ministros: [{ pessoa: "Pessoa 01", data: D1 }, { pessoa: "Pessoa 02", data: D2 }] });
    expect(r.erros).toEqual([]);
    const aviso = r.avisos.find((a) => a.codigo === "ministro_sem_condicao");
    expect(aviso?.mensagem).toMatch(/Pessoa 01/);
    expect(aviso?.mensagem).toMatch(/marcou indisponível/);
    const semResposta = erros({ pessoas: pessoas.map((p) => (p.nome === "Pessoa 01" ? { ...p, semResposta: true } : p)), datas: [D1, D2], ministros: [{ pessoa: "Pessoa 01", data: D1 }, { pessoa: "Pessoa 02", data: D2 }] });
    expect(semResposta.avisos.find((a) => a.codigo === "ministro_sem_condicao")?.mensagem).toMatch(/não marcou disponibilidade/);
    expect(semResposta.avisos.find((a) => a.codigo === "ministro_sem_condicao")?.mensagem).not.toMatch(/marcou indispon/);
  });

  it("ministro com restrição do mês na data é aviso", () => {
    const r = erros({
      pessoas, datas: [D1, D2], ministros: [{ pessoa: "Pessoa 01", data: D1 }, { pessoa: "Pessoa 02", data: D2 }],
      restricoes: [{ tipo: "funcao_proibida", pessoa: "Pessoa 01", funcao: "Ministro de Louvor" }],
    });
    expect(r.avisos.find((a) => a.codigo === "ministro_sem_condicao")?.mensagem).toMatch(/restrição do mês/);
  });
});

describe("verificar: restrições do mês", () => {
  const escala = (data: string, funcao: string, pessoa: string) => ({ data, vagas: [{ funcao, rotulo: funcao, pessoa }] });

  it("função proibida e função fora das datas permitidas são violações", () => {
    const c = criarCenario({
      pessoas, datas: [D1, D2],
      restricoes: [
        { tipo: "funcao_proibida", pessoa: "Pessoa 01", funcao: "Ministro de Louvor" },
        { tipo: "funcao_em_datas", pessoa: "Pessoa 02", funcao: "Ministro de Louvor", datas: [D2] },
      ],
      escalasExistentes: [escala(D1, "Ministro de Louvor", "Pessoa 01"), escala(D1, "Ministro de Louvor", "Pessoa 02")].map((e, i) => ({ ...e, data: i === 0 ? D1 : D1 })),
    });
    const v = verificar(c.dados).violacoes.filter((x) => x.codigo === "restricao_mes");
    expect(v.map((x) => x.dados.motivo).sort()).toEqual(["funcao_fora_das_datas", "funcao_proibida"]);
  });

  it("participação acima do limite MÁXIMO é violação; acima só do preferido não é", () => {
    const base = {
      pessoas: [{ nome: "Pessoa 01", aptidoes: ["Bateria"] }] as OpcoesCenario["pessoas"],
      escalasExistentes: [escala("2026-11-01", "Bateria", "Pessoa 01"), escala(D1, "Bateria", "Pessoa 01"), escala(D2, "Bateria", "Pessoa 01")],
    };
    const comMax = criarCenario({ ...base, restricoes: [{ tipo: "limite_participacoes", pessoa: "Pessoa 01", limitePreferido: 1, limiteMaximo: 2 }] });
    expect(verificar(comMax.dados).violacoes.filter((x) => x.codigo === "restricao_mes").map((x) => x.dados.motivo)).toEqual(["acima_do_maximo"]);
    const semMax = criarCenario({ ...base, restricoes: [{ tipo: "limite_participacoes", pessoa: "Pessoa 01", limitePreferido: 1 }] });
    expect(verificar(semMax.dados).violacoes).toEqual([]);
  });
});
