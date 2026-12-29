// 037: a tabela do mês, o que falta resolver, as participações e quem pode entrar numa vaga. Pessoas fictícias.
import { describe, expect, it } from "vitest";
import { combinadosDesfeitos } from "@/lib/louvor/alertas-edicao";
import { quemPodeEntrar } from "@/lib/louvor/candidatos";
import {
  consultaDoMes, datasJuntas, faltaAlguem, linhasDaTabela, paraResolver, participacoesNoMes, situacaoDoCulto, type EscalaNaTela, type VagaNaTela,
} from "@/lib/louvor/mes-na-tela";
import { criarCenario, type EscalaExistenteFabrica, type OpcoesCenario } from "./fabrica";

const [D1, D2, D3] = ["2026-11-08", "2026-11-15", "2026-11-22"];
const VAZIO = { tem_geracao: true, escalas: [], cultos_sem_escala: [] };

const vaga = (rotulo: string, pessoa: string | null, extra: Partial<VagaNaTela> = {}): VagaNaTela => ({
  id: `${rotulo}-id`, funcao_id: rotulo, funcao: rotulo.replace(/ [12]$/, ""), rotulo, pessoa_id: pessoa, pessoa, recusou: false, ...extra,
});
const naTela = (data: string, vagas: VagaNaTela[], extra: Partial<EscalaNaTela> = {}): EscalaNaTela => ({
  id: data, evento: "Culto", data, horario: "19:00", situacao: "rascunho", de_culto: true, ocorrencia_id: null, culto_cancelado: false, ve_folha: false, vagas, musicas: null, ...extra,
});

const pessoas: OpcoesCenario["pessoas"] = [
  { nome: "Pessoa 01", sexo: "feminino", aptidoes: ["Ministro de Louvor", "Vocal"] },
  { nome: "Pessoa 02", sexo: "feminino", aptidoes: ["Vocal"] },
  { nome: "Pessoa 03", sexo: "masculino", aptidoes: ["Vocal", "Teclado"] },
  { nome: "Pessoa 04", sexo: "masculino", aptidoes: ["Teclado", "Áudio"] },
  { nome: "Pessoa 05", sexo: "masculino", aptidoes: [{ funcao: "Teclado", tipo: "secundaria" }] },
  { nome: "Pessoa 06", sexo: "feminino", aptidoes: ["Teclado"], indisponivel: [D1] },
];
const culto = (data: string, vagas: [rotulo: string, funcao: string, pessoa: string | null][]): EscalaExistenteFabrica =>
  ({ data, vagas: vagas.map(([rotulo, funcao, pessoa]) => ({ rotulo, funcao, pessoa })) });
const vozes = (data: string, outras: [string, string, string | null][] = []) => culto(data, [
  ["Ministro de Louvor", "Ministro de Louvor", "Pessoa 01"], ["Vocal 1", "Vocal", "Pessoa 02"], ["Vocal 2", "Vocal", "Pessoa 03"], ...outras,
]);

describe("tabela", () => {
  it("põe as funções na ordem da escala e as vagas extras no fim, com vazio onde a escala não tem a vaga", () => {
    const linhas = linhasDaTabela([naTela(D1, [vaga("Áudio 1", "a"), vaga("Teclado", null), vaga("Ministro de Louvor", "b")]), naTela(D2, [vaga("Cajon", "c"), vaga("Teclado", "d")])]);
    expect(linhas.map((l) => l.nome)).toEqual(["Ministro", "Teclado", "Áudio 1", "Cajon"]);
    expect(linhas[0].vagas.map((v) => v?.pessoa ?? null)).toEqual(["b", null]);
  });

  it("duas vagas de mesmo nome na mesma escala ganham linhas próprias", () => {
    expect(linhasDaTabela([naTela(D1, [vaga("Violão", "a"), { ...vaga("Violão", "b"), id: "outra" }])]).map((l) => l.nome)).toEqual(["Violão", "Violão 2"]);
  });

  it("diz a situação do culto; o Vocal 3 vazio não conta, a recusa conta", () => {
    expect(situacaoDoCulto(naTela(D1, [vaga("Teclado", "a"), vaga("Vocal 3", null)])).texto).toBe("Completa");
    expect(situacaoDoCulto(naTela(D1, [vaga("Teclado", "a"), vaga("Áudio 2", null)])).texto).toBe("Falta 1 no áudio");
    expect(situacaoDoCulto(naTela(D1, [vaga("Teclado", null)])).texto).toBe("Falta: teclado");
    expect(situacaoDoCulto(naTela(D1, [vaga("Teclado", null), vaga("Baixo", "b", { recusou: true })])).texto).toBe("Faltam 2");
    expect(faltaAlguem(vaga("Vocal 3", null))).toBe(false);
  });

  it("junta as datas do mês", () => {
    expect(datasJuntas([D1])).toBe("08/11");
    expect(datasJuntas([D3, D1, D2, D1])).toBe("08, 15 e 22/11");
  });
});

