import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: () => {} }) }));

import { ConteudoDaJanela, JanelaReferencia, type CapituloCarregado } from "@/components/biblia/JanelaReferencia";
import { criarCatalogo } from "@/lib/biblia/catalogo";
import { CATALOGO_TESTE, ESTRUTURA_TESTE_A, ESTRUTURA_TESTE_B, capituloFicticio } from "../fixtures/biblia";
import type { ReferenciaPedida } from "@/lib/biblia/validacao";

const versoes = [
  { id: "teste-a", nome: "Teste A", atribuicao: "Atribuição fictícia A." },
  { id: "teste-b", nome: "Teste B", atribuicao: "Atribuição fictícia B." },
];
const ref = (livro: string, ...trechos: ReferenciaPedida["trechos"]): ReferenciaPedida => ({ livro, trechos });
const cap = (e: typeof ESTRUTURA_TESTE_A, livro: string, c: number): CapituloCarregado => capituloFicticio(e, livro, c)!;

const html = (referencia: ReferenciaPedida, versao: string, capitulos: Record<string, CapituloCarregado> = {}, catalogo = CATALOGO_TESTE) =>
  renderToStaticMarkup(createElement(ConteudoDaJanela, { referencia, catalogo, versoes, versao, aoTrocarVersao: () => {}, capitulos }));

describe("JanelaReferencia — conteúdo", () => {
  it("mostra só os versículos pedidos, numerados, com atribuição e link para a leitura", () => {
    const r = ref("joao", { capitulo: 3, inicio: 17, fim: 18 });
    const saida = html(r, "teste-a", { "teste-a|joao|3": cap(ESTRUTURA_TESTE_A, "joao", 3) });
    expect(saida).toContain("joao 3.17 ");
    expect(saida).not.toContain("joao 3.16 ");
    expect(saida).toContain("joao 3.18 ");
    expect(saida).toContain("Atribuição fictícia A.");
    expect(saida).toContain('href="/biblia?versao=teste-a&amp;livro=joao&amp;capitulo=3&amp;versiculo=17&amp;ate=18"');
    expect(saida).toContain("Abrir na Bíblia");
  });

  it("oferece troca de versão só entre as que têm algo e marca a atual", () => {
    const saida = html(ref("joao", { capitulo: 3, inicio: 1 }), "teste-a");
    expect(saida).toContain('aria-pressed="true"');
    expect(saida).toContain("Teste B");
    // Salmos 23 só existe em teste-a: sem opção de troca.
    expect(html(ref("salmos", { capitulo: 23, inicio: 1 }), "teste-a")).not.toContain("<nav");
  });

  it("informa o que falta na versão sem trocar o versículo (FR-026)", () => {
    const saida = html(ref("joao", { capitulo: 3, inicio: 15, fim: 17 }), "teste-b", { "teste-b|joao|3": cap(ESTRUTURA_TESTE_B, "joao", 3) });
    expect(saida).toContain("data-faltam");
    expect(saida).toContain("o versículo 16");
    expect(saida).not.toContain("joao 3.16 ");
  });

  it("mostra estado acessível ao carregar e ao falhar", () => {
    const r = ref("joao", { capitulo: 3, inicio: 1 });
    expect(html(r, "teste-a")).toContain("Carregando o texto");
    const erro = html(r, "teste-a", { "teste-a|joao|3": "erro" });
    expect(erro).toContain('role="status"');
    expect(erro).toContain("Não foi possível carregar");
    expect(erro).toContain("Tentar novamente");
  });

  it("separa vários trechos", () => {
    const r = ref("romanos", { capitulo: 8, inicio: 1, fim: 2 }, { capitulo: 12, inicio: 1 });
    const saida = html(r, "teste-a", { "teste-a|romanos|8": cap(ESTRUTURA_TESTE_A, "romanos", 8), "teste-a|romanos|12": cap(ESTRUTURA_TESTE_A, "romanos", 12) });
    expect(saida.match(/data-trecho/g)).toHaveLength(2);
    expect(saida).toContain("romanos 12.1 ");
  });

  it("sem catálogo ou versões (produção hoje) avisa sem texto nem link", () => {
    const vazio = html(ref("joao", { capitulo: 3, inicio: 16 }), "", {}, criarCatalogo([]));
    expect(vazio).toContain("Nenhuma versão");
    expect(vazio).not.toContain("Abrir na Bíblia");
    expect(renderToStaticMarkup(createElement(ConteudoDaJanela, { referencia: ref("joao", { capitulo: 3 }), catalogo: null, versoes: [], versao: "", aoTrocarVersao: () => {}, capitulos: {} }))).toContain("Nenhuma versão");
  });

  it("a janela é um dialog nomeado pela referência e fechada fica sem conteúdo", () => {
    const props = { catalogo: CATALOGO_TESTE, versoes, carregarCapitulo: async () => null, aoFechar: () => {} };
    const fechada = renderToStaticMarkup(createElement(JanelaReferencia, { ...props, referencia: null }));
    expect(fechada).toContain("<dialog");
    expect(fechada).not.toContain("Abrir na Bíblia");
    const aberta = renderToStaticMarkup(createElement(JanelaReferencia, { ...props, referencia: ref("joao", { capitulo: 3, inicio: 16 }) }));
    expect(aberta).toContain('aria-label="João 3.16"');
  });
});

describe("JanelaReferencia — usar como padrão (T049)", () => {
  const comPessoal = (versao: string, pessoal?: { pessoaId: string; versaoPadrao: string }, r = ref("joao", { capitulo: 3, inicio: 1 })) =>
    renderToStaticMarkup(createElement(ConteudoDaJanela, { referencia: r, catalogo: CATALOGO_TESTE, versoes, versao, aoTrocarVersao: () => {}, capitulos: {}, pessoal }));

  it("com aceite e duas versões, oferece 'Usar como padrão' na versão que não é a padrão", () => {
    const saida = comPessoal("teste-b", { pessoaId: "p1", versaoPadrao: "teste-a" });
    expect(saida).toContain('data-testid="versao-padrao"');
    expect(saida).toContain("Usar como padrão");
  });

  it("na versão que já é a padrão, só informa", () => {
    const saida = comPessoal("teste-a", { pessoaId: "p1", versaoPadrao: "teste-a" });
    expect(saida).toContain("Teste A é a sua versão padrão.");
    expect(saida).not.toContain("Usar como padrão");
  });

  it("sem aceite (sem contexto pessoal) ou com uma só versão, não oferece nada", () => {
    expect(comPessoal("teste-b")).not.toContain("versao-padrao");
    // Salmos 23 só existe em teste-a: sem troca, sem ação.
    expect(comPessoal("teste-a", { pessoaId: "p1", versaoPadrao: "teste-b" }, ref("salmos", { capitulo: 23, inicio: 1 }))).not.toContain("versao-padrao");
  });
});
