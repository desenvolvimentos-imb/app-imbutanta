// Feature 016: endereço, espaço reservado e quais imagens carregar na tela do leitor.
import { describe, expect, it } from "vitest";
import { estiloDoEspaco, idsDasImagens, perguntasACarregar, perguntaTemImagem, urlDaImagem } from "@/lib/quiz/imagem-leitor";
import type { PerguntaParaResponder } from "@/lib/quiz/consultas";

const pergunta = (extra: Partial<PerguntaParaResponder> = {}): PerguntaParaResponder =>
  ({ id: "p", enunciado: "?", alternativas: [{ id: "a1", texto: "A" }, { id: "a2", texto: "B" }], ...extra }) as PerguntaParaResponder;
const img = (id: string) => ({ id, descricao: "d", largura: 400, altura: 300 });

describe("imagem do quiz na tela do leitor", () => {
  it("monta o endereço e muda na nova tentativa", () => {
    expect(urlDaImagem("e1", "i1", "leitura")).toBe("/estudos/e1/quiz/imagem/i1?t=leitura");
    expect(urlDaImagem("e1", "i1", "miniatura", 2)).toBe("/estudos/e1/quiz/imagem/i1?t=miniatura&r=2");
  });
  it("reserva o espaço com a proporção real e sem esticar", () => {
    const e = estiloDoEspaco({ largura: 400, altura: 300 });
    expect(e.aspectRatio).toBe("400 / 300");
    expect(e.maxWidth).toContain("400px");
    expect(e.maxWidth).toContain("100%");
  });
  it("sabe se a pergunta tem imagem e quais ids", () => {
    expect(perguntaTemImagem(pergunta())).toBe(false);
    const p = pergunta({ imagem: img("i1"), alternativas: [{ id: "a1", texto: "A", imagem: img("i2") }, { id: "a2", texto: "B" }] });
    expect(perguntaTemImagem(p)).toBe(true);
    expect(idsDasImagens(p)).toEqual(["i1", "i2"]);
    expect(idsDasImagens(undefined)).toEqual([]);
  });
  it("carrega só a pergunta atual e a seguinte", () => {
    expect(perguntasACarregar(0, 5)).toEqual([0, 1]);
    expect(perguntasACarregar(4, 5)).toEqual([4]);
    expect(perguntasACarregar(0, 1)).toEqual([0]);
  });
});
