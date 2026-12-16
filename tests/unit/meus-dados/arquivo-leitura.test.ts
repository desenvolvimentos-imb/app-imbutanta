// Feature 014, T031: o arquivo de leitura é um HTML autocontido e seguro.
import { describe, expect, it } from "vitest";
import { montarDocumento } from "@/lib/meus-dados/documento";
import { ALERTA_CUIDADO, escapar, gerarArquivoLeitura } from "@/lib/meus-dados/arquivo-leitura";
import { respostaFicticia, respostaVazia } from "./resposta-ficticia";

const GERADO = "2026-12-08T17:32:10+00:00";
const gerar = (r = respostaFicticia()) => gerarArquivoLeitura(montarDocumento(r), GERADO);

describe("arquivo de leitura (HTML)", () => {
  it("é um documento em português, com o aviso de cuidado e uma seção por h2", () => {
    const html = gerar();
    expect(html).toMatch(/^<!DOCTYPE html>/);
    expect(html).toContain('<html lang="pt-BR">');
    expect(html).toContain(ALERTA_CUIDADO);
    expect((html.match(/<h2 /g) ?? []).length).toBe(12);
    expect(html).toContain("Gerada em 08/12/2026 às 14:32");
  });

  it("não tem script nem recurso externo", () => {
    const html = gerar();
    expect(html).not.toMatch(/<script/i);
    expect(html).not.toMatch(/<(link|img|iframe)\b/i);
    expect(html).not.toMatch(/https?:\/\//);
  });

  it("seção vazia diz que não há nada registrado", () => {
    expect(gerar(respostaVazia())).toContain("Não há nada registrado nesta seção.");
  });

  it("S11: nome com <script> e aspas sai ESCAPADO", () => {
    const html = gerar(respostaFicticia({ nome: `<script>alert(1)</script> "Zé" & 'cia'` }));
    expect(html).not.toContain("<script>alert(1)");
    expect(html).toContain("&lt;script&gt;alert(1)&lt;/script&gt; &quot;Zé&quot; &amp; &#39;cia&#39;");
  });

  it("preserva acentos", () => {
    expect(gerar(respostaFicticia({ nome: "José Conceição" }))).toContain("José Conceição");
  });

  it("escapar cobre os cinco caracteres", () => {
    expect(escapar(`<>&"'`)).toBe("&lt;&gt;&amp;&quot;&#39;");
  });
});
