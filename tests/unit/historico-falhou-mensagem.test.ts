import { describe, expect, it } from "vitest";
import { traduzirErro } from "@/lib/auth/mensagens-erro";
import { mensagemDoErro } from "@/lib/agenda/erros";
import { traduzirErroEstudo } from "@/lib/estudos/erros";
import { mensagemDeErroTrilha } from "@/lib/trilhas/erros";
import { traduzirErroQuiz } from "@/lib/quiz/erros";
import { MENSAGEM_HISTORICO_FALHOU } from "@/lib/historico/erros";

describe("historico_falhou vira uma mensagem clara em todos os tradutores", () => {
  const erro = { message: "historico_falhou", code: "P0001" };
  it.each([
    ["auth", () => traduzirErro(erro)],
    ["agenda", () => mensagemDoErro("historico_falhou")],
    ["estudos", () => traduzirErroEstudo(erro)],
    ["trilhas", () => mensagemDeErroTrilha(erro)],
    ["quiz", () => traduzirErroQuiz(erro)],
  ])("%s", (_n, f) => expect(f()).toBe(MENSAGEM_HISTORICO_FALHOU));
});
