// Esqueletos (funcionalidade 023): só formas neutras (nenhum texto), fora da árvore de acessibilidade e sem cores fora dos tokens.
import { readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EsqueletoFormulario, EsqueletoLeitura, EsqueletoListaDeCartoes, EsqueletoNumeros, EsqueletoPadrao, EsqueletoTabela } from "@/components/padroes/Esqueleto";

const FORMAS = { EsqueletoListaDeCartoes, EsqueletoTabela, EsqueletoLeitura, EsqueletoFormulario, EsqueletoNumeros, EsqueletoPadrao };

describe.each(Object.entries(FORMAS))("%s", (_, Forma) => {
  const html = renderToStaticMarkup(createElement(Forma as () => React.ReactElement));

  it("não tem nenhum texto: só formas", () => {
    const texto = html.replace(/<[^>]*>/g, "").trim();
    expect(texto).toBe("");
  });
  it("fica fora da árvore de acessibilidade e do foco", () => {
    expect(html).toContain('data-testid="esqueleto"');
    expect(html).toContain('aria-hidden="true"');
    expect(html).toMatch(/\binert\b/);
  });
  it("não contém elementos focáveis", () => {
    expect(html).not.toMatch(/<(a|button|input|select|textarea)\b/);
  });
  it("não usa cor fora dos tokens", () => {
    expect(html).not.toMatch(/#[0-9a-fA-F]{3,6}|style=/);
  });
});

// Os estilos dos sinais (final de `globals.css`): só tokens e "reduzir movimento" respeitado por TODOS os sinais novos.

describe("estilos dos sinais de carregamento (globals.css)", () => {
  const css = readFileSync(path.resolve(__dirname, "../../src/app/globals.css"), "utf-8");
  const bloco = css.slice(css.indexOf("Resposta visual ao toque (funcionalidade 023"));
  const reduzido = bloco.slice(bloco.indexOf("@media (prefers-reduced-motion: reduce)"));

  it("não usa cor solta: só tokens `var(--color-…)`", () => {
    expect(bloco).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(bloco).toContain("var(--color-borda-controle)");
    expect(bloco).toContain("var(--color-marca)");
  });
  it.each([".esqueleto", ".esqueleto-bloco", ".girando", "a[data-carregando]", ".barra-de-navegacao"])("'reduzir movimento' trata %s", (seletor) => {
    expect(reduzido).toContain(seletor);
  });
  it("a barra não cobre nada: não recebe cliques e tem 3 px", () => {
    expect(bloco).toMatch(/\.barra-de-navegacao\s*{[^}]*pointer-events:\s*none/);
    expect(bloco).toMatch(/\.barra-de-navegacao\s*{[^}]*height:\s*3px/);
  });
});
