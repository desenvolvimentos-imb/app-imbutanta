// T006 (006): a CLASSIFICAÇÃO (obrigatória × preferência) passa a valer nos limites de participações.
//  - limite mensal obrigatório = teto rígido; em preferência continua como na 005;
//  - restrição do mês de limite prevalece sobre a regra; limite por função obrigatório continua rígido.
// Só pessoas fictícias.
import { describe, expect, it } from "vitest";
import { montarConferencia } from "@/lib/louvor/conferencia";
import { gerar } from "@/lib/louvor/gerar";
import { regrasPadraoParaMotor } from "@/lib/louvor/regras-padrao";
import type { DadosLouvor, EscalaDoMes } from "@/lib/louvor/tipos";
import { verificar } from "@/lib/louvor/verificar";
import { criarCenario } from "./fabrica";
import { alterarRegra, regrasComAlteracao } from "./regras-variantes";

const DUAS_JA_NO_MES = [
  { data: "2026-11-01", vagas: [{ funcao: "Baixo", rotulo: "Baixo", pessoa: "Pessoa 01" as string | null }] },
  { data: "2026-11-02", vagas: [{ funcao: "Baixo", rotulo: "Baixo", pessoa: "Pessoa 01" as string | null }] },
];

const unicaBaixista = [{ nome: "Pessoa 01", sexo: "masculino" as const, aptidoes: ["Baixo"] }];

function comResultado(dados: DadosLouvor, resultado: ReturnType<typeof gerar>): DadosLouvor {
  const geradas: EscalaDoMes[] = resultado.escalas.map((e, i) => ({ id: `g${i}`, data: e.data, situacao: "rascunho", vagas: e.vagas }));
  return { ...dados, escalas: [...dados.escalas, ...geradas] };
}

describe("limite mensal por pessoa: obrigatório × preferência", () => {
  it("em PREFERÊNCIA (padrão) passa de duas para preencher a vaga principal, justificando", () => {
    const c = criarCenario({ pessoas: unicaBaixista, datas: ["2026-11-08"], escalasExistentes: DUAS_JA_NO_MES });
    const r = gerar(c.dados, c.pedido);
    expect(r.escalas[0].vagas.find((v) => v.rotulo === "Baixo")?.pessoaId).toBe(c.idPessoa("Pessoa 01"));
    expect(r.flexibilizacoes.some((f) => f.codigo === "acima_do_limite")).toBe(true);
  });

  it("OBRIGATÓRIO: é teto rígido, a vaga fica em aberto e a limitação explica", () => {
    const c = criarCenario({
      pessoas: unicaBaixista, datas: ["2026-11-08"], escalasExistentes: DUAS_JA_NO_MES,
      regras: regrasComAlteracao("limite_mensal", { classificacao: "obrigatoria" }),
    });
    const r = gerar(c.dados, c.pedido);
    expect(r.escalas[0].vagas.find((v) => v.rotulo === "Baixo")?.pessoaId).toBeNull();
    const limitacao = r.limitacoes.find((l) => l.vaga === "Baixo");
    expect(limitacao?.motivo).toMatch(/limite de participações/);
    expect(r.flexibilizacoes.some((f) => f.codigo === "acima_do_limite")).toBe(false);
    expect(verificar(comResultado(c.dados, r)).violacoes).toEqual([]);
  });

  it("OBRIGATÓRIO: a conferência acusa a ultrapassagem feita à mão como violação com o código da regra, sem 'acima do limite'", () => {
    const c = criarCenario({
      pessoas: unicaBaixista, datas: ["2026-11-08"],
      regras: regrasComAlteracao("limite_mensal", { classificacao: "obrigatoria" }),
      escalasExistentes: [...DUAS_JA_NO_MES, { data: "2026-11-08", vagas: [{ funcao: "Baixo", rotulo: "Baixo", pessoa: "Pessoa 01" }] }],
    });
    const v = verificar(c.dados);
    const violacao = v.violacoes.find((x) => x.codigo === "limite_mensal");
    expect(violacao).toMatchObject({ data: "2026-11-08", dados: { motivo: "acima_do_limite_rigido", participacao: 3, limite: 2 } });
    expect(v.flexibilizacoes.some((f) => f.codigo === "acima_do_limite")).toBe(false);
    const conferencia = montarConferencia(c.dados);
    expect(conferencia.situacao).toBe("com_pendencias");
    expect(conferencia.violacoes.find((i) => i.violacao.codigo === "limite_mensal")?.texto).toMatch(/3ª participação/);
  });

  it("PREFERÊNCIA: a conferência continua tratando como flexibilização, não como violação", () => {
    const c = criarCenario({
      pessoas: unicaBaixista, datas: ["2026-11-08"],
      escalasExistentes: [...DUAS_JA_NO_MES, { data: "2026-11-08", vagas: [{ funcao: "Baixo", rotulo: "Baixo", pessoa: "Pessoa 01" }] }],
    });
    const v = verificar(c.dados);
    expect(v.violacoes.some((x) => x.codigo === "limite_mensal")).toBe(false);
    expect(v.flexibilizacoes.some((f) => f.codigo === "acima_do_limite")).toBe(true);
  });

  it("a restrição do mês de limite prevalece sobre a regra rígida (preferido 3, máximo 4)", () => {
    const c = criarCenario({
      pessoas: unicaBaixista, datas: ["2026-11-08"], escalasExistentes: DUAS_JA_NO_MES,
      regras: regrasComAlteracao("limite_mensal", { classificacao: "obrigatoria" }),
      restricoes: [{ tipo: "limite_participacoes", pessoa: "Pessoa 01", limitePreferido: 3, limiteMaximo: 4 }],
    });
    const r = gerar(c.dados, c.pedido);
    expect(r.escalas[0].vagas.find((v) => v.rotulo === "Baixo")?.pessoaId).toBe(c.idPessoa("Pessoa 01"));
    expect(verificar(comResultado(c.dados, r)).violacoes.filter((v) => v.codigo === "limite_mensal")).toEqual([]);
  });
});

