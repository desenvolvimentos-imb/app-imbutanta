// T015 (010): a normalização da busca por título. `normalizarBusca` (aqui) e a coluna `titulo_busca` (banco) precisam
// tratar as MESMAS letras (risco R9): os pares abaixo são repetidos letra a letra em
// supabase/tests/103_busca_e_visao_estudos.test.sql. Mudou um, muda o outro.
import { describe, expect, it } from "vitest";
import { LETRAS_COM_ACENTO, LETRAS_SEM_ACENTO, escaparCuringas, normalizarBusca } from "@/lib/estudos/busca";

/** Pares entrada → saída fixados (o pgTAP 103 repete os mesmos). */
export const PARES = [
  ["Ação", "acao"],
  ["AÇÃO", "acao"],
  ["Coração", "coracao"],
  ["Pregação sobre João", "pregacao sobre joao"],
  ["100% fiel_", "100% fiel_"],
  ["a\\b", "a\\b"],
  ["Última Ceia", "ultima ceia"],
  ["Pão e Vinho", "pao e vinho"],
  ["Oração", "oracao"],
  ["Niño", "nino"],
] as const;

describe("normalizarBusca (E18)", () => {
  it.each(PARES)("%s → %s", (entrada, saida) => {
    expect(normalizarBusca(entrada)).toBe(saida);
  });

  it("a tabela de letras tem o mesmo tamanho nos dois lados e cobre maiúsculas e minúsculas", () => {
    expect([...LETRAS_COM_ACENTO].length).toBe([...LETRAS_SEM_ACENTO].length);
    for (const letra of "áàâãäéèêëíìîïóòôõöúùûüçñ") expect(LETRAS_COM_ACENTO).toContain(letra);
    for (const letra of "ÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑ") expect(LETRAS_COM_ACENTO).toContain(letra);
  });

  it("cada letra da tabela vira a letra sem acento correspondente, em minúscula", () => {
    const com = [...LETRAS_COM_ACENTO];
    const sem = [...LETRAS_SEM_ACENTO];
    com.forEach((letra, i) => expect(normalizarBusca(letra)).toBe(sem[i].toLowerCase()));
  });

  it("texto digitado com acento separado do sinal (NFD) também é normalizado", () => {
    expect(normalizarBusca("Ação")).toBe("acao");
  });

  it("apara espaços das pontas e junta espaços repetidos", () => {
    expect(normalizarBusca("  muito   espaço  ")).toBe("muito espaco");
  });
});

describe("escaparCuringas", () => {
  it("`%`, `_` e `\\` passam a valer como letras comuns no `like`", () => {
    expect(escaparCuringas("100%")).toBe("100\\%");
    expect(escaparCuringas("a_b")).toBe("a\\_b");
    expect(escaparCuringas("a\\b")).toBe("a\\\\b");
    expect(escaparCuringas("sem nada")).toBe("sem nada");
  });
});