describe("para resolver", () => {
  it("explica a vaga vazia e junta o mesmo assunto de datas diferentes", () => {
    const { dados } = criarCenario({
      pessoas, datas: [D1, D2],
      escalasExistentes: [D1, D2].map((d) => vozes(d, [["Bateria", "Bateria", null], ["Teclado", "Teclado", "Pessoa 05"], ["Áudio 1", "Áudio", "Pessoa 04"], ["Áudio 2", "Áudio", null]])),
    });
    expect(paraResolver(dados, VAZIO).map((i) => `${i.quando}, ${i.onde}: ${i.texto}`)).toEqual([
      "08 e 15/11, Bateria: ninguém da equipe tem esta função.",
      "08 e 15/11, Áudio: só uma pessoa em cada culto.",
    ]);
  });

  it("vaga esvaziada à mão: diz quem pode entrar, sem falar de limite", () => {
    const { dados } = criarCenario({ pessoas, datas: [D1, D2], escalasExistentes: [vozes(D2, [["Teclado", "Teclado", null]])] });
    const [item] = paraResolver(dados, VAZIO).filter((i) => i.onde === "Teclado");
    expect(item.texto).toMatch(/ podem entrar\.$/);
    expect(item.texto).toContain("Pessoa 06");
  });

  it("diz que ninguém está disponível só quando ninguém está mesmo", () => {
    const fora = pessoas.map((p) => (p.nome === "Pessoa 04" || p.nome === "Pessoa 05" ? { ...p, indisponivel: [D1] } : p));
    const { dados } = criarCenario({ pessoas: fora, datas: [D1], escalasExistentes: [vozes(D1, [["Teclado", "Teclado", null]])] });
    // A Pessoa 03 toca teclado e está disponível, mas já canta neste culto.
    expect(paraResolver(dados, VAZIO)[0].texto).toBe("Pessoa 03 está disponível, mas já serve neste culto (Vocal 2).");
  });

  it("mostra quem recusou e o culto da agenda sem escala", () => {
    const { dados } = criarCenario({ pessoas, datas: [D1], escalasExistentes: [] });
    const itens = paraResolver(dados, {
      ...VAZIO, escalas: [naTela(D1, [vaga("Teclado", "Pessoa 04", { recusou: true })])],
      cultos_sem_escala: [{ ocorrencia_id: "x", titulo: "Culto", data: D2, tem_horario: true }],
    });
    expect(itens).toEqual([
      { quando: "08/11", onde: "Teclado", texto: "Pessoa 04 avisou que não vai poder." },
      { quando: "15/11", onde: "", texto: "culto da agenda ainda sem escala." },
    ]);
  });
});

describe("participações", () => {
  const tresVezes = (extra: Partial<OpcoesCenario> = {}) => criarCenario({
    pessoas, datas: [D1, D2, D3], escalasExistentes: [D1, D2, D3].map((d) => culto(d, [["Teclado", "Teclado", "Pessoa 04"]])), ...extra,
  }).dados;

  it("quando outra pessoa podia servir, diz quem (nunca “necessária”)", () => {
    const [primeira] = participacoesNoMes(tresVezes());
    expect(primeira).toMatchObject({ nome: "Pessoa 04", vezes: 3 });
    expect(primeira.explicacao).toBe("Uma vez a mais: em 08/11, Pessoa 03 e Pessoa 05 poderia servir no lugar.".replace("poderia", "poderiam"));
  });

  it("quando não havia mais ninguém, diz para qual função", () => {
    const so = pessoas.filter((p) => p.nome === "Pessoa 04" || p.nome === "Pessoa 01");
    expect(participacoesNoMes(tresVezes({ pessoas: so }))[0].explicacao).toBe("Uma vez a mais: não há outra pessoa para teclado em 22/11.");
  });
});

