import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TextoAviso } from "@/components/TextoAviso";
import { filtrarAnotacoes, lerAnotacoes, suprimirOcorrencia } from "@/lib/biblia/anotacoes";
import { detectarReferencias } from "@/lib/biblia/referencias";
import { CATALOGO_TESTE as C } from "../fixtures/biblia";

// PR 2 da Bíblia (030, T058/T029): "Manter como texto" vale para todos os leitores. Dados fictícios.
const html = (texto: string, anotacoes?: ReturnType<typeof lerAnotacoes>) =>
  renderToStaticMarkup(createElement(TextoAviso, { texto, catalogo: C, anotacoes }));
const ids = () => {
  let n = 0;
  return () => `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}`;
};
const ocorrencias = (texto: string) => detectarReferencias(texto, C);

describe("anotações no texto do aviso", () => {
  it("sem anotação, a referência vira link; com 'manter como texto', vira texto comum só naquele trecho", () => {
    const texto = "Leiam Jo 3:16 e depois Jo 3:16 de novo.";
    expect(html(texto).match(/data-referencia-biblica/g)).toHaveLength(2);
    const [primeira] = ocorrencias(texto);
    const anotacoes = suprimirOcorrencia(texto, [], primeira, ids());
    const marcado = html(texto, anotacoes);
    expect(marcado.match(/data-referencia-biblica/g)).toHaveLength(1); // a segunda continua link
    expect(marcado).toContain("Leiam Jo 3:16 e depois ");
  });

  it("a anotação acompanha o trecho dentro de negrito, lista e depois de links (posição no texto original)", () => {
    const texto = "Veja [site](https://exemplo.org) e **Jo 3:16** hoje.\n\n- item com Jo 3:16 aqui";
    const todas = ocorrencias(texto);
    expect(todas).toHaveLength(2);
    expect(html(texto, suprimirOcorrencia(texto, [], todas[0], ids())).match(/data-referencia-biblica/g)).toHaveLength(1);
    expect(html(texto, suprimirOcorrencia(texto, [], todas[1], ids())).match(/data-referencia-biblica/g)).toHaveLength(1);
    const duas = suprimirOcorrencia(texto, suprimirOcorrencia(texto, [], todas[0], ids()), todas[1], ids());
    expect(html(texto, duas)).not.toContain("data-referencia-biblica");
  });

  it("anotação que não confere com o texto (texto mudou) é ignorada: o link automático continua", () => {
    const texto = "Leiam Jo 3:16 hoje.";
    const antiga = suprimirOcorrencia("Leiam Jo 3:16 hoje.", [], ocorrencias(texto)[0], ids());
    const editado = "Atenção! Leiam Jo 3:16 hoje.";
    expect(html(editado, antiga)).toContain("data-referencia-biblica");
  });
});

describe("lerAnotacoes e filtrarAnotacoes", () => {
  const texto = "Leiam Jo 3:16 hoje.";
  const valida = suprimirOcorrencia(texto, [], ocorrencias(texto)[0], ids());

  it("lê JSON do formulário e do banco; lixo vira lista vazia, sem quebrar", () => {
    expect(lerAnotacoes(JSON.stringify(valida))).toEqual(valida);
    expect(lerAnotacoes(valida)).toEqual(valida);
    for (const ruim of [null, undefined, "", "não é json", "{}", [{ tipo: "ignorar" }], [{ tipo: "html", inicio: 0, fim: 1, texto_esperado: "x", id: "a" }]])
      expect(lerAnotacoes(ruim)).toEqual([]);
  });

  it("filtra o que não confere com o texto e o que se sobrepõe", () => {
    expect(filtrarAnotacoes(texto, valida, C)).toEqual(valida);
    expect(filtrarAnotacoes("Outro texto qualquer aqui", valida, C)).toEqual([]);
    // Duas anotações no mesmo trecho: só a primeira fica (nunca duas decisões sobre o mesmo intervalo).
    const repetida = { ...valida[0], id: "00000000-0000-4000-8000-0000000000ff" };
    expect(filtrarAnotacoes(texto, [...valida, repetida], C)).toHaveLength(1);
  });
});
