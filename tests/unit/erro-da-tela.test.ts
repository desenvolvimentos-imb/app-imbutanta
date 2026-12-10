// Tela de erro do casco (funcionalidade 023, RF-012): mensagem neutra, "Tentar de novo" e nada técnico na tela.
import { readFileSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import ErroDaTela from "@/app/(app)/error";

describe("ErroDaTela", () => {
  const erro = new Error("detalhe técnico secreto: tabela perfis");
  const html = renderToStaticMarkup(createElement(ErroDaTela, { error: erro, retry: () => {} }));

  it("mostra título, botão de tentar de novo e orienta a usar a navegação", () => {
    expect(html).toContain("Não foi possível carregar esta página");
    expect(html).toContain("Tentar de novo");
    expect(html).toContain("usar a navegação");
  });
  it("não vaza o detalhe técnico do erro", () => {
    expect(html).not.toContain("secreto");
    expect(html).not.toContain("perfis");
  });
  it("o botão chama retry (a tela não recarrega a página inteira)", () => {
    const fonte = readFileSync(path.join(process.cwd(), "src/app/(app)/error.tsx"), "utf8");
    expect(fonte).toMatch(/onClick=\{\(\) => retry\(\)\}/);
    expect(fonte).not.toMatch(/location\.reload/);
  });
});
