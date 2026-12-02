// T013: validação dos parâmetros das regras, parâmetros tipados do motor e texto em português.
import { describe, expect, it } from "vitest";
import { descreverRegra, ErroRegra, interpretarRegras, lerRegra } from "@/lib/louvor/regras";
import { REGRAS_PADRAO_LOUVOR, regrasPadraoParaMotor } from "@/lib/louvor/regras-padrao";
import type { Regra } from "@/lib/louvor/tipos";

describe("regras padrão do Louvor", () => {
  it("são 12, 6 obrigatórias e 6 de preferência, com códigos únicos", () => {
    expect(REGRAS_PADRAO_LOUVOR).toHaveLength(12);
    expect(REGRAS_PADRAO_LOUVOR.filter((r) => r.classificacao === "obrigatoria")).toHaveLength(6);
    expect(new Set(REGRAS_PADRAO_LOUVOR.map((r) => r.codigo)).size).toBe(12);
  });

  it("todas são válidas e têm texto em português", () => {
    for (const regra of regrasPadraoParaMotor()) {
      expect(() => lerRegra(regra)).not.toThrow();
      expect(descreverRegra(regra).length).toBeGreaterThan(20);
    }
  });

  it("o texto menciona o parâmetro real (duas participações, dois vocais femininos e um masculino)", () => {
    const texto = (codigo: string) => descreverRegra(regrasPadraoParaMotor().find((r) => r.codigo === codigo)!);
    expect(texto("limite_mensal")).toContain("duas participações");
    expect(texto("composicao_vocal")).toContain("dois vocais femininos");
    expect(texto("composicao_vocal")).toContain("um masculino");
    expect(texto("vocal3_complementar")).toContain("no máximo uma vez por mês");
    expect(texto("ordem_de_conflito")).toContain("regras obrigatórias");
  });

  it("o texto muda quando o parâmetro muda", () => {
    const regra = regrasPadraoParaMotor().find((r) => r.codigo === "limite_mensal")!;
    const tres: Regra = { ...regra, parametros: { ...regra.parametros, preferido: 3 } };
    expect(descreverRegra(tres)).toContain("três participações");
  });

  it("não traz nenhum nome de pessoa nos parâmetros (só números, funções e listas)", () => {
    const json = JSON.stringify(REGRAS_PADRAO_LOUVOR.map((r) => r.parametros));
    expect(json).not.toMatch(/@|perfil_id|pessoa_id|[0-9a-f]{8}-[0-9a-f]{4}-/i);
  });
});

describe("validação dos parâmetros", () => {
  const base = regrasPadraoParaMotor();

  it("recusa parâmetro inválido", () => {
    const limite = base.find((r) => r.codigo === "limite_mensal")!;
    expect(() => lerRegra({ ...limite, parametros: { escopo: "pessoa", preferido: -1, pode_ultrapassar_para: [] } })).toThrow(ErroRegra);
    expect(() => lerRegra({ ...limite, parametros: { escopo: "pessoa", preferido: "dois" } })).toThrow(ErroRegra);
  });

  it("recusa tipo desconhecido e regra sem classificação", () => {
    expect(() => lerRegra({ codigo: "x1", tipo: "inventado", classificacao: "obrigatoria", parametros: {} })).toThrow(ErroRegra);
    expect(() => lerRegra({ codigo: "x1", tipo: "elegibilidade", parametros: {} })).toThrow(ErroRegra);
  });

  it("recusa parâmetro desconhecido (erro de digitação)", () => {
    const eleg = base.find((r) => r.codigo === "elegibilidade")!;
    expect(() => lerRegra({ ...eleg, parametros: { ...eleg.parametros, extra: 1 } })).toThrow(ErroRegra);
  });

  it("recusa a ordem de conflito que não começa pelas obrigatórias", () => {
    const ordem = base.find((r) => r.codigo === "ordem_de_conflito")!;
    expect(() => lerRegra({ ...ordem, parametros: { variante: "ordem_de_conflito", ordem: ["vagas_principais"] } })).toThrow(ErroRegra);
  });
});

describe("interpretarRegras (parâmetros tipados do motor)", () => {
  it("lê os valores das regras padrão", () => {
    const p = interpretarRegras(regrasPadraoParaMotor());
    expect(p.composicao).toEqual({ vagas: ["Ministro de Louvor", "Vocal 1", "Vocal 2"], feminino: 2, masculino: 1, funcaoExcluida: "Vocal 3" });
    expect(p.limitesPorFuncao).toEqual([{
      codigo: "vocal3_complementar", funcao: "Vocal 3", maximoPorMes: 1, naoOcupaVagas: ["Ministro de Louvor", "Vocal 1", "Vocal 2"],
      vagaOpcional: true, rigido: true, podeUltrapassarPara: [],
    }]);
    expect(p.limiteMensal).toMatchObject({ codigo: "limite_mensal", preferido: 2, rigido: false });
    expect(p.umaFuncaoPorCulto.maximoVagas).toBe(1);
    expect(p.audio).toMatchObject({ funcao: "Áudio", desejado: 2, minimo: 1 });
    expect(p.afinidadeFamiliar).toBe(true);
    expect(p.ordem).toEqual(["vagas_principais", "audio_minimo", "limite_e_equilibrio", "audio_segunda_vaga", "afinidade_familiar"]);
  });

  it("muda o limite sem tocar no código: o parâmetro vem dos dados", () => {
    const regras = regrasPadraoParaMotor().map((r) =>
      r.codigo === "limite_mensal" ? { ...r, parametros: { ...r.parametros, preferido: 3 } } : r);
    expect(interpretarRegras(regras).limiteMensal?.preferido).toBe(3);
  });

  it("preferência ausente fica desligada (null/false)", () => {
    const regras = regrasPadraoParaMotor().filter((r) => r.codigo !== "afinidade_familiar" && r.codigo !== "limite_mensal");
    const p = interpretarRegras(regras);
    expect(p.afinidadeFamiliar).toBe(false);
    expect(p.limiteMensal).toBeNull();
  });

  it("recusa gerar sem uma regra obrigatória", () => {
    const sem = (codigo: string) => regrasPadraoParaMotor().filter((r) => r.codigo !== codigo);
    expect(() => interpretarRegras(sem("composicao_vocal"))).toThrow(/composição vocal/);
    expect(() => interpretarRegras(sem("elegibilidade"))).toThrow(ErroRegra);
    expect(() => interpretarRegras(sem("uma_funcao_por_culto"))).toThrow(ErroRegra);
    expect(() => interpretarRegras(sem("dependencia_pessoas"))).toThrow(ErroRegra);
  });
});
