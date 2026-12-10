// O verbo do botão enquanto envia (funcionalidade 023, RF-020).
import { describe, expect, it } from "vitest";
import { textoEnviandoDe } from "@/lib/navegacao/texto-enviando";

describe("texto do botão enquanto envia", () => {
  it.each([
    ["Salvar alterações", "Salvando..."],
    ["Publicar escala", "Publicando..."],
    ["Criar ministério", "Criando..."],
    ["Excluir definitivamente", "Excluindo..."],
    ["Remover", "Removendo..."],
    ["Entrar", "Entrando..."],
    ["Sair", "Saindo..."],
    ["Aprovar", "Aprovando..."],
    ["Confirmar recusa", "Confirmando..."],
    ["Responder", "Respondendo..."],
    ["Enviar link", "Enviando..."],
    ["Agora não", "Enviando..."],
    ["Entendi, alterar", "Enviando..."],
  ])("%s → %s", (texto, esperado) => expect(textoEnviandoDe(texto)).toBe(esperado));

  it("usa o primeiro pedaço de texto quando o botão tem vários filhos", () => {
    expect(textoEnviandoDe(["Salvar respostas de ", "Pessoa 01"])).toBe("Salvando...");
  });
  it("sem texto (ícone, elemento) cai no padrão", () => {
    expect(textoEnviandoDe({ type: "span" })).toBe("Enviando...");
    expect(textoEnviandoDe(undefined)).toBe("Enviando...");
  });
});
