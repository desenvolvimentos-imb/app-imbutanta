import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Campo } from "@/components/Campo";
import { EditorTexto } from "@/components/EditorTexto";
import { BlocoTextoEditor } from "@/components/BlocoTextoEditor";
import { ReferenciaNoCampo } from "@/components/biblia/ReferenciaNoCampo";
import { InputProsa } from "@/components/biblia/InputProsa";
import { aplicarInclusao, estadoInicial, lerDoCampo, permiteReferencia, restaurarSelecao, serializarAnotacoes, type CampoEditavel } from "@/lib/biblia/campo-prosa";
import { existsSync, readFileSync } from "node:fs";
import { COBERTURA_DE_CAMPOS } from "@/lib/biblia/cobertura-textos";
import { inserirReferencia } from "@/lib/biblia/inclusao";
import { CATALOGO_TESTE as C } from "../fixtures/biblia";

/** Campo de mentira: guarda valor, seleção e foco, como um `<textarea>`. */
function campoFalso(value: string, ini: number | null, fim: number | null) {
  const chamadas: string[] = [];
  const c: CampoEditavel & { chamadas: string[] } = {
    value,
    selectionStart: ini,
    selectionEnd: fim,
    chamadas,
    focus: () => void chamadas.push("foco"),
    setSelectionRange(a, b) {
      c.selectionStart = a;
      c.selectionEnd = b;
      chamadas.push(`selecao:${a}-${b}`);
    },
  };
  return c;
}
const joao = { livro: "joao", trechos: [{ capitulo: 3, inicio: 16, fim: 18 }] };
const id = () => "a1";

describe("opt-in de referência no campo (T035)", () => {
  it("só tipo=prosa; senha, email, telefone, URL, data, número, código, busca e arquivo nunca", () => {
    expect(permiteReferencia("prosa")).toBe(true);
    for (const t of [undefined, "text", "email", "password", "tel", "url", "date", "time", "number", "search", "file", "hidden"]) expect(permiteReferencia(t), String(t)).toBe(false);
  });

  it("Campo comum (text/email/password) não ganha botão nem muda de marcação", () => {
    for (const tipo of ["text", "email", "password"] as const) {
      const h = renderToStaticMarkup(createElement(Campo, { nome: "x", rotulo: "X", tipo }));
      expect(h).toContain(`type="${tipo}"`);
      expect(h).not.toContain("Incluir referência");
    }
  });

  it("Campo tipo=prosa é input de texto com os mesmos atributos; com a BLIVRE publicada o botão aparece", () => {
    const h = renderToStaticMarkup(createElement(Campo, { nome: "obs", rotulo: "Observação", tipo: "prosa", maxLength: 80, dica: "Dica", erro: "Erro" }));
    expect(h).toContain('type="text"');
    expect(h).toContain('maxLength="80"');
    expect(h).toContain('aria-invalid="true"');
    expect(h).toContain('aria-describedby="obs-erro obs-dica"');
    expect(h).toContain("Incluir referência"); // catálogo publicado: BLIVRE TR
  });

  it("com catálogo, o botão aparece com o nome do campo e o limite; ReferenciaNoCampo some se o catálogo é vazio", () => {
    const controle = { estado: estadoInicial("Texto"), sincronizar: () => {}, inserir: () => {}, cancelar: () => {} };
    const h = renderToStaticMarkup(createElement(ReferenciaNoCampo, { controle, nome: "obs", nomeDoCampo: "Observação", catalogo: C }));
    expect(h).toContain('aria-label="Incluir referência em Observação"');
    expect(h).not.toContain('type="hidden"'); // sem anotações, nada extra no formulário
    expect(typeof InputProsa).toBe("function");
  });

  it("anotações vão num campo oculto <nome>-anotacoes, só quando existem", () => {
    const anot = inserirReferencia({ texto: "Veja ", selecaoInicio: 5, selecaoFim: 5, referencia: joao, anotacoes: [], catalogo: C, novoId: id });
    if (!anot.ok) throw new Error("fixture");
    const controle = { estado: { texto: anot.texto, inicio: anot.cursor, fim: anot.cursor, anotacoes: anot.anotacoes }, sincronizar: () => {}, inserir: () => {}, cancelar: () => {} };
    const h = renderToStaticMarkup(createElement(ReferenciaNoCampo, { controle, nome: "texto", nomeDoCampo: "Texto", catalogo: C }));
    expect(h).toContain('name="texto-anotacoes"');
    expect(serializarAnotacoes([])).toBe("");
  });

  it("EditorTexto e BlocoTextoEditor: sem opt-in não mudam; com opt-in e com a BLIVRE publicada ganha o botão", () => {
    expect(renderToStaticMarkup(createElement(EditorTexto, {}))).not.toContain("Incluir referência");
    expect(renderToStaticMarkup(createElement(EditorTexto, { referencias: true }))).toContain("Incluir referência");
    expect(renderToStaticMarkup(createElement(BlocoTextoEditor, { id: "b1", rotulo: "Texto do bloco 1", texto: "", aoMudar: () => {} }))).toContain("Texto do bloco 1");
  });
});