describe("quem pode entrar", () => {
  const abrir = (o: Partial<OpcoesCenario> = {}, rotulo = "Teclado") => {
    const c = criarCenario({ pessoas, datas: [D1, D2, D3], escalasExistentes: [vozes(D1, [["Teclado", "Teclado", null]])], ...o });
    const v = c.dados.escalas[0].vagas.find((x) => x.rotulo === rotulo)!;
    return { c, r: quemPodeEntrar(c.dados, { escalaId: c.dados.escalas[0].id, vagaId: v.id!, funcaoId: v.funcaoId, rotulo, pessoaId: v.pessoaId }) };
  };

  it("lista primeiro quem tem a função como principal e diz por que os outros não podem", () => {
    const { r } = abrir();
    expect(r.podem.map((p) => [p.nome, p.principal, p.vezes])).toEqual([["Pessoa 04", true, 1], ["Pessoa 05", false, 1]]);
    expect(r.naoPodem.map((p) => `${p.nome} ${p.motivo}`)).toEqual(["Pessoa 03 já serve neste culto (Vocal 2)", "Pessoa 06 não está disponível"]);
  });

  it("quem passaria do limite vai para o fim, com o aviso", () => {
    const cheias = [D2, D3].map((d) => culto(d, [["Teclado", "Teclado", "Pessoa 04"]]));
    const { r } = abrir({ escalasExistentes: [vozes(D1, [["Teclado", "Teclado", null]]), ...cheias] });
    expect(r.podem.map((p) => [p.nome, p.vezes, p.passaDoLimite])).toEqual([["Pessoa 05", 1, false], ["Pessoa 04", 3, true]]);
  });

  it("não oferece quem quebraria a composição de vozes", () => {
    const comMais = [...pessoas, { nome: "Pessoa 07", sexo: "masculino" as const, aptidoes: ["Vocal"] }, { nome: "Pessoa 08", sexo: "feminino" as const, aptidoes: ["Vocal"] }];
    const { r } = abrir({ pessoas: comMais }, "Vocal 1");
    expect(r.podem.map((p) => p.nome)).toEqual(["Pessoa 08"]);
    expect(r.naoPodem.find((p) => p.nome === "Pessoa 07")?.motivo).toBe("deixaria o culto sem 2 mulheres e 1 homem");
  });

  it("avisa quando a troca deixa sozinho quem depende da pessoa que sai", () => {
    const { r } = abrir({
      dependencias: [["Pessoa 02", "Pessoa 04"]], escalasExistentes: [vozes(D1, [["Teclado", "Teclado", "Pessoa 04"]])],
    });
    expect(r.podem.map((p) => [p.nome, p.avisos])).toEqual([["Pessoa 05", ["Pessoa 02 só serve quando Pessoa 04 servir, e ficaria sem Pessoa 04 neste culto."]]]);
  });
});

describe("o que a edição desfaz", () => {
  it("avisa a vez a mais e a dependência, também ao tirar alguém; não avisa o que já estava assim", () => {
    const c = criarCenario({
      pessoas, datas: [D1, D2, D3], dependencias: [["Pessoa 02", "Pessoa 04"]],
      escalasExistentes: [vozes(D1, [["Teclado", "Teclado", "Pessoa 04"]]), ...[D2, D3].map((d) => culto(d, [["Teclado", "Teclado", "Pessoa 05"]]))],
    });
    const v = c.dados.escalas[0].vagas.find((x) => x.rotulo === "Teclado")!;
    const edicao = (pessoaId: string | null) => ({ escalaId: c.dados.escalas[0].id, vagaId: v.id!, funcaoId: v.funcaoId, rotulo: "Teclado", pessoaId });
    const dependencia = "Pessoa 02 só serve quando Pessoa 04 servir, e ficaria sem Pessoa 04 neste culto.";
    expect(combinadosDesfeitos(c.dados, edicao(null)).map((a) => a.texto)).toEqual([dependencia]);
    expect(combinadosDesfeitos(c.dados, edicao(c.idPessoa("Pessoa 05"))).map((a) => a.texto)).toEqual([dependencia, "Seria a 3ª vez de Pessoa 05 no mês (o limite é 2)."]);
    expect(combinadosDesfeitos(c.dados, edicao(c.idPessoa("Pessoa 04")))).toEqual([]);
  });
});

it("a consulta do mês conta quem respondeu", () => {
  const { dados } = criarCenario({ pessoas: [...pessoas, { nome: "Pessoa 09", semResposta: true }], datas: [D2, D1] });
  expect(consultaDoMes(dados)).toEqual({ id: "consulta-1", datas: [D1, D2], responderam: 6, total: 7 });
  expect(consultaDoMes({ ...dados, consultas: [] })).toBeNull();
});
