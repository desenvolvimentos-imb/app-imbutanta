import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { LeitorBiblia } from "@/components/biblia/LeitorBiblia";
import { criarCatalogo } from "@/lib/biblia/catalogo";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {}, replace: () => {} }) }));

// Fixtures fictícias e originais: identidade `teste-*`, nunca texto bíblico real.
const catalogo = criarCatalogo([
  {
    versao: "teste-a",
    livros: [
      {
        livro: "joao",
        capitulos: [
          { capitulo: 1, numeros: [1, 2, 4] },
          { capitulo: 2, numeros: [1] },
        ],
      },
      { livro: "rute", capitulos: [{ capitulo: 1, numeros: [1] }] },
    ],
  },
  {
    versao: "teste-b",
    livros: [{ livro: "rute", capitulos: [{ capitulo: 1, numeros: [1] }] }],
  },
]);
const versoes = [
  {
    id: "teste-a",
    nome: "Teste A",
    atribuicao: "Crédito fictício da versão A.",
  },
  {
    id: "teste-b",
    nome: "Teste B",
    atribuicao: "Crédito fictício da versão B.",
  },
];
const unidades = [
  { numero: 1, texto: "Texto fictício criado para testar a leitura." },
  { numero: 2, texto: "Outra frase inventada para o teste." },
  { numero: 4, segmento: "a", texto: "Trecho com lacuna e segmento." },
];
const html = (extra: Record<string, unknown> = {}) =>
  renderToStaticMarkup(
    createElement(LeitorBiblia, {
      versoes,
      catalogo,
      versao: "teste-a",
      livro: "joao",
      capitulo: 1,
      unidades,
      ...extra,
    }),
  );

describe("LeitorBiblia (T020)", () => {
  it("mostra versículos numerados na ordem, com segmento e lacuna preservados", () => {
    const h = html();
    expect(h).toContain("João 1");
    expect(h.indexOf(">1</sup>")).toBeLessThan(h.indexOf(">2</sup>"));
    expect(h).toContain(">4a</sup>");
    expect(h).not.toContain(">3</sup>");
  });
  it("mostra a atribuição só da versão atual", () => {
    const h = html();
    expect(h).toContain("Crédito fictício da versão A.");
    expect(h).not.toContain("Crédito fictício da versão B.");
  });
  it("capítulos e livros vêm da estrutura da versão; navega entre capítulos", () => {
    const h = html();
    expect(h).toContain("/biblia?versao=teste-a&amp;livro=joao&amp;capitulo=2");
    expect(h).toContain("Próximo capítulo");
    expect(h).not.toContain("Capítulo anterior");
    expect(h).toContain('value="rute"');
  });
  it("trocar de versão cai num livro que ela tem", () => {
    expect(html()).toContain("/biblia?versao=teste-b&amp;livro=rute&amp;capitulo=1");
  });
  it("destaca o versículo em foco", () => {
    expect(html({ versiculoEmFoco: 2 })).toMatch(/id="v2"[^>]*data-em-foco="true"/);
  });
  it("destaca só o intervalo citado e nada quando a referência é o capítulo inteiro", () => {
    const h = html({ versiculoEmFoco: 1, versiculoFimEmFoco: 2 });
    expect(h.match(/data-em-foco="true"/g)).toHaveLength(2);
    expect(h).toMatch(/id="v4a"(?![^>]*data-em-foco)/);
    expect(html()).not.toContain("data-em-foco");
  });
  it("capítulo sem texto avisa em vez de ficar em branco", () => {
    expect(html({ unidades: null })).toContain("Não foi possível carregar este capítulo");
  });
});

describe("escolha do livro (PR 1 da Bíblia)", () => {
  it("o seletor de livro navega ao escolher (cada opção leva ao capítulo 1) e não há botão 'Ir para o livro'", () => {
    const html = renderToStaticMarkup(
      createElement(LeitorBiblia, { versoes, catalogo, versao: "teste-a", livro: "joao", capitulo: 2, unidades }),
    );
    expect(html).toContain('value="/biblia?versao=teste-a&amp;livro=rute&amp;capitulo=1"');
    expect(html).toContain('value="/biblia?versao=teste-a&amp;livro=joao&amp;capitulo=1"');
    expect(html).not.toContain("Ir para o livro");
  });
});
