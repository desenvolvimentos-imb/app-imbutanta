// T072: ação de servidor que carrega UM capítulo para a janela de consulta. Só dados fictícios; `lerCapitulo` é simulado.
import { beforeEach, describe, expect, it, vi } from "vitest";

const lerCapitulo = vi.fn();
vi.mock("@/lib/biblia/capitulo-servidor", () => ({ lerCapitulo: (...a: unknown[]) => lerCapitulo(...a) }));
import { readFileSync } from "node:fs";
import { carregarCapituloDaBiblia } from "@/app/actions/biblia-capitulo";

const ok = { ok: true, capitulo: { versao: "teste-a", revisao: "r1", livro: "livro-a", capitulo: 2, atribuicao: "Atrib. fictícia", unidades: [{ numero: 1, texto: "Texto fictício um." }] } };

beforeEach(() => lerCapitulo.mockReset());

describe("carregarCapituloDaBiblia (T072)", () => {
  it("devolve só o capítulo pedido (um por chamada), sem a atribuição, e repassa os três parâmetros", async () => {
    lerCapitulo.mockResolvedValue(ok);
    const r = await carregarCapituloDaBiblia("teste-a", "livro-a", 2);
    expect(r).toEqual({ versao: "teste-a", revisao: "r1", livro: "livro-a", capitulo: 2, unidades: [{ numero: 1, texto: "Texto fictício um." }] });
    expect(lerCapitulo).toHaveBeenCalledExactlyOnceWith("teste-a", "livro-a", 2);
  });
  it.each(["nao_autenticado", "referencia_invalida", "versao_indisponivel", "falha"])("erro %s vira null (anônimo e inexistente não recebem nada)", async (erro) => {
    lerCapitulo.mockResolvedValue({ ok: false, erro });
    expect(await carregarCapituloDaBiblia("teste-a", "livro-a", 1)).toBeNull();
  });
  it("entrada inválida nem chega ao banco", async () => {
    for (const [v, l, c] of [["Ruim!", "livro-a", 1], ["teste-a", "../x", 1], ["teste-a", "livro-a", 0], ["teste-a", "livro-a", 1.5], ["teste-a", "livro-a", 1000]] as const)
      expect(await carregarCapituloDaBiblia(v, l, c)).toBeNull();
    expect(lerCapitulo).not.toHaveBeenCalled();
  });
  it("não usa cache nem lista: é ação de servidor e chama só lerCapitulo", () => {
    const f = readFileSync("src/app/actions/biblia-capitulo.ts", "utf8");
    expect(f.startsWith('"use server"')).toBe(true);
    expect(f).not.toMatch(/unstable_cache|use cache|revalidate|from\("biblia_versiculos"\)/);
  });
});

describe("T070: visitante não recebe link nem texto da Bíblia", () => {
  it("o aviso público (anônimo) mostra a referência como texto comum, sem link para a leitura", async () => {
    const { createElement } = await import("react");
    const { renderToStaticMarkup } = await import("react-dom/server");
    const { LeituraAvisoPublico } = await import("@/components/LeituraAvisoPublico");
    const aviso = { id: "a1", titulo: "Estudo de Jo 3:16", texto: "Leiam Jo 3:16 hoje.", publicado_em: "2026-12-01T10:00:00Z", editado_em: null, imagem_alt: null, imagem_versao: null };
    const h = renderToStaticMarkup(createElement(LeituraAvisoPublico, { aviso }));
    expect(h).toContain("Jo 3:16");
    expect(h).not.toContain("data-referencia-biblica");
    expect(h).not.toContain("/biblia");
  });
  it("a ação é compatível com o carregador da janela (CarregarCapitulo)", async () => {
    const { carregarCapituloDaBiblia: acao } = await import("@/app/actions/biblia-capitulo");
    const f: import("@/components/biblia/JanelaReferencia").CarregarCapitulo = acao;
    expect(typeof f).toBe("function");
  });
});
