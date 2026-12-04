// Leitura do plano de consulta, das contagens da transação e das políticas com função por linha
// (feature 009; contrato de medições, itens 3 e 9). Sem banco: só texto e objetos de exemplo.
import { describe, expect, it } from "vitest";
import {
  lerContagemDeFuncoes,
  lerContagemDeTabelas,
  resumirPlano,
  separarBlocos,
  somaDeChamadas,
} from "../../../scripts/auditoria/lib/plano";
import { analisarPoliticas, chamadasDaExpressao, comFuncaoPorLinha, type Funcao } from "../../../scripts/auditoria/lib/politicas";

const FUNCOES: Record<string, Funcao> = {
  "public.eh_participante_de": { volatilidade: "s", definidor: true },
  "public.papel_aprovado_atual": { volatilidade: "s", definidor: true },
  "auth.uid": { volatilidade: "s", definidor: false },
};

describe("resumirPlano", () => {
  const plano = (no: object) => [{ Plan: no, "Planning Time": 0.4, "Execution Time": 2.5 }];

  it("soma as linhas lidas: devolvidas mais descartadas pelo filtro, vezes as voltas", () => {
    const resumo = resumirPlano(
      plano({
        "Node Type": "Nested Loop",
        Plans: [
          { "Node Type": "Seq Scan", "Relation Name": "escalas", "Actual Rows": 10, "Rows Removed by Filter": 90, "Actual Loops": 1 },
          { "Node Type": "Index Scan", "Relation Name": "vagas", "Actual Rows": 2, "Actual Loops": 10 },
        ],
      }),
    );
    expect(resumo.linhasLidas).toBe(100 + 20);
    expect(resumo.tempoMs).toBe(2.5);
    expect(resumo.planejamentoMs).toBe(0.4);
    expect(resumo.varreduras).toEqual(["escalas"]);
  });

  it("não conta duas vezes o Bitmap Index Scan: quem lê as linhas é o Bitmap Heap Scan", () => {
    const resumo = resumirPlano(
      plano({
        "Node Type": "Bitmap Heap Scan",
        "Relation Name": "perfis",
        "Actual Rows": 5,
        "Rows Removed by Index Recheck": 1,
        "Actual Loops": 1,
        Plans: [{ "Node Type": "Bitmap Index Scan", "Actual Rows": 6, "Actual Loops": 1 }],
      }),
    );
    expect(resumo.linhasLidas).toBe(6);
    expect(resumo.varreduras).toEqual([]);
  });

  it("recusa um plano sem tempo de execução (EXPLAIN sem ANALYZE)", () => {
    expect(() => resumirPlano([{ Plan: { "Node Type": "Seq Scan" } }])).toThrow(/ANALYZE/);
  });
});

describe("separarBlocos e contagens", () => {
  const saida = ["linha solta de set_config", "@@PLANO", "[ {", '"x": 1', "} ]", "@@TABELAS", "escalas|3|300|1|2", "perfis|0|0|4|4", "@@FUNCOES", "eh_participante_de|42"].join("\n");

  it("descarta o que vem antes do primeiro marcador e separa os blocos", () => {
    const blocos = separarBlocos(saida);
    expect(blocos.map((b) => b.nome)).toEqual(["PLANO", "TABELAS", "FUNCOES"]);
    expect(JSON.parse(blocos[0].texto)).toEqual([{ x: 1 }]);
  });

  it("lê as contagens por tabela e por função", () => {
    const blocos = separarBlocos(saida);
    expect(lerContagemDeTabelas(blocos[1].texto)).toEqual([
      { tabela: "escalas", varreduras: 3, linhasDasVarreduras: 300, porIndice: 1, linhasPorIndice: 2 },
      { tabela: "perfis", varreduras: 0, linhasDasVarreduras: 0, porIndice: 4, linhasPorIndice: 4 },
    ]);
    const funcoes = lerContagemDeFuncoes(blocos[2].texto);
    expect(funcoes).toEqual([{ funcao: "eh_participante_de", chamadas: 42 }]);
    expect(somaDeChamadas(funcoes)).toBe(42);
  });

  it("texto vazio não gera contagem", () => {
    expect(lerContagemDeTabelas("")).toEqual([]);
    expect(lerContagemDeFuncoes("\n")).toEqual([]);
  });
});

describe("chamadasDaExpressao", () => {
  it("função com coluna da linha roda por linha", () => {
    const [c] = chamadasDaExpressao("(eh_participante_de(ministerio_id) OR false)", FUNCOES);
    expect(c).toMatchObject({ funcao: "public.eh_participante_de", comArgumentos: true, embrulhada: false, porLinha: true, definidor: true });
  });

  it("(SELECT função()) é calculada uma vez por consulta", () => {
    const [c] = chamadasDaExpressao("(perfil_id = ( SELECT auth.uid() AS uid))", FUNCOES);
    expect(c).toMatchObject({ funcao: "auth.uid", comArgumentos: false, embrulhada: true, porLinha: false });
  });

  it("auth.uid() solta, sem SELECT, roda por linha", () => {
    const [c] = chamadasDaExpressao("(perfil_id = auth.uid())", FUNCOES);
    expect(c.porLinha).toBe(true);
  });

  it("ignora EXISTS, casts e funções que não são do projeto", () => {
    expect(chamadasDaExpressao("(EXISTS ( SELECT 1 FROM informativos i WHERE (i.id = x.id)))", FUNCOES)).toEqual([]);
    expect(chamadasDaExpressao("lower(nome) = 'a'", FUNCOES)).toEqual([]);
  });

  it("acha várias chamadas na mesma expressão", () => {
    const nomes = chamadasDaExpressao("(eh_participante_de(ministerio_id) OR (papel_aprovado_atual() = 'administrador'))", FUNCOES).map((c) => c.funcao);
    expect(nomes).toEqual(["public.eh_participante_de", "public.papel_aprovado_atual"]);
  });
});

describe("analisarPoliticas", () => {
  const base = { schemaname: "public", cmd: "SELECT", with_check: "" };
  const politicas = analisarPoliticas(
    [
      { ...base, tablename: "ministerios", policyname: "ativos", qual: "ativo" },
      { ...base, tablename: "ministerios", policyname: "admin", qual: "(papel_aprovado_atual() = 'administrador')" },
      { ...base, tablename: "perfis", policyname: "proprio", qual: "(id = ( SELECT auth.uid() AS uid))" },
    ],
    FUNCOES,
  );

  it("lista só as que têm chamada por linha", () => {
    expect(comFuncaoPorLinha(politicas).map((p) => p.policyname)).toEqual(["admin"]);
  });

  it("política sem função fica sem chamadas", () => {
    expect(politicas[0].chamadas).toEqual([]);
  });
});
