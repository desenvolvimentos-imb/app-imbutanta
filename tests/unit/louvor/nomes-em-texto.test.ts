// T017 (006): conferência de nomes de pessoas em texto livre (observações das regras). Só nomes FICTÍCIOS.
import { describe, expect, it } from "vitest";
import { citaNomeDePessoa } from "@/lib/louvor/nomes-em-texto";

const NOMES = ["Zélia Quintana Prado", "Ênio Valadares", "Pessoa 07"];

describe("citaNomeDePessoa", () => {
  it("acha a palavra de nome de participante, sem considerar acento nem caixa", () => {
    expect(citaNomeDePessoa("Evita sobrecarregar a ZÉLIA", NOMES)).toBe("zelia");
    expect(citaNomeDePessoa("pedido do enio para o mês", NOMES)).toBe("enio");
    expect(citaNomeDePessoa("Família Quintâna", ["Dora Quintana"])).toBe("quintana");
  });

  it("não acusa texto sem nomes, nem palavras do próprio vocabulário das regras", () => {
    expect(citaNomeDePessoa("Evita sobrecarregar quem já serviu duas vezes no mês.", NOMES)).toBeNull();
    // “pessoa” aparece nos textos das regras, então "Pessoa 07" não faz a palavra "pessoa" virar nome
    expect(citaNomeDePessoa("o limite é por pessoa no mês", NOMES)).toBeNull();
  });

  it("só conta palavra inteira de 4 ou mais letras", () => {
    expect(citaNomeDePessoa("zelia", ["Ana Zélia"])).toBe("zelia");
    expect(citaNomeDePessoa("zelias e martelo", ["Zélia Lima"])).toBeNull(); // palavra inteira
    expect(citaNomeDePessoa("ana vai", ["Ana Lima"])).toBeNull(); // 3 letras
    expect(citaNomeDePessoa("de da do", ["De Da Do"])).toBeNull();
  });

  it("ignora o vocabulário permitido (nomes de função) mesmo que alguém tenha esse nome", () => {
    expect(citaNomeDePessoa("A função Audio fica", ["Áudio Tavares"], ["Áudio"])).toBeNull();
    expect(citaNomeDePessoa("A função Audio fica com Tavares", ["Áudio Tavares"], ["Áudio"])).toBe("tavares");
  });
});
