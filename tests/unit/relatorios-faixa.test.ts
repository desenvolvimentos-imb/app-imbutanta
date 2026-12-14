// 028 (História 11): a faixa de cartões-resumo dos relatórios, com colunas fixas por largura, sem cartão sozinho nem buraco.
import { describe, expect, it } from "vitest";
import { colunasDaFaixa, MAXIMO_DE_COLUNAS, type LarguraDaFaixa } from "@/lib/relatorios/faixa";

const LARGURAS: LarguraDaFaixa[] = ["md", "lg", "xl", "doisXl"];

describe("faixa de cartões dos relatórios", () => {
  it("18 cartões: 2, 3 e 6 colunas em md, lg e 2xl (3 em xl), todas com divisão exata", () => {
    const { colunas } = colunasDaFaixa(18);
    expect(colunas).toEqual({ md: 2, lg: 3, xl: 3, doisXl: 6 });
    for (const l of LARGURAS) expect(18 % colunas[l], l).toBe(0);
  });

  it("escolhe a maior quantidade permitida que divide o total", () => {
    expect(colunasDaFaixa(12).colunas).toEqual({ md: 2, lg: 3, xl: 4, doisXl: 6 });
    expect(colunasDaFaixa(16).colunas).toEqual({ md: 2, lg: 2, xl: 4, doisXl: 4 });
    expect(colunasDaFaixa(14).colunas).toEqual({ md: 2, lg: 2, xl: 2, doisXl: 2 });
  });

  it("nunca passa do máximo da largura nem de uma coluna por cartão", () => {
    for (let total = 0; total <= 40; total++) {
      const { colunas } = colunasDaFaixa(total);
      for (const l of LARGURAS) {
        expect(colunas[l], `${total} em ${l}`).toBeGreaterThanOrEqual(1);
        expect(colunas[l], `${total} em ${l}`).toBeLessThanOrEqual(MAXIMO_DE_COLUNAS[l]);
        expect(colunas[l], `${total} em ${l}`).toBeLessThanOrEqual(Math.max(1, total));
      }
    }
  });

  it("se existe divisão exata de 2 colunas ou mais, a última linha nunca tem cartão sozinho", () => {
    for (let total = 2; total <= 40; total++) {
      const { colunas } = colunasDaFaixa(total);
      for (const l of LARGURAS) {
        const limite = Math.min(MAXIMO_DE_COLUNAS[l], total);
        const existeDivisao = Array.from({ length: limite - 1 }, (_, i) => i + 2).some((c) => total % c === 0);
        if (existeDivisao) expect(total % colunas[l], `${total} em ${l} deve dividir`).toBe(0);
      }
    }
  });

  it("sem divisão exata, a última linha estica e fica o mais cheia possível (7: 4 colunas em xl, com 3 + 4)", () => {
    expect(colunasDaFaixa(7).colunas).toEqual({ md: 2, lg: 2, xl: 4, doisXl: 4 });
    expect(colunasDaFaixa(5).colunas).toEqual({ md: 2, lg: 3, xl: 3, doisXl: 5 });
  });

  it("1 e 0 cartões ficam numa coluna, sem exceção", () => {
    for (const total of [1, 0]) {
      expect(colunasDaFaixa(total).colunas).toEqual({ md: 1, lg: 1, xl: 1, doisXl: 1 });
    }
    expect(() => colunasDaFaixa(-3)).not.toThrow();
    expect(() => colunasDaFaixa(Number.NaN)).not.toThrow();
  });

  it("devolve classes literais para cada largura, todas com prefixo (o celular e a impressão não mudam)", () => {
    const { classes } = colunasDaFaixa(18);
    const lista = classes.split(" ");
    expect(lista.length).toBe(6);
    for (const c of lista) expect(c, c).toMatch(/^(md|lg|xl|2xl):/);
    expect(classes).toContain("md:[&_[data-grupo-da-faixa]>*]:basis-[calc((100%_-_0.75rem)/2_-_1px)]");
    expect(classes).toContain("2xl:[&_[data-grupo-da-faixa]>*]:basis-[calc((100%_-_3.75rem)/6_-_1px)]");
  });
});
