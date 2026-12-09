// T007 (feature 019): tradução dos erros das trilhas. Nunca texto técnico; os limites dizem o número (RF-005).
import { describe, expect, it } from "vitest";
import { MSG_CONFLITO, MSG_FALHA, mensagemDeErroTrilha } from "@/lib/trilhas/erros";

describe("mensagens de erro das trilhas", () => {
  it("conflito de versão pede para ver a versão atual e diz que nada foi perdido", () => {
    expect(mensagemDeErroTrilha({ message: "conflito_versao" })).toBe(MSG_CONFLITO);
    expect(MSG_CONFLITO).toMatch(/nada do que você escreveu foi perdido/i);
  });
  it("os limites dizem o número", () => {
    expect(mensagemDeErroTrilha({ message: "passos_demais" })).toContain("30");
    expect(mensagemDeErroTrilha({ message: "limite_trilhas" })).toContain("20");
  });
  it("publicar mostra quais estudos faltam publicar", () => {
    expect(mensagemDeErroTrilha({ message: "passo_nao_publicado", details: "Estudo A, Estudo B" })).toContain("Estudo A, Estudo B");
  });
  it("código desconhecido ou falha de rede: mensagem genérica, nunca o texto do banco", () => {
    expect(mensagemDeErroTrilha({ message: "duplicate key value violates unique constraint" })).toBe(MSG_FALHA);
    expect(mensagemDeErroTrilha(null)).toBe(MSG_FALHA);
  });
  it("sem permissão e não encontrada têm texto próprio", () => {
    expect(mensagemDeErroTrilha({ message: "sem_permissao" })).toMatch(/permissão/);
    expect(mensagemDeErroTrilha({ message: "nao_encontrado" })).toBe("Trilha não encontrada.");
  });
});
