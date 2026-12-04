// T010 (010): o formato de texto dos estudos (contracts/formato-texto.md): o formato da 007 mais título e itálico.
// Casos obrigatórios 1 a 5 e 7 do contrato (o 6, caracterização, está em texto-caracterizacao-informativos.test.ts).
import { describe, expect, it } from "vitest";
import { limparTexto, temTextoVisivel, type Bloco, type Inline } from "@/lib/informativos/texto";
import { interpretarTextoEstudo, temTextoVisivelEstudo } from "@/lib/estudos/texto";

const t = (texto: string): Inline => ({ tipo: "texto", texto });

describe("1. os formatos aceitos geram a árvore esperada", () => {
  it("parágrafo, negrito, itálico, título, listas e link", () => {
    const arvore = interpretarTextoEstudo(
      [
        "## Título do estudo",
        "",
        "Um parágrafo com **negrito**, *itálico* e [um link](https://exemplo.org).",
        "",
        "- primeiro",
        "- segundo",
        "",
        "1. um",
        "2. dois",
      ].join("\n"),
    );
    expect(arvore).toEqual<Bloco[]>([
      { tipo: "titulo", filhos: [t("Título do estudo")] },
      {
        tipo: "paragrafo",
        filhos: [
          t("Um parágrafo com "),
          { tipo: "negrito", filhos: [t("negrito")] },
          t(", "),
          { tipo: "italico", filhos: [t("itálico")] },
          t(" e "),
          { tipo: "link", href: "https://exemplo.org", filhos: [t("um link")] },
          t("."),
        ],
      },
      { tipo: "lista", ordenada: false, itens: [[t("primeiro")], [t("segundo")]] },
      { tipo: "lista", ordenada: true, itens: [[t("um")], [t("dois")]] },
    ]);
  });

  it("endereço solto vira link e o título aceita negrito, itálico e link (nunca outro título)", () => {
    const [titulo, solto] = interpretarTextoEstudo("## **Fé** e *obras* em [um site](https://exemplo.org) ## outro\n\nVeja https://exemplo.org/x.");
    expect(titulo).toEqual({
      tipo: "titulo",
      filhos: [
        { tipo: "negrito", filhos: [t("Fé")] },
        t(" e "),
        { tipo: "italico", filhos: [t("obras")] },
        t(" em "),
        { tipo: "link", href: "https://exemplo.org", filhos: [t("um site")] },
        t(" ## outro"),
      ],
    });
    expect(JSON.stringify(solto)).toContain('"tipo":"link"');
  });
});

describe("2. título só com `## `", () => {
  it("`## Título` vira título", () => {
    expect(interpretarTextoEstudo("## Título")).toEqual([{ tipo: "titulo", filhos: [t("Título")] }]);
  });

  it("`### x`, `##x` e `#` ficam como texto", () => {
    for (const texto of ["### x", "##x", "# x", "#"]) {
      expect(interpretarTextoEstudo(texto)).toEqual([{ tipo: "paragrafo", filhos: [t(texto)] }]);
    }
  });

  it("título vale UMA linha: a linha seguinte é parágrafo", () => {
    expect(interpretarTextoEstudo("## Título\nTexto logo abaixo")).toEqual([
      { tipo: "titulo", filhos: [t("Título")] },
      { tipo: "paragrafo", filhos: [t("Texto logo abaixo")] },
    ]);
  });

  it("título vazio (`## `) some e não conta como texto legível", () => {
    expect(interpretarTextoEstudo("## ")).toEqual([]);
    expect(interpretarTextoEstudo("Antes\n## \nDepois")).toEqual([
      { tipo: "paragrafo", filhos: [t("Antes")] },
      { tipo: "paragrafo", filhos: [t("Depois")] },
    ]);
    expect(temTextoVisivelEstudo("## ")).toBe(false);
    expect(temTextoVisivelEstudo("## \n**  **\n-")).toBe(false);
    expect(temTextoVisivelEstudo("## Algo")).toBe(true);
    // Nos informativos a regra antiga continua: "## " tem o que "ler" (caractere `#`).
    expect(temTextoVisivel("## ")).toBe(true);
  });
});

