import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TextoEstudo } from "@/components/TextoEstudo";
import { suprimirOcorrencia } from "@/lib/biblia/anotacoes";
import type { Anotacao } from "@/lib/biblia/validacao";
import { detectarReferencias } from "@/lib/biblia/referencias";
import { adicionarBloco, editarAnotacoes, editarTexto, estadoDeEstudo, estadoInicial, montarPayload, montarReferencias } from "@/lib/estudos/editor";
import { CATALOGO_TESTE as C } from "../fixtures/biblia";

// PR 3 da Bíblia (030, T029/T058): anotações das referências nos blocos de texto de estudo. Dados fictícios.
const html = (texto: string, anotacoes?: readonly Anotacao[]) => renderToStaticMarkup(createElement(TextoEstudo, { texto, catalogo: C, anotacoes }));
const ids = () => {
  let n = 0;
  return () => `00000000-0000-4000-8000-${String(++n).padStart(12, "0")}`;
};
const UUID = "00000000-0000-4000-8000-0000000000aa";
const anotacaoIgnorar = (inicio: number, fim: number, esperado: string): Anotacao => ({ id: "00000000-0000-4000-8000-000000000001", tipo: "ignorar", inicio, fim, texto_esperado: esperado });

describe("anotações no texto do estudo", () => {
  it("'manter como texto' vale só para aquele trecho, também depois de título e dentro de itálico", () => {
    const texto = "## Leitura\n\nVeja *Jo 3:16* e depois Jo 3:16 de novo.";
    expect(html(texto).match(/data-referencia-biblica/g)).toHaveLength(2);
    const [primeira] = detectarReferencias(texto, C);
    const marcado = html(texto, suprimirOcorrencia(texto, [], primeira, ids()));
    expect(marcado.match(/data-referencia-biblica/g)).toHaveLength(1);
    expect(marcado).toContain("<em>Jo 3:16</em>");
  });

  it("anotação que não bate com o texto é ignorada: volta à detecção automática", () => {
    const texto = "Veja Jo 3:16 hoje.";
    const velha = anotacaoIgnorar(0, 4, "Isto"); // aponta para outro texto
    expect(html(texto, [velha]).match(/data-referencia-biblica/g)).toHaveLength(1);
  });
});

describe("estado do editor com anotações", () => {
  const base = () => adicionarBloco(estadoInicial({}), "texto", () => UUID);

  it("só marca 'alterado' quando as anotações mudam de verdade", () => {
    const sem = base();
    expect(editarAnotacoes(sem, UUID, [])).toBe(sem); // nada mudou
    const com = editarAnotacoes(sem, UUID, [anotacaoIgnorar(0, 4, "Jo 3")]);
    expect(com.alterado).toBe(true);
    expect(editarAnotacoes(com, UUID, [anotacaoIgnorar(0, 4, "Jo 3")])).toBe(com); // as mesmas
  });

  it("as anotações vão à parte do conteúdo: nunca entram no payload de salvar_estudo", () => {
    const estado = editarAnotacoes(editarTexto(base(), UUID, "Jo 3:16"), UUID, [anotacaoIgnorar(0, 7, "Jo 3:16")]);
    expect(montarPayload(estado).blocos[0]).toEqual({ id: UUID, tipo: "texto", texto: "Jo 3:16" });
    expect(montarReferencias(estado)).toEqual([{ blocoId: UUID, anotacoes: [anotacaoIgnorar(0, 7, "Jo 3:16")] }]);
  });

  it("só bloco de texto leva anotação, e um estudo salvo traz as dele para a tela", () => {
    const estado = estadoDeEstudo(
      { id: UUID, titulo: "T", resumo: "R", capa_id: null, capa_alt: null },
      [
        { id: UUID, tipo: "texto", texto: "Jo 3:16", referencias: [anotacaoIgnorar(0, 7, "Jo 3:16")] },
        { id: "00000000-0000-4000-8000-0000000000bb", tipo: "texto", texto: "Sem nada", referencias: "lixo" },
      ],
      [],
    );
    expect(estado.blocos[0]).toMatchObject({ anotacoes: [anotacaoIgnorar(0, 7, "Jo 3:16")] });
    expect(estado.blocos[1]).toEqual({ id: "00000000-0000-4000-8000-0000000000bb", tipo: "texto", texto: "Sem nada" }); // JSON ruim: sem anotação
  });
});
