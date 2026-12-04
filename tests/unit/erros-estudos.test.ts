// T014 (010): tradução dos códigos de erro do banco para mensagens em pt-BR nas telas de estudos.
import { describe, expect, it } from "vitest";
import { traduzirErro } from "@/lib/auth/mensagens-erro";
import { traduzirErroEstudo } from "@/lib/estudos/erros";

// Todos os códigos do contrato (contracts/banco-rpc.md, "Códigos de erro").
const CODIGOS = [
  "sem_permissao", "nao_encontrado", "escopo_imutavel", "titulo_invalido", "resumo_invalido", "texto_invalido",
  "blocos_invalidos", "limite_blocos", "limite_fotos", "limite_pendentes", "descricao_obrigatoria",
  "legenda_invalida", "video_invalido", "imagem_invalida", "imagem_nao_encontrada", "estudo_sem_blocos",
  "ministerio_inativo", "transicao_invalida",
];

describe("traduzirErroEstudo", () => {
  it.each(CODIGOS)("o código %s vira uma frase em português (nunca o código cru)", (codigo) => {
    const mensagem = traduzirErroEstudo({ message: codigo });
    expect(mensagem).not.toBe(codigo);
    expect(mensagem).not.toMatch(/^[a-z_]+$/);
    expect(mensagem).not.toBe("Algo deu errado. Tente de novo em instantes.");
    expect(mensagem.length).toBeGreaterThan(10);
  });

  it("os três códigos que já existiam ganham o texto de estudos", () => {
    expect(traduzirErroEstudo({ message: "nao_encontrado" })).toMatch(/estudo/i);
    expect(traduzirErroEstudo({ message: "transicao_invalida" })).toMatch(/estudo/i);
    expect(traduzirErroEstudo({ message: "ministerio_inativo" })).toMatch(/desativado/i);
    // ...sem mudar o texto das outras funcionalidades.
    expect(traduzirErro({ message: "nao_encontrado" })).toBe("Pessoa não encontrada.");
    expect(traduzirErro({ message: "transicao_invalida" })).toBe("Esta alteração não é permitida.");
    expect(traduzirErro({ message: "ministerio_inativo" })).toBe("Este ministério está desativado.");
  });

  it("falta de conexão e erro desconhecido seguem o tradutor geral", () => {
    expect(traduzirErroEstudo(new Error("fetch failed"))).toMatch(/Sem conexão/);
    expect(traduzirErroEstudo({ message: "algo_que_nao_existe" })).toBe("Algo deu errado. Tente de novo em instantes.");
    expect(traduzirErroEstudo(null)).toBe("Algo deu errado. Tente de novo em instantes.");
  });
});
