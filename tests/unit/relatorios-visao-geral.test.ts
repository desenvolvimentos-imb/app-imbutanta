import { describe, expect, it } from "vitest";
import type { LinhaVisaoGeral } from "@/lib/relatorios/tipos";
import { ordenarVisaoGeral } from "@/lib/relatorios/visao-geral";

const m = (nome: string, preenchidas: number, pendentes: number, trocas: number): LinhaVisaoGeral => ({
  ministerio_id: nome, nome, vagas_preenchidas: preenchidas, vagas_total: 10, respostas_pendentes: pendentes, trocas_em_aberto: trocas,
});
const linhas = [m("Zeta", 9, 0, 0), m("Alfa", 2, 5, 3), m("Meio", 5, 5, 1)];

describe("visão geral dos ministérios", () => {
  it("a ordem inicial é alfabética", () => {
    expect(ordenarVisaoGeral(linhas, "alfabetica").map((l) => l.nome)).toEqual(["Alfa", "Meio", "Zeta"]);
  });
  it("ordenar por um número é escolha de quem consulta e o empate volta ao nome", () => {
    expect(ordenarVisaoGeral(linhas, "pendentes").map((l) => l.nome)).toEqual(["Alfa", "Meio", "Zeta"]);
    expect(ordenarVisaoGeral(linhas, "trocas").map((l) => l.nome)).toEqual(["Alfa", "Meio", "Zeta"]);
    expect(ordenarVisaoGeral(linhas, "vagas").map((l) => l.nome)).toEqual(["Alfa", "Meio", "Zeta"]);
    expect(ordenarVisaoGeral([m("B", 1, 1, 1), m("A", 1, 3, 1), m("C", 1, 3, 1)], "pendentes").map((l) => l.nome)).toEqual(["A", "C", "B"]);
  });
  it("não muda a lista original", () => {
    const copia = [...linhas];
    ordenarVisaoGeral(linhas, "vagas");
    expect(linhas).toEqual(copia);
  });
});
