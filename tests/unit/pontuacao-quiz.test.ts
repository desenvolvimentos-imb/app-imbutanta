// T017: textos do resultado do quiz. A última e a melhor pontuação entram na T054 (US4).
import { describe, expect, it } from "vitest";
import { descreverPontuacao, melhorEUltima, mensagemResultado, rotuloItem, textoFaltam, textoResumo } from "@/lib/quiz/pontuacao";

describe("mensagemResultado", () => {
  it("diz 'Você acertou X de Y'", () => {
    expect(mensagemResultado(7, 10).titulo).toBe("Você acertou 7 de 10");
    expect(mensagemResultado(1, 3).titulo).toBe("Você acertou 1 de 3");
  });

  it("acerto total tem mensagem própria e acolhedora", () => {
    const m = mensagemResultado(3, 3);
    expect(m.titulo).toBe("Você acertou 3 de 3");
    expect(m.complemento).toMatch(/parabéns|muito bem/i);
  });

  it("zero acertos não reprova: convida a rever e refazer", () => {
    const m = mensagemResultado(0, 5);
    expect(m.titulo).toBe("Você acertou 0 de 5");
    expect(m.complemento).toMatch(/refaz|rev/i);
    expect(m.complemento).not.toMatch(/reprov|fracass|errou tudo|péssim/i);
  });

  it("resultado intermediário tem um incentivo curto", () => {
    expect(mensagemResultado(2, 5).complemento).toBeTruthy();
  });
});

describe("rotuloItem", () => {
  it("texto e símbolo, nunca só cor", () => {
    expect(rotuloItem(true)).toEqual({ texto: "Acertou", simbolo: "✓" });
    expect(rotuloItem(false)).toEqual({ texto: "Errou", simbolo: "✗" });
  });
});

describe("textoFaltam", () => {
  it("um número", () => {
    expect(textoFaltam([4])).toBe("Falta responder a pergunta 4.");
  });
  it("dois números, com 'e'", () => {
    expect(textoFaltam([2, 7])).toBe("Faltam responder as perguntas 2 e 7.");
  });
  it("três ou mais, com vírgulas e 'e' no fim", () => {
    expect(textoFaltam([1, 3, 5])).toBe("Faltam responder as perguntas 1, 3 e 5.");
    expect(textoFaltam([1, 2, 3, 4])).toBe("Faltam responder as perguntas 1, 2, 3 e 4.");
  });
  it("nenhuma faltando: vazio", () => {
    expect(textoFaltam([])).toBe("");
  });
});

describe("pontuações próprias: última e melhor (T054)", () => {
  const t = (acertos: number, total: number, em: string) => ({ acertos, total, em });

  it("descreve 'X de Y · data' com a data por extenso", () => {
    expect(descreverPontuacao(t(6, 10, "2026-12-04T15:00:00Z"))).toBe("6 de 10 · 4 de dezembro de 2026");
  });

  it("usa o fuso de São Paulo: 23h de São Paulo ainda é o mesmo dia", () => {
    // 2026-12-05T02:30Z = 04/12 23:30 em São Paulo (UTC-3).
    expect(descreverPontuacao(t(1, 3, "2026-12-05T02:30:00Z"))).toBe("1 de 3 · 4 de dezembro de 2026");
    // 2026-12-05T03:30Z = 05/12 00:30 em São Paulo.
    expect(descreverPontuacao(t(1, 3, "2026-12-05T03:30:00Z"))).toBe("1 de 3 · 5 de dezembro de 2026");
  });

  it("sem tentativa não há o que mostrar", () => {
    expect(melhorEUltima([])).toBeNull();
  });

  it("5, 8 e 6 de 10: última 6, melhor 8", () => {
    const r = melhorEUltima([t(5, 10, "2026-12-01T12:00:00Z"), t(8, 10, "2026-12-02T12:00:00Z"), t(6, 10, "2026-12-03T12:00:00Z")]);
    expect(r?.ultima.acertos).toBe(6);
    expect(r?.melhor.acertos).toBe(8);
  });

  it("empate no melhor fica com a mais recente, em qualquer ordem de entrada", () => {
    const lista = [t(3, 3, "2026-12-06T10:00:00Z"), t(3, 3, "2026-12-05T10:00:00Z"), t(1, 3, "2026-12-07T10:00:00Z")];
    expect(melhorEUltima(lista)?.melhor.em).toBe("2026-12-06T10:00:00Z");
    expect(melhorEUltima(lista)?.ultima.em).toBe("2026-12-07T10:00:00Z");
  });

  it("compara por proporção: 3 de 4 vence 5 de 8 e 7 de 10 vence 5 de 8", () => {
    expect(melhorEUltima([t(5, 8, "2026-12-01T10:00:00Z"), t(3, 4, "2026-12-02T10:00:00Z")])?.melhor).toEqual(t(3, 4, "2026-12-02T10:00:00Z"));
    expect(melhorEUltima([t(5, 8, "2026-12-01T10:00:00Z"), t(7, 10, "2026-12-02T10:00:00Z")])?.melhor.acertos).toBe(7);
  });

  it("totais de épocas diferentes são mostrados cada um com o seu total", () => {
    const r = melhorEUltima([t(5, 8, "2026-12-01T10:00:00Z"), t(7, 10, "2026-12-02T10:00:00Z")]);
    expect(descreverPontuacao(r!.ultima)).toContain("7 de 10");
    expect(descreverPontuacao({ ...t(5, 8, "2026-12-01T10:00:00Z") })).toContain("5 de 8");
  });
});

describe("textoResumo (T064)", () => {
  it("poucas respostas: só o aviso, nunca número", () => {
    expect(textoResumo({ suficiente: false })).toBe("Poucas respostas ainda");
    // Mesmo que um objeto malformado traga números junto de suficiente=false, eles NÃO aparecem.
    const malformado = { suficiente: false, pessoas: 2, media_percentual: 80 } as unknown as Parameters<typeof textoResumo>[0];
    expect(textoResumo(malformado)).toBe("Poucas respostas ainda");
  });

  it("com 3 ou mais: quantas pessoas e a média", () => {
    expect(textoResumo({ suficiente: true, pessoas: 3, media_percentual: 67 })).toBe("3 pessoas responderam; média de 67% de acertos");
    expect(textoResumo({ suficiente: true, pessoas: 12, media_percentual: 100 })).toBe("12 pessoas responderam; média de 100% de acertos");
  });
});
