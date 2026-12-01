// T005 (006): o limite de participações por FUNÇÃO deixa de ser só o do Vocal 3 e vira uma lista:
// várias regras valem ao mesmo tempo, cada uma com seu máximo por mês, as vagas que não ocupa, se a
// vaga é opcional e a classificação. Só pessoas fictícias.
import { describe, expect, it } from "vitest";
import { gerar } from "@/lib/louvor/gerar";
import { ErroRegra, interpretarRegras } from "@/lib/louvor/regras";
import { regrasPadraoParaMotor } from "@/lib/louvor/regras-padrao";
import type { DadosLouvor, EscalaDoMes } from "@/lib/louvor/tipos";
import { verificar } from "@/lib/louvor/verificar";
import { montarConferencia } from "@/lib/louvor/conferencia";
import { criarCenario } from "./fabrica";
import { alterarRegra, comLimitePorFuncao } from "./regras-variantes";

const TRES_DOMINGOS = ["2026-11-08", "2026-11-15", "2026-11-22"];

/** Quantas escalas geradas a pessoa ocupa. */
function participacoes(resultado: ReturnType<typeof gerar>, pessoaId: string): number {
  return resultado.escalas.filter((e) => e.vagas.some((v) => v.pessoaId === pessoaId)).length;
}

function comResultado(dados: DadosLouvor, resultado: ReturnType<typeof gerar>): DadosLouvor {
  const geradas: EscalaDoMes[] = resultado.escalas.map((e, i) => ({ id: `g${i}`, data: e.data, situacao: "rascunho", vagas: e.vagas }));
  return { ...dados, escalas: geradas };
}

