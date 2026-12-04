// T011: validação da FORMA dos dados do quiz antes de chamar o banco. A regra final (completude, gabarito, limites)
// também está no banco; aqui se barra lixo e se devolve mensagem em português.
import { describe, expect, it } from "vitest";
import {
  validarId,
  validarPerguntasParaSalvar,
  validarRespostas,
  validarTentativa,
} from "@/lib/quiz/validacao";

const U = (n: number) => `00000000-0000-0000-0000-${String(n).padStart(12, "0")}`;
const pergunta = (n: number, extra: object = {}) => ({
  id: U(n),
  enunciado: `Pergunta ${n}?`,
  explicacao: null,
  alternativas: [
    { id: U(100 + n * 10 + 1), texto: "A" },
    { id: U(100 + n * 10 + 2), texto: "B" },
  ],
  correta_id: U(100 + n * 10 + 1),
  ...extra,
});

describe("validarId", () => {
  it("aceita uuid e recusa o resto", () => {
    expect(validarId(U(1))).toEqual({ ok: true, valor: U(1) });
    expect(validarId("abc").ok).toBe(false);
    expect(validarId(undefined).ok).toBe(false);
  });
});

describe("validarPerguntasParaSalvar", () => {
  it("aceita um quiz bem formado e apara os espaços das pontas", () => {
    const r = validarPerguntasParaSalvar([pergunta(1, { enunciado: "  Quem?  " })]);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.valor[0].enunciado).toBe("Quem?");
  });

  it("aceita texto vazio e sem correta: é rascunho", () => {
    const r = validarPerguntasParaSalvar([pergunta(1, { enunciado: "", correta_id: null })]);
    expect(r.ok).toBe(true);
  });

  it("recusa mais de 20 perguntas e mais de 5 alternativas", () => {
    const muitas = Array.from({ length: 21 }, (_, i) => pergunta(i + 1));
    expect(validarPerguntasParaSalvar(muitas)).toEqual({ ok: false, mensagem: "Um quiz pode ter no máximo 20 perguntas." });
    const alts = Array.from({ length: 6 }, (_, i) => ({ id: U(500 + i), texto: "x" }));
    expect(validarPerguntasParaSalvar([pergunta(1, { alternativas: alts })])).toEqual({
      ok: false,
      mensagem: "Cada pergunta pode ter no máximo 5 alternativas.",
    });
  });

  it("recusa textos acima dos limites, dizendo qual", () => {
    const a = validarPerguntasParaSalvar([pergunta(1, { enunciado: "a".repeat(301) })]);
    expect(a).toEqual({ ok: false, mensagem: "Pergunta 1: o enunciado pode ter no máximo 300 caracteres." });
    const b = validarPerguntasParaSalvar([pergunta(2, { alternativas: [{ id: U(1), texto: "a".repeat(151) }] })]);
    expect(b.ok).toBe(false);
    const c = validarPerguntasParaSalvar([pergunta(1, { explicacao: "a".repeat(501) })]);
    expect(c).toEqual({ ok: false, mensagem: "Pergunta 1: a explicação pode ter no máximo 500 caracteres." });
  });

  it("aceita os limites exatos", () => {
    const r = validarPerguntasParaSalvar(
      Array.from({ length: 20 }, (_, i) =>
        pergunta(i + 1, { enunciado: "a".repeat(300), explicacao: "b".repeat(500) }),
      ),
    );
    expect(r.ok).toBe(true);
  });

  it("recusa ids repetidos, ids que não são uuid e correta de outra pergunta", () => {
    expect(validarPerguntasParaSalvar([pergunta(1), pergunta(1)]).ok).toBe(false);
    expect(validarPerguntasParaSalvar([pergunta(1, { id: "x" })]).ok).toBe(false);
    expect(validarPerguntasParaSalvar([pergunta(1, { correta_id: U(999) })]).ok).toBe(false);
  });

  it("recusa o que não é lista", () => {
    expect(validarPerguntasParaSalvar(null).ok).toBe(false);
    expect(validarPerguntasParaSalvar("x").ok).toBe(false);
  });
});

describe("validarRespostas", () => {
  const r = (p: number, a: number) => ({ pergunta_id: U(p), alternativa_id: U(a) });

  it("aceita uma resposta por pergunta", () => {
    expect(validarRespostas([r(1, 11), r(2, 21)]).ok).toBe(true);
  });

  it("recusa vazio, pergunta repetida, ids ruins e mais de 20", () => {
    expect(validarRespostas([]).ok).toBe(false);
    expect(validarRespostas([r(1, 11), r(1, 12)]).ok).toBe(false);
    expect(validarRespostas([{ pergunta_id: "x", alternativa_id: U(1) }]).ok).toBe(false);
    expect(validarRespostas(Array.from({ length: 21 }, (_, i) => r(i + 1, i + 100))).ok).toBe(false);
  });
});

describe("validarTentativa", () => {
  const base = { quizId: U(1), versao: U(2), tentativaId: U(3), respostas: [{ pergunta_id: U(4), alternativa_id: U(5) }] };

  it("aceita uma tentativa completa", () => {
    expect(validarTentativa(base).ok).toBe(true);
  });

  it("recusa qualquer identificador que não seja uuid", () => {
    expect(validarTentativa({ ...base, quizId: "x" }).ok).toBe(false);
    expect(validarTentativa({ ...base, versao: "x" }).ok).toBe(false);
    expect(validarTentativa({ ...base, tentativaId: "x" }).ok).toBe(false);
  });
});
