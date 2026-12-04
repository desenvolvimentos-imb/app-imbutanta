import { readdirSync, readFileSync, statSync, existsSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  gerarTrecho,
  interpretarTexto,
  limparTexto,
  type Bloco,
  type Inline,
} from "@/lib/informativos/texto";

// Junta todo o texto visível de uma árvore (para conferir o que "sobrou" depois da limpeza).
function textoDe(filhos: Inline[]): string {
  return filhos
    .map((f) => {
      if (f.tipo === "texto") return f.texto;
      if (f.tipo === "quebra") return "\n";
      return textoDe(f.filhos);
    })
    .join("");
}

function todosOsLinks(blocos: Bloco[]): { href: string; texto: string }[] {
  const achados: { href: string; texto: string }[] = [];
  const andar = (filhos: Inline[]) => {
    for (const f of filhos) {
      if (f.tipo === "link") {
        achados.push({ href: f.href, texto: textoDe(f.filhos) });
        andar(f.filhos);
      } else if (f.tipo === "negrito") andar(f.filhos);
    }
  };
  for (const b of blocos) {
    if (b.tipo === "paragrafo" || b.tipo === "titulo") andar(b.filhos);
    else b.itens.forEach(andar);
  }
  return achados;
}

describe("limparTexto (RF-009)", () => {
  it("1. <script> some junto com o conteúdo e nada executável sai na árvore", () => {
    const limpo = limparTexto("Olá <script>alert(1)</script>mundo");
    expect(limpo).toBe("Olá mundo");
    const arvore = JSON.stringify(interpretarTexto(limpo));
    expect(arvore).not.toContain("alert");
    expect(arvore).not.toContain("<");
  });

  it("1. <style> também some com o conteúdo, mesmo em maiúsculas ou sem fechar", () => {
    expect(limparTexto("a<STYLE>body{display:none}</STYLE>b")).toBe("ab");
    expect(limparTexto("antes <script>alert(1)")).toBe("antes");
  });

  it("2. <img onerror> e <iframe> somem; o texto em volta fica", () => {
    expect(limparTexto("a <img src=x onerror=alert(1)> b")).toBe("a  b");
    expect(limparTexto("x<iframe src='https://mal.example'></iframe>y")).toBe("xy");
    expect(limparTexto("<b>negrito</b> e <a href=\"https://x.org\">link</a>")).toBe("negrito e link");
  });

  it("2. marca que nunca fecha e marcas aninhadas disfarçadas também não sobram", () => {
    expect(limparTexto("oi <img src=x onerror=alert(1)")).not.toMatch(/<[A-Za-z/!?]/);
    expect(limparTexto("<<script>script>alert(1)<</script>/script>")).not.toMatch(/<[A-Za-z/!?]/);
    expect(limparTexto("<scr​ipt>alert(1)</scr​ipt>")).not.toMatch(/<[A-Za-z/!?]/);
  });

  it("remove comentários e declarações de HTML", () => {
    expect(limparTexto("a<!-- segredo -->b")).toBe("ab");
    expect(limparTexto("<!DOCTYPE html>texto")).toBe("texto");
  });

  it("mantém entidades como texto puro e aceita 'a < b'", () => {
    expect(limparTexto("5 &lt; 6 &amp; 7")).toBe("5 &lt; 6 &amp; 7");
    expect(limparTexto("se a < b então 1 <3")).toBe("se a < b então 1 <3");
  });

  it("3. link com esquema executável vira só o texto (e a restrição do banco nunca o vê)", () => {
    expect(limparTexto("[clique](javascript:alert(1))")).toBe("clique");
    expect(limparTexto("[x](data:text/html,<b>oi</b>)")).toBe("x");
    expect(limparTexto("[y]( VBScript:msgbox )")).toBe("y");
    expect(limparTexto("[ok](https://exemplo.org)")).toBe("[ok](https://exemplo.org)");
    expect(limparTexto("lixo ](javascript:x) solto")).not.toMatch(/\]\(\s*javascript\s*:/i);
  });

  it("6. normaliza texto colado de editor externo (tabulações, invisíveis, linhas em branco)", () => {
    expect(limparTexto("a\tb")).toBe("a b");
    expect(limparTexto("a​b‮c﻿d\u0007e")).toBe("abcde");
    expect(limparTexto("um\r\n\r\n\r\n\r\ndois")).toBe("um\n\ndois");
    expect(limparTexto("  \n\n  texto com pontas  \n\n ")).toBe("texto com pontas");
    expect(limparTexto("linha com espaço no fim   \noutra")).toBe("linha com espaço no fim\noutra");
  });

  it("é idempotente: limpar o texto já limpo não muda nada", () => {
    for (const entrada of [
      "Olá <script>alert(1)</script>**mundo**",
      "- item\n- outro\n\n[a](javascript:x) e https://exemplo.org",
      "<<b>b>texto",
    ]) {
      const uma = limparTexto(entrada);
      expect(limparTexto(uma)).toBe(uma);
    }
  });
});

