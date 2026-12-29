// 037: o gerador monta o mês de várias formas e fica com a melhor. O que se confere: nunca fica pior que uma tentativa só, e o que a pessoa vê
// (quem está sozinho no som aparece no Áudio 1).
import { describe, expect, it } from "vitest";
import { criarContexto } from "@/lib/louvor/contexto";
import { gerar } from "@/lib/louvor/gerar";
import type { DadosLouvor, ResultadoGeracao } from "@/lib/louvor/tipos";
import { cenarioAleatorio, criarCenario, criarSorteio } from "./fabrica";

const SEMENTES = 40;

/** Vagas principais vazias, cultos sem ninguém no som e participações acima do limite. */
function placar(dados: DadosLouvor, r: ResultadoGeracao): [number, number, number] {
  const ctx = criarContexto(dados);
  const audio = dados.funcoes.find((f) => f.nome === "Áudio")!.id;
  const vezes = new Map<string, number>();
  let vazias = 0;
  let semSom = 0;
  for (const e of r.escalas) {
    vazias += e.vagas.filter((v) => v.pessoaId === null && v.funcaoId !== audio && v.rotulo !== "Vocal 3").length;
    if (e.vagas.every((v) => v.funcaoId !== audio || v.pessoaId === null)) semSom++;
    for (const p of new Set(e.vagas.map((v) => v.pessoaId))) if (p) vezes.set(p, (vezes.get(p) ?? 0) + 1);
  }
  const acima = [...vezes].reduce((t, [p, n]) => t + Math.max(0, n - (ctx.limitePreferido(p) ?? n)), 0);
  return [vazias, semSom, acima];
}

describe("várias tentativas", () => {
  it(`em ${SEMENTES} meses simulados, nunca deixa mais vagas vazias, e no total passa menos do limite`, () => {
    let [umaSo, varias] = [0, 0];
    for (let semente = 1; semente <= SEMENTES; semente++) {
      const c = cenarioAleatorio(criarSorteio(semente), { pessoas: [14, 26], datas: [4, 5] });
      c.dados.escalas = [];
      const [antes, depois] = [placar(c.dados, gerar(c.dados, c.pedido, { tentativas: 1 })), placar(c.dados, gerar(c.dados, c.pedido))];
      expect(depois[0], `semente ${semente}: vagas vazias`).toBeLessThanOrEqual(antes[0]);
      umaSo += antes[2];
      varias += depois[2];
    }
    expect(varias).toBeLessThanOrEqual(umaSo);
  }, 60_000);

  it("quem está sozinho no som aparece no Áudio 1", () => {
    const c = criarCenario({ pessoas: [{ nome: "Pessoa 01", sexo: "masculino", aptidoes: ["Áudio"] }] });
    for (const e of gerar(c.dados, c.pedido).escalas) {
      const [a1, a2] = ["Áudio 1", "Áudio 2"].map((r) => e.vagas.find((v) => v.rotulo === r)!.pessoaId);
      if (a2 !== null) expect(a1).not.toBeNull();
    }
  });
});
