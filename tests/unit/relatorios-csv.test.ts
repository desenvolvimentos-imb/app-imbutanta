import { describe, expect, it } from "vitest";
import type { RelatorioSemNomes } from "@/lib/relatorios/consultas";
import { celula, montarCsv } from "@/lib/relatorios/csv";

const base: RelatorioSemNomes = {
  de: "2026-12-01",
  ate: "2026-12-31",
  escopoNome: "Ministério X (teste)",
  resumo: {
    escalas: { publicadas: 5, canceladas: 1, rascunho: 1 },
    vagas: { total: 9, preenchidas: 7, sem_pessoa: 2, percentual: 78 },
    respostas: { confirmadas: 4, pendentes: 1, recusadas: 1, confirmadas_pct: 67, pendentes_pct: 17, recusadas_pct: 17 },
    trocas: { feitos: 6, resolvidos: 1, em_aberto: 1, recusados: 2 },
    pessoas: { ativos: 5, pedidos_pendentes: 1, entradas: 1, saidas: 0 },
  },
  visaoGeral: null,
  pendencias: [{ escala_id: "e1", ministerio_id: "m", data: "2026-12-12", horario: "19:00:00", evento: "Culto de domingo", vagas_sem_pessoa: 1, respostas_pendentes: 1 }],
  disponibilidade: [{ consulta_id: "c1", titulo: "Consulta de janeiro", aberta: true, percentual_respondido: 40, faltam: 3 }],
  estudos: {
    estudos: [{ id: "s1", titulo: "Estudo X2", total: { suficiente: true, concluiram: 2, com_acesso: 6 } }],
    trilhas: [{ id: "t1", nome: "Trilha TX1", total: { suficiente: false } }],
    quizzes: [],
  },
};

describe("planilha dos relatórios", () => {
  it("começa com BOM, usa ; e traz os números com a fórmula", () => {
    const csv = montarCsv(base);
    expect(csv.startsWith("﻿")).toBe(true);
    expect(csv).toContain("Percentual preenchido;78%;vagas preenchidas ÷ vagas totais das escalas publicadas");
    expect(csv).toContain("Estudo X2;Estudo;2 de 6 concluíram");
    expect(csv).toContain("Trilha TX1;Trilha;poucas pessoas para exibir totais");
    expect(csv).toContain("Consulta de janeiro;Aberta;40%;3");
  });
  it("não tem título de equilíbrio nem nome de pessoa", () => {
    const csv = montarCsv(base);
    expect(csv.toLowerCase()).not.toContain("equilíbrio");
    expect(csv).not.toContain("Ator ");
  });
  it("sem base mostra 'Nada neste período', nunca 0%", () => {
    const csv = montarCsv({ ...base, resumo: { ...base.resumo!, vagas: { total: 0, preenchidas: 0, sem_pessoa: 0, percentual: null } } });
    expect(csv).toContain("Percentual preenchido;Nada neste período;");
  });
  it("visão geral: uma linha por ministério e o aviso de que não compara", () => {
    const csv = montarCsv({ ...base, resumo: null, visaoGeral: [{ ministerio_id: "m", nome: "Alfa", vagas_preenchidas: 3, vagas_total: 4, respostas_pendentes: 1, trocas_em_aberto: 0 }], escopoNome: "Todos os ministérios" });
    expect(csv).toContain("Alfa;3;4;1;0");
    expect(csv).toContain("não comparam o valor dos ministérios");
  });
  it("protege contra fórmula e escapa aspas e ;", () => {
    expect(celula("=SOMA(A1)")).toBe("'=SOMA(A1)");
    expect(celula("+1")).toBe("'+1");
    expect(celula('diz "oi"; tchau')).toBe('"diz ""oi""; tchau"');
    expect(celula(null)).toBe("");
    expect(celula(0)).toBe("0");
  });
});
