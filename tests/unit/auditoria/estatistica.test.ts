// Auditoria (009): estatística das medições. Um número errado aqui produziria uma "melhoria" falsa,
// então a mediana, a faixa e a regra "só conta se for maior que as duas faixas" são testadas à parte.
// Todos os valores abaixo são fictícios.
import { describe, expect, it } from "vitest";
import {
  REPETICOES_MINIMAS,
  faixaDe,
  mediana,
  repeticoesSuficientes,
  resumir,
  variacaoPercentual,
  veredito,
} from "../../../scripts/auditoria/lib/estatistica";

describe("mediana", () => {
  it("pega o valor do meio quando a quantidade é ímpar", () => {
    expect(mediana([30, 10, 20])).toBe(20);
  });

  it("faz a média dos dois do meio quando a quantidade é par", () => {
    expect(mediana([40, 10, 30, 20])).toBe(25);
  });

  it("aceita uma única repetição", () => {
    expect(mediana([7])).toBe(7);
  });

  it("não altera a lista recebida", () => {
    const valores = [3, 1, 2];
    mediana(valores);
    expect(valores).toEqual([3, 1, 2]);
  });

  it("recusa lista vazia em vez de inventar um número", () => {
    expect(() => mediana([])).toThrow();
  });
});

describe("faixaDe", () => {
  it("devolve o menor e o maior valor das repetições", () => {
    expect(faixaDe([50, 10, 90, 30])).toEqual({ min: 10, max: 90 });
  });

  it("recusa lista vazia", () => {
    expect(() => faixaDe([])).toThrow();
  });
});

describe("resumir", () => {
  it("junta mediana, faixa e quantidade de repetições", () => {
    expect(resumir([100, 120, 110, 130, 90])).toEqual({
      valor: 110,
      faixa: { min: 90, max: 130 },
      repeticoes: 5,
    });
  });
});

describe("repeticoesSuficientes", () => {
  it("exige pelo menos 5 repetições para tempo e bytes de tela", () => {
    expect(REPETICOES_MINIMAS).toBe(5);
    expect(repeticoesSuficientes(4, false)).toBe(false);
    expect(repeticoesSuficientes(5, false)).toBe(true);
    expect(repeticoesSuficientes(9, false)).toBe(true);
  });

  it("aceita 1 repetição quando a contagem é exata (nº de chamadas não varia com o relógio)", () => {
    expect(repeticoesSuficientes(1, true)).toBe(true);
  });

  it("nunca aceita zero repetições", () => {
    expect(repeticoesSuficientes(0, true)).toBe(false);
    expect(repeticoesSuficientes(0, false)).toBe(false);
  });
});

describe("veredito: a melhoria só conta se a diferença for maior que as duas faixas", () => {
  it("ganho claro: a diferença supera as duas faixas → melhorou", () => {
    const antes = { valor: 1000, faixa: { min: 900, max: 1100 } }; // largura 200
    const depois = { valor: 500, faixa: { min: 450, max: 550 } }; // largura 100
    expect(veredito(antes, depois)).toBe("melhorou");
  });

  it("ganho dentro da faixa: parece melhor, mas é ruído → sem ganho medido", () => {
    const antes = { valor: 1000, faixa: { min: 900, max: 1100 } };
    const depois = { valor: 950, faixa: { min: 900, max: 1000 } };
    expect(veredito(antes, depois)).toBe("sem ganho medido");
  });

  it("piora clara → piorou", () => {
    const antes = { valor: 500, faixa: { min: 450, max: 550 } };
    const depois = { valor: 1000, faixa: { min: 900, max: 1100 } };
    expect(veredito(antes, depois)).toBe("piorou");
  });

  it("piora dentro da faixa também é ruído → sem ganho medido", () => {
    const antes = { valor: 1000, faixa: { min: 900, max: 1100 } };
    const depois = { valor: 1050, faixa: { min: 980, max: 1120 } };
    expect(veredito(antes, depois)).toBe("sem ganho medido");
  });

  it("faixas que se tocam não bastam, mesmo com a mediana menor", () => {
    const antes = { valor: 100, faixa: { min: 95, max: 105 } }; // largura 10
    const depois = { valor: 90, faixa: { min: 85, max: 95 } }; // largura 10; a diferença (10) não é MAIOR
    expect(veredito(antes, depois)).toBe("sem ganho medido");
  });

  it("vale a maior das duas faixas: superar só a mais estreita não basta", () => {
    const antes = { valor: 100, faixa: { min: 98, max: 108 } }; // largura 10
    const depois = { valor: 50, faixa: { min: 0, max: 100 } }; // largura 100; diferença 50 < 100
    expect(veredito(antes, depois)).toBe("sem ganho medido");
  });

  it("medianas iguais → sem ganho medido", () => {
    const igual = { valor: 300, faixa: { min: 290, max: 310 } };
    expect(veredito(igual, igual)).toBe("sem ganho medido");
  });

  it("contagem exata não tem ruído: qualquer diferença conta", () => {
    expect(veredito({ valor: 5, exata: true }, { valor: 2, exata: true })).toBe("melhorou");
    expect(veredito({ valor: 2, exata: true }, { valor: 5, exata: true })).toBe("piorou");
    expect(veredito({ valor: 5, exata: true }, { valor: 5, exata: true })).toBe("sem ganho medido");
  });

  it("recusa medição não exata sem faixa (sem faixa não há como separar ganho de ruído)", () => {
    expect(() => veredito({ valor: 10 }, { valor: 5, faixa: { min: 4, max: 6 } })).toThrow();
  });
});

describe("variacaoPercentual", () => {
  it("calcula a variação em relação ao antes (negativa = diminuiu)", () => {
    expect(variacaoPercentual(200, 150)).toBe(-25);
    expect(variacaoPercentual(100, 110)).toBe(10);
  });

  it("devolve null quando o antes é zero (não existe percentual de zero)", () => {
    expect(variacaoPercentual(0, 5)).toBeNull();
  });
});
