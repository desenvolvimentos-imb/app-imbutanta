// Feature 015, T016: textos de erro dos avisos em português simples, sem termo técnico.
import { describe, expect, it } from "vitest";
import { MSG_FALHA, MSG_LIMITE_APARELHOS, MSG_TESTE_ENVIADO, MSG_TESTE_FREQUENTE, traduzirErroAvisos } from "@/lib/avisos/mensagens-erro";

describe("mensagens de erro dos avisos", () => {
  it("traduz os códigos das funções do banco", () => {
    expect(traduzirErroAvisos("limite_aparelhos")).toBe(MSG_LIMITE_APARELHOS);
    expect(traduzirErroAvisos("teste_muito_frequente")).toBe(MSG_TESTE_FREQUENTE);
    expect(traduzirErroAvisos("codigo_que_nao_existe")).toBe(MSG_FALHA);
    expect(traduzirErroAvisos(undefined)).toBe(MSG_FALHA);
  });

  it("nenhum texto mostra termo técnico", () => {
    const todos = [MSG_FALHA, MSG_LIMITE_APARELHOS, MSG_TESTE_ENVIADO, MSG_TESTE_FREQUENTE, ...["aparelho_nao_encontrado", "aparelho_invalido", "categoria_invalida", "valor_invalido"].map(traduzirErroAvisos)];
    for (const t of todos) expect(t).not.toMatch(/erro|exception|sql|postgres|undefined|null|42501|endpoint|vapid|push/i);
  });
});
