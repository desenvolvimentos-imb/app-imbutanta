import { existsSync, readdirSync, readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TextoCampo } from "@/components/biblia/TextoCampo";
import { TextoAviso } from "@/components/TextoAviso";
import { TextoEstudo } from "@/components/TextoEstudo";
import { COBERTURA_DE_TEXTOS, FAMILIAS_DO_CONTRATO } from "@/lib/biblia/cobertura-textos";
import { criarCatalogo } from "@/lib/biblia/catalogo";
import { CATALOGO_TESTE as C } from "../fixtures/biblia";

describe("cobertura das referências", () => {
  it("cobre todas as famílias do contrato", () => {
    for (const f of FAMILIAS_DO_CONTRATO) expect(COBERTURA_DE_TEXTOS.some((e) => e.familia === f), f).toBe(true);
  });
  it("pendente sempre explica o motivo e a natureza; integrado aponta arquivo existente que usa o renderizador comum", () => {
    for (const e of COBERTURA_DE_TEXTOS) {
      expect(existsSync(e.arquivo), e.arquivo).toBe(true);
      if (e.estado === "pendente") {
        expect(e.pendencia?.length, e.superficie).toBeGreaterThan(5);
        expect(e.bloqueio, e.superficie).toBeDefined();
      } else expect(readFileSync(e.arquivo, "utf8"), e.arquivo).toMatch(/TextoAviso|TextoEstudo|TextoCampo|TextoComReferencias/);
    }
  });
  it("pendente por link: o texto realmente está dentro de link, botão ou rótulo (senão já poderia ser integrado)", () => {
    for (const e of COBERTURA_DE_TEXTOS.filter((x) => x.estado === "pendente" && x.bloqueio === "link"))
      expect(readFileSync(e.arquivo, "utf8"), e.arquivo).toMatch(/<Link\b|<a\b|como="a"|<label\b|<button\b/);
  });
  it("todo componente que usa o reconhecimento está no registro como integrado (ninguém integra sem registrar)", () => {
    const registrados = new Set(COBERTURA_DE_TEXTOS.filter((e) => e.estado === "integrado").map((e) => e.arquivo));
    const usam = readdirSync("src/components")
      .filter((f) => f.endsWith(".tsx"))
      .map((f) => `src/components/${f}`)
      .filter((f) => /<(TextoCampo|TextoAviso|TextoEstudo|TextoComReferencias)\b|desenharBloco/.test(readFileSync(f, "utf8")));
    // TextoAviso/TextoEstudo são os próprios renderizadores comuns: não precisam de linha própria.
    for (const f of usam.filter((x) => !/TextoAviso|TextoEstudo/.test(x))) expect(registrados.has(f), f).toBe(true);
  });
  it("campo de prosa vira link com catálogo fictício; sem catálogo ou sem referência, o texto não muda", () => {
    expect(renderToStaticMarkup(createElement(TextoCampo, { texto: "Veja Jo 3:16 no local.", catalogo: C }))).toContain("data-referencia-biblica");
    expect(renderToStaticMarkup(createElement(TextoCampo, { texto: "Sala 3, 16h", catalogo: C }))).toBe("Sala 3, 16h");
    expect(renderToStaticMarkup(createElement(TextoCampo, { texto: "Jo 3:16", catalogo: criarCatalogo([]) }))).toBe("Jo 3:16");
    expect(renderToStaticMarkup(createElement(TextoCampo, { texto: "Jo 3:16" }))).toContain("data-referencia-biblica"); // catálogo publicado: BLIVRE TR
  });
  it("campos estruturados não usam o reconhecimento (senha, email, telefone, URL, data)", () => {
    for (const f of ["CampoSenha", "CampoTelefone", "CampoSexo", "SeletorDatas", "CampoRepeticao"])
      expect(readFileSync(`src/components/${f}.tsx`, "utf8"), f).not.toMatch(/TextoCampo|TextoComReferencias/);
  });
  it("aviso e estudo viram link com catálogo fictício; link existente não é aninhado", () => {
    const a = renderToStaticMarkup(createElement(TextoAviso, { texto: "Leiam Jo 3:16 hoje.", catalogo: C }));
    expect(a).toContain('data-referencia-biblica');
    const e = renderToStaticMarkup(createElement(TextoEstudo, { texto: "Veja Jo 3:16.", catalogo: C }));
    expect(e).toContain('data-referencia-biblica');
    const l = renderToStaticMarkup(createElement(TextoAviso, { texto: "[Jo 3:16](https://exemplo.com)", catalogo: C }));
    expect(l).not.toContain('data-referencia-biblica');
  });
  it("sem versão publicada, nada vira link e o texto não muda", () => {
    const h = renderToStaticMarkup(createElement(TextoAviso, { texto: "Leiam Jo 3:16 hoje.", catalogo: criarCatalogo([]) }));
    expect(h).not.toContain("data-referencia-biblica");
    expect(h).toContain("Jo 3:16");
    expect(renderToStaticMarkup(createElement(TextoAviso, { texto: "Jo 3:16", catalogo: criarCatalogo([]) }))).not.toContain("data-referencia-biblica");
    expect(renderToStaticMarkup(createElement(TextoAviso, { texto: "Jo 3:16" }))).toContain("data-referencia-biblica"); // catálogo publicado: BLIVRE TR
  });
});
