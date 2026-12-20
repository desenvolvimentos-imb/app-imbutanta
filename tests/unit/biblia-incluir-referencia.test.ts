import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { capitulosDisponiveis, IncluirReferencia, livrosDisponiveis, montarReferencia, versiculosDisponiveis } from "@/components/biblia/IncluirReferencia";
import { CATALOGO_TESTE as C } from "../fixtures/biblia";

const html = (extra: Record<string, unknown> = {}) =>
  renderToStaticMarkup(createElement(IncluirReferencia, { catalogo: C, texto: "", selecaoInicio: 0, selecaoFim: 0, anotacoes: [], aoInserir: () => {}, ...extra }));

describe("IncluirReferencia (T034)", () => {
  it("fechado: só o botão, sem texto bíblico, com estado para leitor de tela", () => {
    const h = html({ nomeDoCampo: "Corpo do aviso" });
    expect(h).toContain("Incluir referência");
    expect(h).toContain('aria-expanded="false"');
    expect(h).toContain('aria-label="Incluir referência em Corpo do aviso"');
    expect(h).not.toContain("<select");
  });

  it("aberto: selects rotulados (livro, capítulo, versículos) e botões Inserir/Cancelar", () => {
    const h = html({ abertoInicial: true });
    expect(h).toContain('aria-expanded="true"');
    for (const r of ["Livro", "Capítulo", "Do versículo", "Até o versículo", "Inserir", "Cancelar"]) expect(h).toContain(r);
    expect((h.match(/<label /g) ?? []).length).toBe(4);
    expect((h.match(/<select/g) ?? []).length).toBe(4);
    // Inserir começa desativado (nada escolhido); só livros do catálogo.
    expect(h).toMatch(/<button[^>]*disabled=""[^>]*>Inserir/);
    expect(h).toContain("João");
    expect(h).not.toContain("Daniel");
  });

  it("desativado desativa o botão", () => {
    expect(html({ desativado: true })).toMatch(/<button[^>]*disabled=""/);
  });

  it("opções vêm do catálogo (união das versões, em ordem)", () => {
    expect(livrosDisponiveis(C).map((l) => l.id)).toContain("joao");
    expect(livrosDisponiveis(C).map((l) => l.id)).not.toContain("daniel");
    expect(capitulosDisponiveis(C, "joao")).toEqual([1, 3]);
    expect(capitulosDisponiveis(C, "daniel")).toEqual([]);
    expect(versiculosDisponiveis(C, "joao", 3)).toContain(16);
    expect(versiculosDisponiveis(C, "joao", 99)).toEqual([]);
  });

  it("monta a referência: capítulo inteiro, versículo único e intervalo", () => {
    expect(montarReferencia("", 3, null, null)).toBeNull();
    expect(montarReferencia("joao", null, null, null)).toBeNull();
    expect(montarReferencia("isaias", 53, null, null)).toEqual({ livro: "isaias", trechos: [{ capitulo: 53 }] });
    expect(montarReferencia("joao", 3, 16, null)).toEqual({ livro: "joao", trechos: [{ capitulo: 3, inicio: 16 }] });
    expect(montarReferencia("joao", 3, 16, 16)).toEqual({ livro: "joao", trechos: [{ capitulo: 3, inicio: 16 }] });
    expect(montarReferencia("joao", 3, 16, 18)).toEqual({ livro: "joao", trechos: [{ capitulo: 3, inicio: 16, fim: 18 }] });
  });
});
