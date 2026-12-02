// T048 (006): o teste de regras roda a geração duas vezes, em memória, com os mesmos dados. Só dados fictícios.
import { describe, expect, it } from "vitest";
import { regrasPadraoParaMotor } from "@/lib/louvor/regras-padrao";
import { testarRegras } from "@/lib/louvor/teste-regras";
import { criarCenario } from "./fabrica";
import { alterarRegra, comLimitePorFuncao } from "./regras-variantes";

const DUAS_JA_NO_MES = [
  { data: "2026-11-01", vagas: [{ funcao: "Baixo", rotulo: "Baixo", pessoa: "Pessoa 01" as string | null }] },
  { data: "2026-11-02", vagas: [{ funcao: "Baixo", rotulo: "Baixo", pessoa: "Pessoa 01" as string | null }] },
];
const baixista = [{ nome: "Pessoa 01", sexo: "masculino" as const, aptidoes: ["Baixo"] }];
const rigido = () => alterarRegra(regrasPadraoParaMotor(), "limite_mensal", { classificacao: "obrigatoria" });

describe("testarRegras", () => {
  it("com a edição igual à vigente: sem diferenças", () => {
    const c = criarCenario({ pessoas: baixista, datas: ["2026-11-08"] });
    const r = testarRegras(c.dados, regrasPadraoParaMotor(), { consultaId: "consulta-1", datas: ["2026-11-08"] });
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.resultado.diferencas.semDiferencas).toBe(true);
  });

  it("um limite rígido faz uma vaga passar a ficar em aberto, e muda as participações", () => {
    const c = criarCenario({ pessoas: baixista, datas: ["2026-11-08"], escalasExistentes: DUAS_JA_NO_MES });
    const r = testarRegras(c.dados, rigido(), { consultaId: "consulta-1", datas: ["2026-11-08"] });
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    const d = r.resultado.diferencas;
    expect(d.vagasPassaramAFicarEmAberto).toEqual([{ data: "2026-11-08", vaga: "Baixo" }]);
    expect(d.vagasPassaramAPreencher).toEqual([]);
    expect(d.participacoes).toEqual([{ nome: "Pessoa 01", antes: 3, depois: 2 }]);
    expect(d.limitacoesNovas.some((l) => l.vaga === "Baixo")).toBe(true);
    expect(d.semDiferencas).toBe(false);
  });

  it("um limite maior faz a vaga passar a ser preenchida (o inverso)", () => {
    // A vigente é a rígida; a edição é a padrão (preferência)
    const c = criarCenario({ pessoas: baixista, datas: ["2026-11-08"], escalasExistentes: DUAS_JA_NO_MES, regras: rigido() });
    const r = testarRegras(c.dados, regrasPadraoParaMotor(), { consultaId: "consulta-1", datas: ["2026-11-08"] });
    expect(r.ok && r.resultado.diferencas.vagasPassaramAPreencher).toEqual([{ data: "2026-11-08", vaga: "Baixo" }]);
    expect(r.ok && r.resultado.diferencas.participacoes).toEqual([{ nome: "Pessoa 01", antes: 2, depois: 3 }]);
  });

  it("outra pessoa na mesma vaga também é uma diferença (não é 'sem diferenças')", () => {
    const c = criarCenario({
      pessoas: [
        { nome: "Pessoa 01", sexo: "masculino", aptidoes: ["Baixo"] },
        { nome: "Pessoa 02", sexo: "masculino", aptidoes: ["Baixo"] },
      ],
      datas: ["2026-11-08"],
      escalasExistentes: [{ data: "2026-11-01", vagas: [{ funcao: "Baixo", rotulo: "Baixo", pessoa: "Pessoa 01" }] }],
      // a edição tira o equilíbrio: ninguém passa a ter prioridade por ter menos participações
      regras: regrasPadraoParaMotor(),
    });
    const semEquilibrio = regrasPadraoParaMotor().filter((r) => r.codigo !== "equilibrio");
    const r = testarRegras(c.dados, semEquilibrio, { consultaId: "consulta-1", datas: ["2026-11-08"] });
    expect(r.ok).toBe(true);
    if (r.ok) {
      // Com o equilíbrio, a Pessoa 02 (menos participações) ocupa a vaga; sem ele, a ordem alfabética escolhe a 01.
      expect(r.resultado.diferencas.vagasComOutraPessoa).toEqual([{ data: "2026-11-08", vaga: "Baixo", antes: "Pessoa 02", depois: "Pessoa 01" }]);
      expect(r.resultado.diferencas.semDiferencas).toBe(false);
    }
  });

  it("os dois lados partem exatamente dos mesmos dados: a única diferença é o conjunto de regras", () => {
    const c = criarCenario({ pessoas: baixista, datas: ["2026-11-08"], escalasExistentes: DUAS_JA_NO_MES });
    const r = testarRegras(c.dados, regrasPadraoParaMotor(), { consultaId: "consulta-1", datas: ["2026-11-08"] });
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.resultado.vigente.escalas).toEqual(r.resultado.edicao.escalas);
      expect(r.resultado.vigente.relatorio).toEqual(r.resultado.edicao.relatorio);
    }
  });

  it("não altera a entrada e repete o mesmo resultado", () => {
    const c = criarCenario({ pessoas: baixista, datas: ["2026-11-08"], escalasExistentes: DUAS_JA_NO_MES });
    const antes = JSON.stringify(c.dados);
    const regras = comLimitePorFuncao(regrasPadraoParaMotor(), "limite_baixo", "Baixo", { maximoPorMes: 1 });
    const um = testarRegras(c.dados, regras, { consultaId: "consulta-1", datas: ["2026-11-08"] });
    const dois = testarRegras(c.dados, regras, { consultaId: "consulta-1", datas: ["2026-11-08"] });
    expect(JSON.stringify(c.dados)).toBe(antes);
    expect(JSON.stringify(um)).toBe(JSON.stringify(dois));
  });

  it("recusa datas de meses diferentes e datas fora da consulta, como a geração", () => {
    const c = criarCenario({ pessoas: baixista, datas: ["2026-11-08", "2026-12-06"] });
    const mistas = testarRegras(c.dados, regrasPadraoParaMotor(), { consultaId: "consulta-1", datas: ["2026-11-08", "2026-12-06"] });
    expect(mistas.ok).toBe(false);
    if (!mistas.ok) expect(mistas.erros.length).toBeGreaterThan(0);
    const fora = testarRegras(c.dados, regrasPadraoParaMotor(), { consultaId: "consulta-1", datas: ["2026-11-15"] });
    expect(fora.ok).toBe(false);
  });

  it("regras da edição mal formadas viram erro em português, não exceção", () => {
    const c = criarCenario({ pessoas: baixista, datas: ["2026-11-08"] });
    const semComposicao = regrasPadraoParaMotor().filter((r) => r.codigo !== "composicao_vocal");
    const r = testarRegras(c.dados, semComposicao, { consultaId: "consulta-1", datas: ["2026-11-08"] });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erros[0].mensagem).toMatch(/Regra obrigatória ausente/);
  });
});
