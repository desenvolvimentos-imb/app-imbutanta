// Feature 016: o Salvar do editor com imagens novas (uma por chamada, retomada sem reenviar, reenvio único se a pendente sumiu).
import { describe, expect, it, vi } from "vitest";
import { definirImagemAlternativa, definirImagemPergunta, novoQuiz, type EditorQuiz } from "@/lib/quiz/editor";
import { salvarQuizComImagens } from "@/lib/quiz/salvar-cliente";
import type { ImagemQuizLocal } from "@/lib/quiz/imagem";

const local = {} as ImagemQuizLocal;
function quizComDuas(): { q: EditorQuiz; ids: string[] } {
  let q = novoQuiz();
  q = definirImagemPergunta(q, q[0].id, { id: "L1", descricao: "d1", largura: 10, altura: 10 });
  q = definirImagemAlternativa(q, q[0].id, q[0].alternativas[0].id, { id: "L2", descricao: "d2", largura: 10, altura: 10 });
  return { q, ids: ["L1", "L2"] };
}

describe("salvarQuizComImagens", () => {
  it("sobe uma imagem por chamada e salva com os ids do servidor", async () => {
    const { q } = quizComDuas();
    let n = 0;
    const enviarImagem = vi.fn(async () => ({ ok: true as const, id: `S${++n}` }));
    const salvarQuiz = vi.fn(async (...args: unknown[]) => (void args, { ok: true as const, quizId: "q1" }));
    const r = await salvarQuizComImagens({ quiz: q, locais: { L1: local, L2: local }, enviadas: {}, acoes: { enviarImagem, salvarQuiz } });
    expect(r.ok).toBe(true);
    expect(enviarImagem).toHaveBeenCalledTimes(2);
    const enviado = JSON.stringify(salvarQuiz.mock.calls[0][0]);
    expect(enviado).toContain("S1");
    expect(enviado).toContain("S2");
    expect(enviado).not.toContain("L1");
  });

  it("falha no meio: guarda o que já subiu e a nova tentativa não reenvia", async () => {
    const { q } = quizComDuas();
    const salvarQuiz = vi.fn(async () => ({ ok: true as const, quizId: "q1" }));
    let chamadas = 0;
    const enviarImagem = vi.fn(async () => (++chamadas === 2 ? { ok: false as const, erro: "ruim", codigo: "imagem_invalida" } : { ok: true as const, id: "S1" }));
    const r1 = await salvarQuizComImagens({ quiz: q, locais: { L1: local, L2: local }, enviadas: {}, acoes: { enviarImagem, salvarQuiz } });
    expect(r1.ok).toBe(false);
    expect(r1.enviadas).toEqual({ L1: "S1" });
    expect(salvarQuiz).not.toHaveBeenCalled();
    const r2 = await salvarQuizComImagens({ quiz: q, locais: { L1: local, L2: local }, enviadas: r1.enviadas, acoes: { enviarImagem: vi.fn(async () => ({ ok: true as const, id: "S2" })), salvarQuiz } });
    expect(r2.ok).toBe(true);
  });

  it("erro de rede vira mensagem clara", async () => {
    const { q } = quizComDuas();
    const r = await salvarQuizComImagens({ quiz: q, locais: { L1: local }, enviadas: {}, acoes: { enviarImagem: async () => { throw new Error("x"); }, salvarQuiz: vi.fn() } });
    expect(r).toMatchObject({ ok: false, codigo: "rede" });
  });

  it("pendente expirada: reenvia uma vez e depois devolve o erro", async () => {
    const { q } = quizComDuas();
    const enviarImagem = vi.fn(async () => ({ ok: true as const, id: "S" }));
    const salvarQuiz = vi.fn(async () => ({ ok: false as const, erro: "sumiu", codigo: "imagem_nao_encontrada" }));
    const r = await salvarQuizComImagens({ quiz: q, locais: { L1: local, L2: local }, enviadas: {}, acoes: { enviarImagem, salvarQuiz } });
    expect(r.ok).toBe(false);
    expect(salvarQuiz).toHaveBeenCalledTimes(2);
    expect(enviarImagem).toHaveBeenCalledTimes(4);
  });
});