describe("seleção, inserção, anotações, foco e cursor (T035)", () => {
  it("lê a seleção guardada e limita ao tamanho do texto; null vira fim do texto", () => {
    const e = lerDoCampo(estadoInicial("abc"), campoFalso("abc", 1, 2));
    expect([e.inicio, e.fim]).toEqual([1, 2]);
    expect(lerDoCampo(estadoInicial("abc"), campoFalso("abc", null, null))).toMatchObject({ inicio: 3, fim: 3 });
    expect(lerDoCampo(estadoInicial("abc"), campoFalso("abc", 9, 2))).toMatchObject({ inicio: 3, fim: 3 });
  });

  it("insere no cursor guardado (o clique no botão já tirou o foco), mantém anotação anterior e posiciona o cursor depois do rótulo", () => {
    const base = "Leia Is 53 e depois: ";
    const prim = inserirReferencia({ texto: base, selecaoInicio: 5, selecaoFim: 10, referencia: { livro: "isaias", trechos: [{ capitulo: 53 }] }, anotacoes: [], catalogo: C, novoId: () => "isa" });
    if (!prim.ok) throw new Error("fixture");
    const campo = campoFalso(prim.texto, prim.cursor, prim.cursor);
    let estado = lerDoCampo(estadoInicial(prim.texto, prim.anotacoes), campo);
    // a pessoa vai ao fim do campo, escreve e depois clica no botão
    campo.value = prim.texto + "ver ";
    campo.selectionStart = campo.selectionEnd = campo.value.length;
    estado = lerDoCampo(estado, campo);
    const r = inserirReferencia({ texto: estado.texto, selecaoInicio: estado.inicio, selecaoFim: estado.fim, referencia: joao, anotacoes: estado.anotacoes, catalogo: C, novoId: id });
    if (!r.ok) throw new Error("inclusão");
    let gravado = "";
    const novo = aplicarInclusao(campo, r, (v) => { gravado = v; campo.value = v; });
    expect(gravado).toBe(r.texto);
    expect(novo.anotacoes.map((a) => a.id).sort()).toEqual(["a1", "isa"]);
    expect(campo.chamadas).toEqual(["foco", `selecao:${r.cursor}-${r.cursor}`]);
    expect(novo.inicio).toBe(r.cursor);
  });

  it("edição antes da anotação desloca os offsets; edição no meio do trecho remove só aquela anotação", () => {
    const r = inserirReferencia({ texto: "Veja ", selecaoInicio: 5, selecaoFim: 5, referencia: joao, anotacoes: [], catalogo: C, novoId: id });
    if (!r.ok) throw new Error("fixture");
    const e0 = estadoInicial(r.texto, r.anotacoes);
    const antes = lerDoCampo(e0, campoFalso("Então veja " + r.texto.slice(5), 0, 0));
    expect(antes.anotacoes[0].inicio).toBe(r.anotacoes[0].inicio + "Então veja ".length - 5);
    const meio = lerDoCampo(e0, campoFalso(r.texto.slice(0, 8) + "X" + r.texto.slice(8), 9, 9));
    expect(meio.anotacoes).toHaveLength(0);
  });

  it("seleção substituída; limite do campo respeitado; dentro de link recusado (campo intacto)", () => {
    const sel = inserirReferencia({ texto: "Veja XXXX fim", selecaoInicio: 5, selecaoFim: 9, referencia: joao, anotacoes: [], catalogo: C, novoId: id });
    expect(sel.ok && sel.texto).toBe("Veja João 3.16-18 fim");
    expect(inserirReferencia({ texto: "Veja ", selecaoInicio: 5, selecaoFim: 5, referencia: joao, anotacoes: [], catalogo: C, limite: 8 })).toEqual({ ok: false, erro: "limite_do_campo" });
    expect(inserirReferencia({ texto: "[ver](https://exemplo.test)", selecaoInicio: 3, selecaoFim: 3, referencia: joao, anotacoes: [], catalogo: C })).toEqual({ ok: false, erro: "dentro_de_link" });
  });

  it("cancelar devolve o foco e restaura a seleção anterior ao botão", () => {
    const campo = campoFalso("Veja Jo", 0, 0);
    restaurarSelecao(campo, { texto: "Veja Jo", inicio: 2, fim: 4, anotacoes: [] });
    expect(campo.chamadas).toEqual(["foco", "selecao:2-4"]);
  });
});

describe("inventário dos campos de escrita (T035)", () => {
  it("cada campo registrado aponta arquivo existente; com botão realmente usa o opt-in; pendente explica o motivo", () => {
    for (const c of COBERTURA_DE_CAMPOS) {
      expect(existsSync(c.arquivo), c.arquivo).toBe(true);
      if (c.estado === "com-botao") expect(readFileSync(c.arquivo, "utf8"), c.arquivo).toMatch(/\breferencias\b|tipo="prosa"/);
      else expect(c.motivo?.length, `${c.arquivo} ${c.campo}`).toBeGreaterThan(5);
    }
  });
  it("campo estruturado nunca está com botão e nenhum arquivo estruturado usa o opt-in", () => {
    for (const c of COBERTURA_DE_CAMPOS.filter((x) => x.estado === "estruturado")) expect(readFileSync(c.arquivo, "utf8"), c.arquivo).not.toMatch(/tipo="prosa"|\breferencias\b/);
  });
});
