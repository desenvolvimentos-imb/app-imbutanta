// T010: tradução dos códigos de erro do banco para as mensagens do quiz (contracts/rotas.md, "Mensagens").
import { describe, expect, it } from "vitest";
import { lerDetalheQuizInvalido, mensagemQuizInvalido, traduzirErroQuiz } from "@/lib/quiz/erros";

const erro = (message: string, details?: string) => ({ message, details });

describe("traduzirErroQuiz", () => {
  it("traduz quiz_mudou com a frase combinada", () => {
    expect(traduzirErroQuiz(erro("quiz_mudou"))).toBe(
      "Este quiz foi alterado enquanto você respondia. Suas respostas não foram contadas. Você pode começar de novo.",
    );
  });

  it("sem_permissao ao enviar diz que o acesso acabou; fora do envio é a mensagem geral", () => {
    expect(traduzirErroQuiz(erro("sem_permissao"), "envio")).toBe(
      "Você não tem mais acesso a este estudo. Suas respostas não foram guardadas.",
    );
    expect(traduzirErroQuiz(erro("sem_permissao"))).toBe("Você não tem permissão para esta ação.");
  });

  it("traduz os códigos próprios do quiz", () => {
    expect(traduzirErroQuiz(erro("quiz_publicado"))).toBe("Volte o quiz a rascunho para editar as perguntas.");
    expect(traduzirErroQuiz(erro("limite_perguntas"))).toBe("Um quiz pode ter no máximo 20 perguntas.");
    expect(traduzirErroQuiz(erro("limite_alternativas"))).toBe("Cada pergunta pode ter no máximo 5 alternativas.");
    expect(traduzirErroQuiz(erro("ministerio_inativo"))).toBe(
      "O ministério está desativado; reative-o para publicar o quiz.",
    );
    expect(traduzirErroQuiz(erro("transicao_invalida"))).toBe("Esta ação não é possível na situação atual do quiz.");
    expect(traduzirErroQuiz(erro("nao_encontrado"))).toBe("Quiz não encontrado.");
    expect(traduzirErroQuiz(erro("respostas_incompletas"))).toMatch(/responder/);
    expect(traduzirErroQuiz(erro("resposta_invalida"))).toMatch(/comece/i);
    expect(traduzirErroQuiz(erro("tentativa_invalida"))).toMatch(/comece/i);
  });

  it("quiz_invalido usa o detalhe pergunta e campo", () => {
    expect(traduzirErroQuiz(erro("quiz_invalido", "pergunta=3;campo=enunciado"))).toBe("Pergunta 3: falta o enunciado.");
    expect(traduzirErroQuiz(erro("quiz_invalido"))).toBe("O quiz não está completo.");
  });

  it("texto_muito_longo diz o campo e o limite", () => {
    expect(traduzirErroQuiz(erro("texto_muito_longo", "pergunta=2;campo=enunciado"))).toBe(
      "Pergunta 2: o enunciado pode ter no máximo 300 caracteres.",
    );
    expect(traduzirErroQuiz(erro("texto_muito_longo", "pergunta=2;campo=alternativa:4"))).toBe(
      "Pergunta 2: a alternativa 4 pode ter no máximo 150 caracteres.",
    );
    expect(traduzirErroQuiz(erro("texto_muito_longo", "pergunta=2;campo=explicacao"))).toBe(
      "Pergunta 2: a explicação pode ter no máximo 500 caracteres.",
    );
  });

  it("nunca mostra o texto cru de um código desconhecido", () => {
    const m = traduzirErroQuiz(erro("relation \"quizzes\" does not exist"));
    expect(m).not.toMatch(/relation|quizzes/);
    expect(m.length).toBeGreaterThan(10);
  });
});

describe("mensagemQuizInvalido e lerDetalheQuizInvalido", () => {
  it("cobre cada campo da publicação", () => {
    expect(mensagemQuizInvalido(0, "quiz")).toBe("Adicione ao menos uma pergunta.");
    expect(mensagemQuizInvalido(1, "enunciado")).toBe("Pergunta 1: falta o enunciado.");
    expect(mensagemQuizInvalido(2, "alternativa:3")).toBe("Pergunta 2: a alternativa 3 está vazia.");
    expect(mensagemQuizInvalido(2, "alternativas")).toBe("Pergunta 2: informe ao menos duas alternativas.");
    expect(mensagemQuizInvalido(2, "repetida:2")).toBe("Pergunta 2: a alternativa 2 repete outra alternativa.");
    expect(mensagemQuizInvalido(4, "correta")).toBe("Pergunta 4: marque a alternativa correta.");
  });

  it("lê o detalhe do banco e rejeita lixo", () => {
    expect(lerDetalheQuizInvalido("pergunta=3;campo=enunciado")).toEqual({ pergunta: 3, campo: "enunciado" });
    expect(lerDetalheQuizInvalido("pergunta=1;campo=alternativa:2")).toEqual({ pergunta: 1, campo: "alternativa:2" });
    expect(lerDetalheQuizInvalido("pergunta=0;campo=quiz")).toEqual({ pergunta: 0, campo: "quiz" });
    expect(lerDetalheQuizInvalido("qualquer coisa")).toBeNull();
    expect(lerDetalheQuizInvalido(undefined)).toBeNull();
    expect(lerDetalheQuizInvalido("pergunta=x;campo=enunciado")).toBeNull();
    expect(lerDetalheQuizInvalido("pergunta=3;campo=<script>")).toBeNull();
  });
});
