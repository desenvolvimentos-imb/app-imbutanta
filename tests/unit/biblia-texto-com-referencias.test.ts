import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TextoComReferencias } from "@/components/biblia/TextoComReferencias";
import { suprimirOcorrencia } from "@/lib/biblia/anotacoes";
import { enderecoDaReferencia, lerEndereco } from "@/lib/biblia/enderecos";
import { criarCatalogo } from "@/lib/biblia/catalogo";
import { detectarReferencias } from "@/lib/biblia/referencias";
import { CATALOGO_TESTE as C } from "../fixtures/biblia";

const html = (texto: string, extra: Record<string, unknown> = {}) =>
  renderToStaticMarkup(createElement("p", null, createElement(TextoComReferencias, { texto, catalogo: C, ...extra })));

describe("TextoComReferencias", () => {
  it("vira link para /biblia com os parâmetros canônicos", () => {
    const h = html("Leia Jo 3.16-18 hoje.", { versao: "teste-a" });
    expect(h).toContain('href="/biblia?versao=teste-a&amp;livro=joao&amp;capitulo=3&amp;versiculo=16&amp;ate=18"');
    expect(h).toContain(">Jo 3.16-18</a>");
    expect(h).toContain('aria-label="Abrir João 3.16-18"');
  });

  it("não executa HTML do texto (escapa) e sem catálogo publicado não cria link", () => {
    expect(html("<script>alert(1)</script> Jo 3.16")).not.toContain("<script>");
    expect(html("<b>x</b>")).toContain("&lt;b&gt;");
    const vazio = renderToStaticMarkup(createElement("p", null, createElement(TextoComReferencias, { texto: "Jo 3.16", catalogo: criarCatalogo([]) })));
    expect(vazio).toBe("<p>Jo 3.16</p>");
    expect(renderToStaticMarkup(createElement("p", null, createElement(TextoComReferencias, { texto: "Jo 3.16", catalogo: null })))).toBe("<p>Jo 3.16</p>");
  });

  it("texto suprimido vira texto comum", () => {
    const t = "Leia Jo 3.16 hoje.";
    const itens = suprimirOcorrencia(t, [], detectarReferencias(t, C)[0], () => "00000000-0000-4000-8000-000000000001");
    expect(html(t, { anotacoes: itens })).toBe("<p>Leia Jo 3.16 hoje.</p>");
  });

  it("preserva http e e-mail (sem link bíblico dentro do endereço)", () => {
    const h = html("https://exemplo.com/Jo e a@b.com");
    expect(h).not.toContain("<a ");
  });
});

describe("endereço de /biblia", () => {
  it("só devolve caminho interno e valida contra o catálogo", () => {
    expect(enderecoDaReferencia({ livro: "isaias", trechos: [{ capitulo: 53 }] })).toBe("/biblia?livro=isaias&capitulo=53");
    // Trecho citado: versículo único não leva `ate`; intervalo leva; capítulo inteiro não leva versículo (nada destacado).
    expect(enderecoDaReferencia({ livro: "joao", trechos: [{ capitulo: 3, inicio: 16 }] })).toBe("/biblia?livro=joao&capitulo=3&versiculo=16");
    expect(enderecoDaReferencia({ livro: "joao", trechos: [{ capitulo: 3, inicio: 16, fim: 16 }] })).toBe("/biblia?livro=joao&capitulo=3&versiculo=16");
    expect(enderecoDaReferencia({ livro: "joao", trechos: [{ capitulo: 3, inicio: 16, fim: 18 }] })).toBe("/biblia?livro=joao&capitulo=3&versiculo=16&ate=18");
    expect(lerEndereco({ livro: "joao", capitulo: "3", versiculo: "16", ate: "18", versao: "teste-a" }, C)).toEqual({ tipo: "alvo", alvo: { versao: "teste-a", livro: "joao", capitulo: 3, versiculo: 16, versiculoFim: 18 } });
    expect(lerEndereco({ livro: "joao", capitulo: "3", ate: "18" }, C).tipo).toBe("invalido");
    expect(lerEndereco({ livro: "joao", capitulo: "3", versiculo: "16", ate: "15" }, C).tipo).toBe("invalido");
    expect(lerEndereco({ livro: "joao", capitulo: "3", versiculo: "16", ate: "x" }, C).tipo).toBe("invalido");
    expect(lerEndereco({}, C)).toEqual({ tipo: "vazio" });
    expect(lerEndereco({ livro: "joao", capitulo: "3", versiculo: "16", versao: "teste-a" }, C)).toEqual({ tipo: "alvo", alvo: { versao: "teste-a", livro: "joao", capitulo: 3, versiculo: 16 } });
    expect(lerEndereco({ livro: "joao", capitulo: "3", versiculo: "16", versao: "teste-b" }, C).tipo).toBe("invalido");
    expect(lerEndereco({ livro: "joao", capitulo: "99" }, C).tipo).toBe("invalido");
    expect(lerEndereco({ livro: "joao", capitulo: "3x" }, C).tipo).toBe("invalido");
    expect(lerEndereco({ livro: "joao", capitulo: "3", versao: "https://x.com" }, C).tipo).toBe("invalido");
    expect(lerEndereco({ versao: "teste-a" }, C).tipo).toBe("invalido");
    expect(lerEndereco({ livro: ["joao", "mateus"], capitulo: "3" }, C).tipo).toBe("alvo");
  });
});
