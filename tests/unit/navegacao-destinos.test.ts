// Teste de CONTRATO da definição da navegação: a lista de destinos é comparada com uma tabela fixa. Se alguém acrescentar,
// remover ou renomear um destino, este teste falha e obriga a decisão a ser consciente (specs/012, contracts/navegacao.md §1).
import { describe, expect, it } from "vitest";
import { ABAS, DESTINOS } from "@/lib/navegacao/definicao";

describe("destinos da navegação principal", () => {
  it("são exatamente cinco, na ordem e com os nomes do contrato", () => {
    expect(DESTINOS.map((d) => [d.rotulo, d.href])).toEqual([
      ["Início", "/inicio"],
      ["Escalas", "/minhas-escalas"],
      ["Informativos", "/informativos"],
      ["Estudos", "/estudos"],
      ["Ministérios", "/meus-ministerios"],
    ]);
  });
  it("têm rótulos únicos e curtos o bastante para caber inteiros em 360 px", () => {
    const rotulos = DESTINOS.map((d) => d.rotulo);
    expect(new Set(rotulos).size).toBe(rotulos.length);
    expect(Math.max(...rotulos.map((r) => r.length))).toBeLessThanOrEqual(12);
  });
  it("nenhuma ferramenta de administração fica na navegação principal", () => {
    const hrefs = DESTINOS.map((d) => d.href).join(" ");
    expect(hrefs).not.toMatch(/aprovacoes|usuarios|gerenciar|conta/);
  });
  it("as abas levam aos mesmos endereços de hoje", () => {
    expect(ABAS.escalas.map((a) => a.href)).toEqual(["/minhas-escalas", "/pedidos-de-troca", "/disponibilidade"]);
    expect(ABAS.ministerios.map((a) => a.href)).toEqual(["/meus-ministerios", "/ministerios"]);
    expect(ABAS.informativos.map((a) => a.href)).toEqual(["/informativos", "/informativos/arquivados"]);
    expect(ABAS.estudos.map((a) => a.href)).toEqual(["/estudos", "/estudos/trilhas", "/estudos/meu-progresso", "/estudos/arquivados"]);
  });
});
