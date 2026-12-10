// Abas com rótulo curto (funcionalidade 021): na tela cabe "Minhas", mas quem usa leitor de tela e os testes continuam lendo
// "Minhas escalas". `nomeAcessivelDaAba` é a regra única: devolve SEMPRE o rótulo completo, mesmo quando há rótulo curto.
import { describe, expect, it } from "vitest";
import { ABAS } from "@/lib/navegacao/definicao";
import { nomeAcessivelDaAba, rotuloVisivelDaAba } from "@/lib/navegacao/rotas";

describe("nome acessível e rótulo visível das abas", () => {
  it("o nome acessível é sempre o rótulo completo", () => {
    expect(nomeAcessivelDaAba({ rotulo: "Minhas escalas", rotuloCurto: "Minhas", href: "/x" })).toBe("Minhas escalas");
    expect(nomeAcessivelDaAba({ rotulo: "Trilhas", href: "/y" })).toBe("Trilhas");
  });
  it("o rótulo visível é o curto quando existe, e o completo nos demais casos", () => {
    expect(rotuloVisivelDaAba({ rotulo: "Pedidos de troca", rotuloCurto: "Trocas", href: "/x" })).toBe("Trocas");
    expect(rotuloVisivelDaAba({ rotulo: "Meu progresso", href: "/y" })).toBe("Meu progresso");
  });
  it("em todas as áreas o nome acessível das abas é o mesmo texto de hoje", () => {
    expect(ABAS.escalas.map(nomeAcessivelDaAba)).toEqual(["Minhas escalas", "Pedidos de troca", "Disponibilidade"]);
    expect(ABAS.ministerios.map(nomeAcessivelDaAba)).toEqual(["Meus ministérios", "Todos os ministérios"]);
    expect(ABAS.estudos.map(nomeAcessivelDaAba)).toEqual(["Estudos", "Trilhas", "Meu progresso"]);
  });
});
