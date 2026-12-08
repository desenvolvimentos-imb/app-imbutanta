import { describe, expect, it } from "vitest";
import { traduzirErroPerfil } from "@/lib/perfil/mensagens-erro";

describe("traduzirErroPerfil", () => {
  it("traduz cada código das funções de perfil", () => {
    expect(traduzirErroPerfil({ message: "sexo_invalido" })).toMatch(/sexo/i);
    expect(traduzirErroPerfil({ message: "nome_invalido" })).toMatch(/nome/i);
    expect(traduzirErroPerfil({ message: "maioridade_obrigatoria" })).toMatch(/18 anos/);
    expect(traduzirErroPerfil({ message: "sem_permissao" })).toMatch(/permissão/i);
  });
  it("telefone inválido usa o motivo do detalhe", () => {
    expect(traduzirErroPerfil({ message: "telefone_invalido", details: "fixo" })).toMatch(/fixo/i);
    expect(traduzirErroPerfil({ message: "telefone_invalido", details: "vazio" })).toMatch(/obrigat|Informe/i);
  });
  it("erro desconhecido vira mensagem genérica, sem texto técnico", () => {
    const m = traduzirErroPerfil({ message: "relation dados_pessoais does not exist" });
    expect(m).not.toMatch(/relation|dados_pessoais/);
  });
});