describe("limite por função: obrigatório continua rígido", () => {
  it("o Vocal 3 padrão (obrigatória) nunca passa de uma vez por mês", () => {
    const c = criarCenario({
      pessoas: [{ nome: "Pessoa 01", sexo: "feminino", aptidoes: ["Vocal 3"] }],
      datas: ["2026-11-08", "2026-11-15"],
    });
    const r = gerar(c.dados, c.pedido);
    expect(r.escalas.filter((e) => e.vagas.some((v) => v.pessoaId === c.idPessoa("Pessoa 01")))).toHaveLength(1);
  });

  it("passar o Vocal 3 para preferência não a torna violação quando ela passa de uma vez", () => {
    const regras = alterarRegra(regrasPadraoParaMotor(), "vocal3_complementar", {
      classificacao: "preferencia", parametros: { pode_ultrapassar_para: ["vaga_principal", "audio_minimo"] },
    });
    const c = criarCenario({
      pessoas: [{ nome: "Pessoa 01", sexo: "feminino", aptidoes: ["Áudio", "Vocal 3"] }],
      datas: ["2026-11-08", "2026-11-15"], regras,
      escalasExistentes: [
        { data: "2026-11-08", vagas: [{ funcao: "Vocal 3", rotulo: "Vocal 3", pessoa: "Pessoa 01" }] },
        { data: "2026-11-15", vagas: [{ funcao: "Vocal 3", rotulo: "Vocal 3", pessoa: "Pessoa 01" }] },
      ],
    });
    const v = verificar(c.dados);
    expect(v.violacoes.some((x) => x.codigo === "vocal3_complementar")).toBe(false);
    expect(v.flexibilizacoes.some((f) => f.codigo === "acima_do_limite" && f.dados.funcao === "Vocal 3")).toBe(true);
  });
});
