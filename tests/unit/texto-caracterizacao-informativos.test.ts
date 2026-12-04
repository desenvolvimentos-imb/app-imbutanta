// T009 (010): teste de CARACTERIZAÇÃO. Compara a saída ATUAL do interpretador de texto com a gravada ANTES de
// os estudos acrescentarem título e itálico (`tests/unit/apoio/texto-caracterizacao-informativos.json`, gerada com
// o código antigo). Com as opções desligadas (o padrão dos informativos e da página pública) nada pode mudar:
// se este teste ficar vermelho, a mudança vazou para os informativos já publicados.
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { gerarTrecho, interpretarTexto, limparTexto, temTextoVisivel } from "@/lib/informativos/texto";
import { TEXTOS_CARACTERIZACAO } from "./apoio/textos-caracterizacao";

type Gravacao = { entrada: string; limpo: string; visivel: boolean; arvore: unknown; trecho: string };

const gravado: Gravacao[] = JSON.parse(
  readFileSync(path.join(__dirname, "apoio/texto-caracterizacao-informativos.json"), "utf8"),
);

describe("caracterização do texto dos informativos (opções desligadas)", () => {
  it("a gravação cobre exatamente os textos de hoje (ninguém apagou um caso para o teste passar)", () => {
    expect(gravado.map((g) => g.entrada)).toEqual(TEXTOS_CARACTERIZACAO);
  });

  it.each(TEXTOS_CARACTERIZACAO.map((t, i) => [i, t] as const))("texto %i: mesma saída de antes", (i, entrada) => {
    const antes = gravado[i];
    const limpo = limparTexto(entrada);
    expect(limpo).toBe(antes.limpo);
    expect(temTextoVisivel(entrada)).toBe(antes.visivel);
    expect(interpretarTexto(limpo)).toEqual(antes.arvore);
    expect(gerarTrecho(limpo)).toBe(antes.trecho);
  });

  it("`## x` e `*x*` continuam sendo texto puro nos informativos", () => {
    expect(JSON.stringify(interpretarTexto("## x"))).not.toContain("titulo");
    expect(JSON.stringify(interpretarTexto("*x*"))).not.toContain("italico");
  });
});
