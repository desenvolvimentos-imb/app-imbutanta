// 037: as regras em frases nos Ajustes.
import { describe, expect, it } from "vitest";
import { linhasDeAjuste, oQueSempreVale } from "@/lib/louvor/ajustes";
import { regrasPadraoDoConjunto } from "@/lib/louvor/regras-padrao";
import type { RegraDoConjunto } from "@/lib/louvor/tipos";

const com = (codigo: string, mudanca: Partial<RegraDoConjunto>) => regrasPadraoDoConjunto().map((r) => (r.codigo === codigo ? { ...r, ...mudanca } : r));

describe("linhasDeAjuste", () => {
  it("as regras padrão viram cinco linhas com o número ao lado", () => {
    expect(linhasDeAjuste(regrasPadraoDoConjunto()).map((l) => `${l.titulo}: ${l.valor}`)).toEqual([
      "Cada pessoa serve até: 2 vezes no mês; passa se faltar gente",
      "Vocal 3 serve até: 1 vez no mês",
      "Ministro e vocais: 2 mulheres e 1 homem",
      "Áudio: 2 pessoas; se faltar gente, aceita 1",
      "Famílias servem juntas, se der: Sim",
    ]);
  });

  it("o valor de hoje está sempre entre as opções", () => {
    const linhas = linhasDeAjuste(com("limite_mensal", { parametros: { escopo: "pessoa", preferido: 8, pode_ultrapassar_para: [] } }));
    for (const c of linhas.flatMap((l) => l.campos)) expect(c.opcoes.map((o) => o.valor), c.rotulo).toContain(c.valor);
  });

  it("o limite de função tirado some; a família desligada continua, com “Não”", () => {
    expect(linhasDeAjuste(com("vocal3_complementar", { ativa: false })).some((l) => l.titulo.startsWith("Vocal 3"))).toBe(false);
    expect(linhasDeAjuste(com("afinidade_familiar", { ativa: false })).at(-1)?.valor).toBe("Não");
  });
});

it("o que sempre vale: frases curtas, sem a regra que não muda nada", () => {
  const frases = oQueSempreVale(regrasPadraoDoConjunto());
  expect(frases).toContain("Quem é de Vocal 3 não ocupa Ministro de Louvor, Vocal 1 e Vocal 2.");
  expect(frases).toContain("Cada pessoa faz uma função por culto, a não ser que haja um combinado.");
  expect(frases.join(" ")).not.toMatch(/disputada/);
});
