import { describe, expect, it } from "vitest";
import { categoriaDoAparelho } from "@/lib/historico/dispositivo";
import { falhouRegistro } from "@/lib/historico/erros";
import { agruparPorDia, fraseDaAtividade, rotuloDoDia } from "@/lib/historico/frase";
import { periodoDosUltimosDias, contarFiltros, lerCursor, lerFiltro, paraBusca } from "@/lib/historico/filtro";
import { celula, montarCsvDoHistorico } from "@/lib/historico/csv";
import type { LinhaDoHistorico } from "@/lib/historico/tipos";

const base: LinhaDoHistorico = {
  id: 1, criado_em: "2026-12-16T17:32:00+00:00", autor_id: "a", autor_tipo: "pessoa", autor_nome: "Pessoa 01", autor_papel: "administrador", area: "estudos", acao: "excluiu",
  tipo_item: "estudo", item_id: "x", nome_item: "Romanos 8", ministerio_id: null, ministerio_nome: null, alvo_nome: null, tem_alvo: false, alvo_excluido: false,
  resumo: null, mudancas: null, aparelho: null,
};

describe("categoria do aparelho (só a categoria, nunca o texto do navegador)", () => {
  it("separa celular, computador e desconhecido", () => {
    expect(categoriaDoAparelho("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148")).toBe("celular");
    expect(categoriaDoAparelho("Mozilla/5.0 (Linux; Android 14; Pixel 8) Mobile Safari")).toBe("celular");
    expect(categoriaDoAparelho("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Safari")).toBe("computador");
    expect(categoriaDoAparelho("Mozilla/5.0 (Windows NT 10.0; Win64; x64)")).toBe("computador");
    expect(categoriaDoAparelho("")).toBe("desconhecido");
    expect(categoriaDoAparelho(null)).toBe("desconhecido");
    expect(categoriaDoAparelho("curl/8.0")).toBe("desconhecido");
  });
});

describe("erros", () => {
  it("reconhece a recusa por falha de registro", () => {
    expect(falhouRegistro("historico_falhou")).toBe(true);
    expect(falhouRegistro("sem_permissao")).toBe(false);
    expect(falhouRegistro(undefined)).toBe(false);
  });
});

describe("frase da atividade", () => {
  it("escreve em português claro", () => {
    expect(fraseDaAtividade(base)).toBe("Pessoa 01 excluiu o estudo “Romanos 8”");
  });
  it("Sistema e conta excluída", () => {
    expect(fraseDaAtividade({ ...base, autor_tipo: "sistema", autor_nome: null, acao: "limpou" })).toBe("Sistema apagou os registros com mais de 24 meses");
    expect(fraseDaAtividade({ ...base, autor_tipo: "excluida", autor_nome: null })).toContain("Conta excluída excluiu");
  });
  it("resumo de lote", () => {
    const f = fraseDaAtividade({ ...base, area: "louvor", acao: "gerou", tipo_item: "geracao", nome_item: "dezembro", resumo: { vagas: 35 } });
    expect(f).toContain("gerou a geração de escalas");
    expect(f).toContain("35 vagas");
  });
  it("agrupa por dia de Brasília, com Hoje e Ontem", () => {
    const l2 = { ...base, id: 2, criado_em: "2026-12-15T12:00:00+00:00" };
    const g = agruparPorDia([base, l2], "2026-12-16");
    expect(g.map((x) => x.rotulo)).toEqual(["Hoje", "Ontem"]);
    expect(rotuloDoDia("2026-12-10", "2026-12-16")).toBe("10/12/2026");
  });
});

describe("filtros na barra de endereço", () => {
  it("lê só chaves válidas e ignora o resto", () => {
    const f = lerFiltro({ area: "estudos", acao: "inventada", autor: "nao-uuid", de: "2026-12-01", texto: " Romanos ", x: "1" });
    expect(f).toEqual({ area: "estudos", de: "2026-12-01", texto: "Romanos" });
  });
  it("vai e volta, e conta os filtros", () => {
    const f = lerFiltro({ area: "estudos", item_tipo: "estudo", item_id: "abc" });
    expect(contarFiltros(f)).toBe(2);
    expect(lerFiltro(new URLSearchParams(paraBusca(f)))).toEqual(f);
  });
  it("cursor inválido é ignorado", () => {
    expect(lerCursor({ depois: "lixo", depois_id: "3" })).toBeNull();
    expect(lerCursor({ depois: "2026-12-16T17:32:00+00:00", depois_id: "3" })).toEqual({ criado: "2026-12-16T17:32:00+00:00", id: 3 });
  });
});

describe("planilha do histórico", () => {
  it("protege contra fórmula e usa BOM e ponto e vírgula", () => {
    expect(celula("=1+1")).toBe("'=1+1");
    expect(celula('a;b')).toBe('"a;b"');
    const csv = montarCsvDoHistorico([{ ...base, autor_nome: "=cmd", mudancas: [{ campo: "telefone", oculto: true }, { campo: "titulo", antes: "A", depois: "B" }] }]);
    expect(csv.startsWith("﻿")).toBe(true);
    expect(csv).toContain("telefone: alterou");
    expect(csv).toContain("titulo: A → B");
    expect(csv).toContain("'=cmd");
  });
});

describe("atalhos de período", () => {
  it("os últimos 7 dias incluem hoje, no dia de Brasília", () => {
    expect(periodoDosUltimosDias(7, new Date("2026-12-16T12:00:00Z"))).toEqual({ de: "2026-12-10", ate: "2026-12-16" });
    expect(periodoDosUltimosDias(1, new Date("2026-12-16T01:00:00Z"))).toEqual({ de: "2026-12-15", ate: "2026-12-15" });
  });
});
