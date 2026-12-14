// Lista de seleção dos filtros (028, ADR 0038): a opção atual vira o valor do <select> e a variante local não mistura `href` com
// `aoMudar`. Renderização estática; o roteador do Next é trocado por um de mentira (não há aplicação montada nos unitários).
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {}, replace: () => {} }) }));

import { SeletorDeFiltro } from "@/components/base/SeletorDeFiltro";

const POR_ENDERECO = [
  { rotulo: "Todos", href: "/avisos", atual: false },
  { rotulo: "Louvor", href: "/avisos?ministerio=1", atual: true },
  { rotulo: "Mídia", href: "/avisos?ministerio=2", atual: false },
];

/** As opções do HTML como [valor, marcada]. */
function opcoesDe(html: string) {
  return [...html.matchAll(/<option\b([^>]*)>([^<]*)<\/option>/g)].map((m) => ({
    valor: /value="([^"]*)"/.exec(m[1])?.[1],
    rotulo: m[2],
    marcada: /\bselected\b/.test(m[1]),
  }));
}

describe("SeletorDeFiltro por endereço", () => {
  const html = renderToStaticMarkup(
    createElement(SeletorDeFiltro, { rotulo: "Ministério", nomeAcessivel: "Filtrar avisos por ministério", opcoes: POR_ENDERECO }),
  );

  it("é um único <select> nativo com o rótulo visível ligado ao campo", () => {
    expect(html.match(/<select\b/g)).toHaveLength(1);
    const id = /<select[^>]*\bid="([^"]+)"/.exec(html)?.[1];
    expect(id).toBeTruthy();
    expect(html).toContain(`for="${id}"`);
    expect(html).toContain("Ministério</label>");
    expect(html).toContain('aria-label="Filtrar avisos por ministério"');
  });
  it("a opção atual vira o valor escolhido; o valor de cada opção é o seu endereço", () => {
    const opcoes = opcoesDe(html);
    expect(opcoes.map((o) => o.valor)).toEqual(POR_ENDERECO.map((o) => o.href));
    expect(opcoes.filter((o) => o.marcada).map((o) => o.rotulo)).toEqual(["Louvor"]);
  });
  it("sem opção atual, a primeira fica escolhida", () => {
    const sem = POR_ENDERECO.map((o) => ({ ...o, atual: false }));
    const opcoes = opcoesDe(renderToStaticMarkup(createElement(SeletorDeFiltro, { rotulo: "Ministério", opcoes: sem })));
    expect(opcoes.filter((o) => o.marcada).map((o) => o.rotulo)).toEqual(["Todos"]);
  });
});

describe("SeletorDeFiltro local", () => {
  const OPCOES = [
    { valor: "todos", rotulo: "Todos" },
    { valor: "lider", rotulo: "Líderes" },
    { valor: "membro", rotulo: "Membros" },
  ];
  it("o valor da tela vira a opção escolhida", () => {
    const html = renderToStaticMarkup(
      createElement(SeletorDeFiltro, { rotulo: "Papel", opcoesLocais: OPCOES, valor: "lider", aoMudar: () => {} }),
    );
    const opcoes = opcoesDe(html);
    expect(opcoes.map((o) => o.valor)).toEqual(["todos", "lider", "membro"]);
    expect(opcoes.filter((o) => o.marcada).map((o) => o.rotulo)).toEqual(["Líderes"]);
  });
  it("a variante local nunca usa `href`: com as duas formas juntas, vale a local (o tipo não impede, o componente decide)", () => {
    const html = renderToStaticMarkup(
      createElement(SeletorDeFiltro, {
        rotulo: "Papel",
        opcoes: POR_ENDERECO,
        opcoesLocais: OPCOES,
        valor: "membro",
        aoMudar: () => {},
      }),
    );
    const opcoes = opcoesDe(html);
    expect(opcoes.map((o) => o.valor)).toEqual(["todos", "lider", "membro"]);
    expect(html).not.toContain("/avisos");
  });
});
