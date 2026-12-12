// T025 (RF-025, CS-008 da 008): o texto que o visitante lê nunca executa nada. Desenha `TextoInformativo` (o
// mesmo componente da página pública) com amostras HOSTIS e confere que a saída não tem marca executável.
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TextoInformativo } from "@/components/TextoInformativo";

const HOSTIS = [
  "<script>alert(1)</script>",
  "<img src=x onerror=alert(1)>",
  "[x](javascript:alert(1))",
  "[x](data:text/html,<script>alert(1)</script>)",
  '<iframe src="https://exemplo.org"></iframe>',
  '"><svg onload=alert(1)>',
  "[x](  JaVaScRiPt:alert(1))",
  '<a href="javascript:alert(1)">clique</a>',
  "[x](vbscript:msgbox(1))",
];

const desenhar = (texto: string) => renderToStaticMarkup(createElement(TextoInformativo, { texto }));

describe("texto hostil na página pública", () => {
  it.each(HOSTIS)("não deixa marca executável: %s", (amostra) => {
    const html = desenhar(amostra);
    expect(html).not.toMatch(/<script/i);
    expect(html).not.toMatch(/<iframe/i);
    expect(html).not.toMatch(/<img/i);
    expect(html).not.toMatch(/<svg/i);
    expect(html).not.toMatch(/<[^>]*\son(error|load)=/i); // atributo de evento DENTRO de uma marca (como texto escapado, é inofensivo)
    expect(html).not.toMatch(/href="\s*(javascript|data|vbscript):/i);
  });

  it("mostra o HTML como TEXTO (escapado), não o interpreta", () => {
    const html = desenhar("<script>alert(1)</script>");
    expect(html).toContain("&lt;script&gt;");
  });

  it("controle: a mesma amostra, como HTML bruto, CONTERIA a marca (o teste não é vácuo)", () => {
    const bruto = HOSTIS[0];
    expect(bruto).toMatch(/<script/i);
    expect(desenhar(bruto)).not.toBe(bruto);
  });

  it("texto bom continua formatado: negrito, lista e link https", () => {
    const html = desenhar("Um **negrito**.\n\n- item um\n- item dois\n\nVeja https://exemplo.org/alerta agora.");
    expect(html).toContain("<strong");
    expect(html).toContain("<li");
    expect(html).toContain('href="https://exemplo.org/alerta"');
  });
});