describe("limites por função em lista", () => {
  it("(a) dois limites valem ao mesmo tempo: Vocal 3 e um limite novo para o Áudio", () => {
    const pessoas = [
      { nome: "Pessoa 01", sexo: "feminino" as const, aptidoes: ["Áudio"] },
      { nome: "Pessoa 02", sexo: "feminino" as const, aptidoes: ["Vocal 3"] },
    ];
    const semRegraNova = criarCenario({ pessoas, datas: TRES_DOMINGOS });
    const controle = gerar(semRegraNova.dados, semRegraNova.pedido);
    // Sem o limite novo, a única pessoa de Áudio é escalada em mais de uma data.
    expect(participacoes(controle, semRegraNova.idPessoa("Pessoa 01"))).toBeGreaterThanOrEqual(2);

    const regras = comLimitePorFuncao(regrasPadraoParaMotor(), "limite_audio", "Áudio", { maximoPorMes: 1, vagaOpcional: false });
    const c = criarCenario({ pessoas, datas: TRES_DOMINGOS, regras });
    const resultado = gerar(c.dados, c.pedido);
    expect(participacoes(resultado, c.idPessoa("Pessoa 01"))).toBe(1);
    // O limite do Vocal 3 (padrão) continua valendo junto: no máximo uma vez.
    expect(participacoes(resultado, c.idPessoa("Pessoa 02"))).toBe(1);
  });

  it("(b) vaga_opcional decide se a vaga vazia da função é uma limitação", () => {
    const pessoas = [{ nome: "Pessoa 01", sexo: "feminino" as const, aptidoes: ["Áudio"] }];
    const opcional = criarCenario({
      pessoas, datas: ["2026-11-08"],
      regras: comLimitePorFuncao(regrasPadraoParaMotor(), "limite_audio", "Áudio", { maximoPorMes: 1, vagaOpcional: true }),
    });
    const obrigatoria = criarCenario({
      pessoas, datas: ["2026-11-08"],
      regras: comLimitePorFuncao(regrasPadraoParaMotor(), "limite_audio", "Áudio", { maximoPorMes: 1, vagaOpcional: false }),
    });
    const vagasEmAberto = (c: ReturnType<typeof criarCenario>) =>
      gerar(c.dados, c.pedido).limitacoes.filter((l) => l.codigo === "vaga_em_aberto" && l.vaga === "Áudio 2");
    expect(vagasEmAberto(opcional)).toHaveLength(0);
    expect(vagasEmAberto(obrigatoria)).toHaveLength(1);
  });

  it("(c) nao_ocupa_vagas impede a pessoa dessa função nessas vagas", () => {
    // Pessoa de Baixo e Teclado que não pode ocupar a vaga de Teclado (regra obrigatória sobre Baixo).
    const regras = comLimitePorFuncao(regrasPadraoParaMotor(), "limite_baixo", "Baixo", {
      maximoPorMes: 3, naoOcupaVagas: ["Teclado"],
    });
    const c = criarCenario({
      pessoas: [{ nome: "Pessoa 01", sexo: "masculino", aptidoes: ["Baixo", "Teclado"] }],
      datas: ["2026-11-08"], regras,
    });
    const resultado = gerar(c.dados, c.pedido);
    const vagas = resultado.escalas[0].vagas;
    expect(vagas.find((v) => v.rotulo === "Teclado")?.pessoaId).toBeNull();
    expect(vagas.find((v) => v.rotulo === "Baixo")?.pessoaId).toBe(c.idPessoa("Pessoa 01"));
  });

  it("(d) a violação na conferência traz o código da regra, não mais um código fixo", () => {
    const regras = comLimitePorFuncao(regrasPadraoParaMotor(), "limite_baixo", "Baixo", { maximoPorMes: 1 });
    const c = criarCenario({
      pessoas: [{ nome: "Pessoa 01", sexo: "masculino", aptidoes: ["Baixo"] }],
      datas: ["2026-11-08", "2026-11-15"], regras,
      escalasExistentes: [
        { data: "2026-11-08", vagas: [{ funcao: "Baixo", rotulo: "Baixo", pessoa: "Pessoa 01" }] },
        { data: "2026-11-15", vagas: [{ funcao: "Baixo", rotulo: "Baixo", pessoa: "Pessoa 01" }] },
      ],
    });
    const violacoes = verificar(c.dados).violacoes.filter((v) => v.codigo === "limite_baixo");
    expect(violacoes).toHaveLength(1);
    expect(violacoes[0].data).toBe("2026-11-15");
    // Aceitável como exceção do líder (obrigatória de limite) e descrita em texto.
    const conferencia = montarConferencia(c.dados);
    const item = conferencia.violacoes.find((v) => v.violacao.codigo === "limite_baixo");
    expect(item?.texto).toMatch(/Baixo/);
    expect(item?.texto).toMatch(/2ª participação/);
  });

  it("(e) limite por função em preferência só ultrapassa se pode_ultrapassar_para permitir, e vira flexibilização", () => {
    const pessoas = [{ nome: "Pessoa 01", sexo: "masculino" as const, aptidoes: ["Baixo"] }];
    const comPermissao = criarCenario({
      pessoas, datas: TRES_DOMINGOS,
      regras: comLimitePorFuncao(regrasPadraoParaMotor(), "limite_baixo", "Baixo", {
        maximoPorMes: 1, classificacao: "preferencia", podeUltrapassarPara: ["vaga_principal"],
      }),
    });
    const r1 = gerar(comPermissao.dados, comPermissao.pedido);
    expect(participacoes(r1, comPermissao.idPessoa("Pessoa 01"))).toBeGreaterThanOrEqual(2);
    expect(r1.flexibilizacoes.some((f) => f.codigo === "acima_do_limite" && f.dados.funcao === "Baixo")).toBe(true);
    // Não é violação obrigatória.
    const v1 = verificar(comResultado(comPermissao.dados, r1)).violacoes;
    expect(v1.some((v) => v.codigo === "limite_baixo")).toBe(false);

    const semPermissao = criarCenario({
      pessoas, datas: TRES_DOMINGOS,
      regras: comLimitePorFuncao(regrasPadraoParaMotor(), "limite_baixo", "Baixo", {
        maximoPorMes: 1, classificacao: "preferencia", podeUltrapassarPara: [],
      }),
    });
    expect(participacoes(gerar(semPermissao.dados, semPermissao.pedido), semPermissao.idPessoa("Pessoa 01"))).toBe(1);
  });

  it("(f) duas regras ativas para a mesma função são recusadas", () => {
    const regras = comLimitePorFuncao(
      comLimitePorFuncao(regrasPadraoParaMotor(), "limite_a", "Áudio"), "limite_b", "Áudio");
    expect(() => interpretarRegras(regras)).toThrow(ErroRegra);
  });

  it("(g) os parâmetros novos ausentes assumem os padrões da 005", () => {
    const antigas = regrasPadraoParaMotor(); // a regra do Vocal 3 não traz vaga_opcional nem pode_ultrapassar_para
    const params = interpretarRegras(antigas);
    expect(params.limitesPorFuncao).toHaveLength(1);
    const vocal3 = params.limitesPorFuncao[0];
    expect(vocal3).toMatchObject({
      codigo: "vocal3_complementar", funcao: "Vocal 3", maximoPorMes: 1, vagaOpcional: true, rigido: true, podeUltrapassarPara: [],
    });
    expect(vocal3.naoOcupaVagas).toEqual(["Ministro de Louvor", "Vocal 1", "Vocal 2"]);
  });

  it("em preferência, nao_ocupa_vagas é ignorado (só vale na classificação obrigatória)", () => {
    const regras = alterarRegra(regrasPadraoParaMotor(), "vocal3_complementar", { classificacao: "preferencia" });
    const vocal3 = interpretarRegras(regras).limitesPorFuncao[0];
    expect(vocal3.rigido).toBe(false);
    expect(vocal3.naoOcupaVagas).toEqual([]);
  });
});
