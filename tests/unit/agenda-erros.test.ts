import { describe, expect, it } from "vitest";
import { CODIGOS_DE_ERRO, MENSAGEM_PADRAO, codigoDoErro, mensagemDoErro } from "@/lib/agenda/erros";

describe("erros da agenda", () => {
  it("todo código tem mensagem em português, sem texto técnico", () => {
    for (const c of CODIGOS_DE_ERRO) {
      const m = mensagemDoErro(c);
      expect(m).not.toBe(MENSAGEM_PADRAO);
      expect(m).not.toMatch(/_|exception|sql/i);
    }
  });
  it("reconhece o código dentro da mensagem do banco", () => {
    expect(codigoDoErro("P0001: conflito_versao")).toBe("conflito_versao");
    expect(mensagemDoErro("coisa estranha")).toBe(MENSAGEM_PADRAO);
    expect(mensagemDoErro(null)).toBe(MENSAGEM_PADRAO);
  });
});
