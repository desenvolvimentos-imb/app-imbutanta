import { describe, expect, it } from "vitest";
import { formatarPercentual, percentual } from "@/lib/relatorios/percentual";
import { NUMEROS, TEXTOS, textoTotalConclusao, textoTotalQuiz, textoVezes } from "@/lib/relatorios/texto";

describe("percentuais", () => {
  it("arredonda e nunca divide por zero", () => {
    expect(percentual(7, 9)).toBe(78);
    expect(percentual(0, 5)).toBe(0);
    expect(percentual(0, 0)).toBeNull();
  });
  it("sem base nunca vira 0%", () => {
    expect(formatarPercentual(null)).toBe("—");
    expect(formatarPercentual(0)).toBe("0%");
    expect(formatarPercentual(78)).toBe("78%");
  });
});

describe("textos dos números", () => {
  it("todo número tem nome e fórmula", () => {
    for (const n of Object.values(NUMEROS)) {
      expect(n.nome.length).toBeGreaterThan(2);
      expect(n.formula.length).toBeGreaterThan(10);
    }
  });
  it("o percentual preenchido diz como foi calculado", () => {
    expect(NUMEROS.vagasPercentual.formula).toBe("vagas preenchidas ÷ vagas totais das escalas publicadas");
  });
  it("poucas pessoas não mostra número", () => {
    expect(textoTotalConclusao({ suficiente: false })).toBe("poucas pessoas para exibir totais");
    expect(textoTotalQuiz({ suficiente: false })).toBe(TEXTOS.poucasPessoas);
    expect(textoTotalConclusao({ suficiente: true, concluiram: 7, com_acesso: 24 })).toBe("7 de 24 concluíram");
    expect(textoTotalQuiz({ suficiente: true, pessoas: 6, media_percentual: 80 })).toContain("80%");
  });
  it("vezes no singular e no plural", () => {
    expect(textoVezes(1)).toBe("1 vez");
    expect(textoVezes(0)).toBe("0 vezes");
  });
  it("o aviso de comparação diz que os números não comparam o valor dos ministérios", () => {
    expect(TEXTOS.alertaComparacao).toContain("não comparam o valor dos ministérios");
  });
});
