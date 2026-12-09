// Feature 016: validação da forma das imagens antes de chamar o banco (a regra final também está no banco).
import { describe, expect, it } from "vitest";
import { validarPerguntasParaSalvar } from "@/lib/quiz/validacao";
import { MAX_DESCRICAO_IMAGEM } from "@/lib/quiz/limites";

const U = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const pergunta = (n: number, extra: object = {}, imagemAlt?: object) => ({
  id: U(n),
  enunciado: `Pergunta ${n}?`,
  explicacao: null,
  alternativas: [
    { id: U(100 + n * 10 + 1), texto: "A", ...(imagemAlt ? { imagem: imagemAlt } : {}) },
    { id: U(100 + n * 10 + 2), texto: "B" },
  ],
  correta_id: U(100 + n * 10 + 1),
  ...extra,
});
const imagem = (n: number, descricao = "Mapa fictício") => ({ id: U(900 + n), descricao });

describe("validarPerguntasParaSalvar com imagens", () => {
  it("aceita quiz sem imagem (formato antigo) e com imagem", () => {
    expect(validarPerguntasParaSalvar([pergunta(1)]).ok).toBe(true);
    expect(validarPerguntasParaSalvar([pergunta(1, { imagem: imagem(1) }, imagem(2))]).ok).toBe(true);
  });
  it("recusa descrição vazia ou só com espaços, dizendo para quem ela serve", () => {
    for (const d of ["", "   "]) {
      const r = validarPerguntasParaSalvar([pergunta(1, { imagem: imagem(1, d) })]);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.mensagem).toMatch(/leitor de tela/);
    }
  });
  it("recusa descrição longa demais", () => {
    const r = validarPerguntasParaSalvar([pergunta(1, { imagem: imagem(1, "x".repeat(MAX_DESCRICAO_IMAGEM + 1)) })]);
    expect(r.ok).toBe(false);
  });
  it("recusa a mesma imagem usada duas vezes", () => {
    const r = validarPerguntasParaSalvar([pergunta(1, { imagem: imagem(1) }, imagem(1))]);
    expect(r.ok).toBe(false);
  });
  it("recusa mais imagens que o limite do quiz", () => {
    const perguntas = Array.from({ length: 16 }, (_, i) => pergunta(i + 1, { imagem: imagem(i * 2 + 1) }, imagem(i * 2 + 2)));
    const r = validarPerguntasParaSalvar(perguntas);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.mensagem).toMatch(/no máximo 30 imagens/);
  });
});