describe("3. itálico só com letra colada nos asteriscos, na mesma linha", () => {
  it("`*a*` vira itálico", () => {
    expect(interpretarTextoEstudo("*a*")).toEqual([{ tipo: "paragrafo", filhos: [{ tipo: "italico", filhos: [t("a")] }] }]);
  });

  it("`2 * 3 * 4`, `a*b` e `* solto *` não viram itálico", () => {
    for (const texto of ["2 * 3 * 4", "a*b", "* solto *", "asterisco * no meio"]) {
      expect(JSON.stringify(interpretarTextoEstudo(texto))).not.toContain("italico");
    }
  });

  it("`**a**` é negrito, não itálico", () => {
    expect(interpretarTextoEstudo("**a**")).toEqual([{ tipo: "paragrafo", filhos: [{ tipo: "negrito", filhos: [t("a")] }] }]);
  });

  it("itálico não atravessa linhas", () => {
    expect(JSON.stringify(interpretarTextoEstudo("*início\nfim*"))).not.toContain("italico");
  });

  it("itálico dentro de negrito e negrito dentro de itálico, em um nível", () => {
    expect(interpretarTextoEstudo("**forte *suave* forte**")).toEqual([
      {
        tipo: "paragrafo",
        filhos: [{ tipo: "negrito", filhos: [t("forte "), { tipo: "italico", filhos: [t("suave")] }, t(" forte")] }],
      },
    ]);
    expect(interpretarTextoEstudo("*suave **forte** suave*")).toEqual([
      {
        tipo: "paragrafo",
        filhos: [{ tipo: "italico", filhos: [t("suave "), { tipo: "negrito", filhos: [t("forte")] }, t(" suave")] }],
      },
    ]);
  });
});

const HOSTIS = [
  "<script>alert(1)</script>",
  "<img src=x onerror=alert(1)>",
  "[x](javascript:alert(1))",
  "[x](data:text/html,<script>alert(1)</script>)",
  '<iframe src="https://exemplo.org"></iframe>',
  '"><svg onload=alert(1)>',
  "[x](  JaVaScRiPt:alert(1))",
  "[x](vbscript:msgbox(1))",
  "<<b>script>alert(1)<</b>/script>",
  "texto ‮invertido‬ e ​invisível",
];

// Verificação estrutural: só os tipos de nó previstos, e nenhum `href` fora de http, https e mailto.
function conferirArvore(blocos: Bloco[]) {
  const tiposDeBloco = new Set(["titulo", "paragrafo", "lista"]);
  const tiposInline = new Set(["texto", "negrito", "italico", "link", "quebra"]);
  const inline = (nos: Inline[]) => {
    for (const no of nos) {
      expect(tiposInline.has(no.tipo)).toBe(true);
      if (no.tipo === "link") {
        expect(no.href).toMatch(/^(https?:\/\/|mailto:)/i);
        inline(no.filhos);
      } else if (no.tipo === "negrito" || no.tipo === "italico") inline(no.filhos);
    }
  };
  for (const b of blocos) {
    expect(tiposDeBloco.has(b.tipo)).toBe(true);
    if (b.tipo === "lista") b.itens.forEach(inline);
    else inline(b.filhos);
  }
}

describe("4. os textos hostis da 007 continuam inertes com as opções ligadas", () => {
  it.each(HOSTIS)("limpo e interpretado: %s", (amostra) => {
    const limpo = limparTexto(amostra);
    expect(limpo).not.toMatch(/<[A-Za-z/!?]/);
    expect(limpo).not.toMatch(/\]\(\s*(javascript|data|vbscript|file)\s*:/i);
    const arvore = interpretarTextoEstudo(limpo);
    conferirArvore(arvore);
    expect(JSON.stringify(arvore)).not.toMatch(/"href":"\s*(javascript|data|vbscript)/i);
  });

  it("uma amostra hostil dentro de título e de itálico também fica inerte", () => {
    const limpo = limparTexto("## <script>alert(1)</script>Título\n\n*[x](javascript:alert(1))*");
    conferirArvore(interpretarTextoEstudo(limpo));
    expect(JSON.stringify(interpretarTextoEstudo(limpo))).not.toContain("alert(1)</script>");
  });
});

describe("5. mistura de título, itálico, negrito, lista e link gera só nós conhecidos", () => {
  it("combinações na mesma linha e em linhas vizinhas", () => {
    const texto = [
      "## **Título** com *itálico* e [link](https://exemplo.org)",
      "Parágrafo com ***negrito e itálico*** e **a *b* c** e *d **e** f*",
      "- item com *itálico* e **negrito** e https://exemplo.org/x",
      "- ***item***",
      "## outro",
      "1. numerado *com* tudo **junto**",
    ].join("\n");
    conferirArvore(interpretarTextoEstudo(texto));
  });

  it("combinações mais profundas (`***a***`) geram texto seguro em qualquer árvore", () => {
    for (const texto of ["***a***", "****a****", "*** ***", "**a***", "*a**b*c**"]) {
      conferirArvore(interpretarTextoEstudo(texto));
    }
  });
});

describe("7. limite e texto só com marcas", () => {
  it("10.000 caracteres cabem e 10.001 passam do limite (o limite é do esquema e do banco)", () => {
    expect(limparTexto("a".repeat(10000)).length).toBe(10000);
    expect(limparTexto("a".repeat(10001)).length).toBe(10001);
  });

  it("texto só com marcas (`## `, `**  **`, `-`) não tem o que ler", () => {
    for (const texto of ["## ", "**  **", "-", "## \n-\n**  **", "[](https://exemplo.org)"]) {
      expect(temTextoVisivelEstudo(texto)).toBe(false);
    }
  });
});
