import { describe, expect, it } from "vitest";
import { aplicarAnotacoes } from "@/lib/biblia/anotacoes";
import { dentroDeLink, inserirReferencia, referenciaConfirmavel } from "@/lib/biblia/inclusao";
import { detectarReferencias } from "@/lib/biblia/referencias";
import type { ReferenciaPedida } from "@/lib/biblia/validacao";
import { CATALOGO_TESTE as C } from "../fixtures/biblia";

const id = () => "00000000-0000-4000-8000-000000000001";
const ref: ReferenciaPedida = { livro: "joao", trechos: [{ capitulo: 3, inicio: 16, fim: 18 }] };

describe("incluir referência ao escrever (FR-010/011)", () => {
  it("insere no cursor, devolve o cursor depois do rótulo e salva o alvo canônico", () => {
    const r = inserirReferencia({ texto: "Leia  hoje", selecaoInicio: 5, selecaoFim: 5, referencia: ref, anotacoes: [], catalogo: C, novoId: id });
    if (!r.ok) throw new Error(r.erro);
    expect(r.texto).toBe("Leia João 3.16-18 hoje");
    expect(r.cursor).toBe(5 + "João 3.16-18".length);
    expect(r.anotacoes).toEqual([expect.objectContaining({ tipo: "referencia", referencia: ref, texto_esperado: "João 3.16-18" })]);
    expect(aplicarAnotacoes(r.texto, r.anotacoes, C)).toHaveLength(1);
  });

  it("substitui a seleção", () => {
    const r = inserirReferencia({ texto: "Leia XXX hoje", selecaoInicio: 5, selecaoFim: 8, referencia: ref, anotacoes: [], catalogo: C, novoId: id });
    if (!r.ok) throw new Error(r.erro);
    expect(r.texto).toBe("Leia João 3.16-18 hoje");
  });

  it("o link vale mesmo depois de editar o rótulo (alvo explícito) e edição posterior desloca a anotação", () => {
    const r = inserirReferencia({ texto: "x", selecaoInicio: 1, selecaoFim: 1, referencia: ref, anotacoes: [], catalogo: C, novoId: id });
    if (!r.ok) throw new Error(r.erro);
    const depois = inserirReferencia({ texto: r.texto, selecaoInicio: 0, selecaoFim: 0, referencia: { livro: "isaias", trechos: [{ capitulo: 53 }] }, anotacoes: r.anotacoes, catalogo: C, novoId: () => "00000000-0000-4000-8000-000000000002" });
    if (!depois.ok) throw new Error(depois.erro);
    expect(aplicarAnotacoes(depois.texto, depois.anotacoes, C).map((s) => s.referencia.livro)).toEqual(["isaias", "joao"]);
  });

  it("referência inexistente ou intervalo invertido não confirma", () => {
    expect(referenciaConfirmavel(ref, C)).toBe(true);
    expect(referenciaConfirmavel({ livro: "joao", trechos: [{ capitulo: 99 }] }, C)).toBe(false);
    expect(referenciaConfirmavel({ livro: "joao", trechos: [{ capitulo: 3, inicio: 18, fim: 16 }] }, C)).toBe(false);
    expect(referenciaConfirmavel({ livro: "daniel", trechos: [{ capitulo: 1 }] }, C)).toBe(false);
    const r = inserirReferencia({ texto: "", selecaoInicio: 0, selecaoFim: 0, referencia: { livro: "joao", trechos: [{ capitulo: 99 }] }, anotacoes: [], catalogo: C });
    expect(r).toEqual({ ok: false, erro: "referencia_invalida" });
  });

  it("respeita o limite do campo e a seleção inválida", () => {
    expect(inserirReferencia({ texto: "", selecaoInicio: 0, selecaoFim: 0, referencia: ref, anotacoes: [], catalogo: C, limite: 5 })).toEqual({ ok: false, erro: "limite_do_campo" });
    expect(inserirReferencia({ texto: "ab", selecaoInicio: 3, selecaoFim: 3, referencia: ref, anotacoes: [], catalogo: C })).toEqual({ ok: false, erro: "selecao_invalida" });
  });

  it("não insere por dentro de URL nem de link existente", () => {
    const t = "veja https://exemplo.com/pagina e [texto](https://x.com/a) fim";
    expect(dentroDeLink(t, t.indexOf("exemplo") + 2, t.indexOf("exemplo") + 2)).toBe(true);
    expect(dentroDeLink(t, t.indexOf("texto") + 1, t.indexOf("texto") + 1)).toBe(true);
    expect(dentroDeLink(t, 0, 0)).toBe(false);
    expect(dentroDeLink(t, t.length, t.length)).toBe(false);
    const r = inserirReferencia({ texto: t, selecaoInicio: t.indexOf("exemplo") + 2, selecaoFim: t.indexOf("exemplo") + 2, referencia: ref, anotacoes: [], catalogo: C });
    expect(r).toEqual({ ok: false, erro: "dentro_de_link" });
  });

  it("o rótulo gerado também é reconhecido pelo parser (sem depender da anotação)", () => {
    const r = inserirReferencia({ texto: "", selecaoInicio: 0, selecaoFim: 0, referencia: ref, anotacoes: [], catalogo: C, novoId: id });
    if (!r.ok) throw new Error(r.erro);
    expect(detectarReferencias(r.texto, C)[0].referencia).toEqual(ref);
  });
});