describe("interpretarTexto", () => {
  it("5. parágrafos, negrito, listas e quebras viram a árvore esperada", () => {
    const arvore = interpretarTexto("Primeiro **forte** aqui\nsegunda linha\n\n- a\n- b\n\n1. um\n2. dois");
    expect(arvore).toEqual([
      {
        tipo: "paragrafo",
        filhos: [
          { tipo: "texto", texto: "Primeiro " },
          { tipo: "negrito", filhos: [{ tipo: "texto", texto: "forte" }] },
          { tipo: "texto", texto: " aqui" },
          { tipo: "quebra" },
          { tipo: "texto", texto: "segunda linha" },
        ],
      },
      {
        tipo: "lista",
        ordenada: false,
        itens: [[{ tipo: "texto", texto: "a" }], [{ tipo: "texto", texto: "b" }]],
      },
      {
        tipo: "lista",
        ordenada: true,
        itens: [[{ tipo: "texto", texto: "um" }], [{ tipo: "texto", texto: "dois" }]],
      },
    ]);
  });

  it("5. lista logo depois de um parágrafo, sem linha em branco, continua sendo lista", () => {
    const arvore = interpretarTexto("Veja:\n- a\n- b");
    expect(arvore.map((b) => b.tipo)).toEqual(["paragrafo", "lista"]);
  });

  it("5. negrito dentro de item de lista é aceito; lista dentro de lista não existe", () => {
    const arvore = interpretarTexto("- **a**\n  - b");
    expect(arvore).toHaveLength(1);
    const lista = arvore[0];
    expect(lista.tipo).toBe("lista");
    if (lista.tipo === "lista") {
      expect(lista.itens).toHaveLength(2);
      expect(lista.itens[0][0].tipo).toBe("negrito");
    }
  });

  it("5. texto estranho vira texto puro, nunca erro", () => {
    for (const entrada of ["**sem fechar", "[sem](", "] ( ) [", "****", "- ", "1.", "\n\n\n", "", "a **b **c** d"]) {
      expect(() => interpretarTexto(entrada)).not.toThrow();
    }
    expect(textoDe((interpretarTexto("**sem fechar")[0] as { filhos: Inline[] }).filhos)).toBe("**sem fechar");
  });

  it("4. links https e mailto viram link; http e endereço solto também", () => {
    const arvore = interpretarTexto("Veja [ok](https://exemplo.org), [mail](mailto:a@b.c) e https://exemplo.org/x?y=1.");
    expect(todosOsLinks(arvore)).toEqual([
      { href: "https://exemplo.org", texto: "ok" },
      { href: "mailto:a@b.c", texto: "mail" },
      { href: "https://exemplo.org/x?y=1", texto: "https://exemplo.org/x?y=1" },
    ]);
  });

  it("3. javascript:, data: e endereço relativo não viram link; o texto continua visível", () => {
    const arvore = interpretarTexto(
      "[a](javascript:alert(1)) [b](data:text/html,x) [c](/relativo) [d](//mal.example) [e](vbscript:x) [f](ftp://x.org)",
    );
    expect(todosOsLinks(arvore)).toEqual([]);
    const texto = textoDe((arvore[0] as { filhos: Inline[] }).filhos);
    for (const t of ["a", "b", "c", "d", "e", "f"]) expect(texto).toContain(t);
  });

  it("negrito dentro do texto do link é aceito", () => {
    const arvore = interpretarTexto("[**forte**](https://exemplo.org)");
    expect(todosOsLinks(arvore)).toEqual([{ href: "https://exemplo.org", texto: "forte" }]);
  });

  it("nunca produz HTML: o texto das folhas fica como texto (escape fica por conta do React)", () => {
    const arvore = interpretarTexto("1 &lt; 2 <não é marca> & 3");
    const todo = textoDe((arvore[0] as { filhos: Inline[] }).filhos);
    expect(todo).toBe("1 &lt; 2 <não é marca> & 3");
  });
});

describe("gerarTrecho", () => {
  it("8. tira as marcas, junta linhas e mantém o texto curto inteiro", () => {
    expect(gerarTrecho("**Culto** especial\n\n- traga [a Bíblia](https://x.org)\n1. e um amigo")).toBe(
      "Culto especial traga a Bíblia e um amigo",
    );
  });

  it("8. corta em fim de palavra, com reticências, até ~160 caracteres", () => {
    const longo = "palavra ".repeat(60).trim();
    const trecho = gerarTrecho(longo);
    expect(trecho.endsWith("…")).toBe(true);
    expect(trecho.length).toBeLessThanOrEqual(161);
    expect(trecho.slice(0, -1).endsWith("palavra")).toBe(true);
  });

  it("8. palavra gigante sem espaço é cortada no limite", () => {
    const trecho = gerarTrecho("a".repeat(500));
    expect(trecho.length).toBe(161);
    expect(trecho.endsWith("…")).toBe(true);
  });

  it("não coloca reticências se coube inteiro", () => {
    expect(gerarTrecho("Texto curto.")).toBe("Texto curto.");
    expect(gerarTrecho("")).toBe("");
  });
});

// Caso 7 do contrato: o conteúdo do informativo nunca vira HTML bruto. Varre o código das telas e
// componentes de informativos procurando a propriedade perigosa do React.
describe("7. código sem dangerouslySetInnerHTML", () => {
  const raiz = path.resolve(__dirname, "../../src");
  const pastas = ["app/(app)/informativos", "components/informativos", "lib/informativos"];

  function arquivos(pasta: string): string[] {
    if (!existsSync(pasta)) return [];
    return readdirSync(pasta).flatMap((nome) => {
      const caminho = path.join(pasta, nome);
      return statSync(caminho).isDirectory() ? arquivos(caminho) : [caminho];
    });
  }

  it("nenhum arquivo de informativos usa dangerouslySetInnerHTML nem innerHTML", () => {
    const achados = pastas
      .flatMap((p) => arquivos(path.join(raiz, p)))
      .filter((f) => /\.(ts|tsx)$/.test(f))
      .filter((f) => /dangerouslySetInnerHTML|\.innerHTML\s*=/.test(readFileSync(f, "utf8")));
    expect(achados).toEqual([]);
  });
});
