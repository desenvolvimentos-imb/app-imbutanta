// Teste de CONTRATO da definição da navegação: a lista de destinos é comparada com uma tabela fixa. Se alguém acrescentar,
// remover ou renomear um destino, este teste falha e obriga a decisão a ser consciente (specs/012, contracts/navegacao.md §1).
import { describe, expect, it } from "vitest";
import { ABAS, ACOES_DA_AREA, DESTINOS } from "@/lib/navegacao/definicao";

describe("destinos da navegação principal", () => {
  it("são exatamente cinco, na ordem e com os nomes do contrato", () => {
    expect(DESTINOS.map((d) => [d.rotulo, d.href])).toEqual([
      ["Início", "/inicio"],
      ["Escalas", "/minhas-escalas"],
      ["Igreja", "/agenda"],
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
    // 021: "Arquivados" saiu das abas (virou link no fim da lista); os endereços continuam existindo (ver navegacao-rotas.test.ts).
    expect(ABAS.igreja.map((a) => a.href)).toEqual(["/agenda", "/avisos"]);
    expect(ABAS.estudos.map((a) => a.href)).toEqual(["/estudos", "/estudos/trilhas", "/estudos/meu-progresso"]);
  });
  it("nenhuma área tem mais de 3 abas: o controle segmentado divide a linha em partes iguais, sem rolagem lateral (021)", () => {
    for (const [area, abas] of Object.entries(ABAS)) expect(abas.length, `área ${area}`).toBeLessThanOrEqual(3);
  });
  it("só as abas de nome longo têm rótulo curto, e o curto nunca é mais comprido que o completo", () => {
    for (const abas of Object.values(ABAS)) for (const a of abas) if (a.rotuloCurto) expect(a.rotuloCurto.length).toBeLessThan(a.rotulo.length);
    expect(ABAS.escalas.map((a) => a.rotuloCurto)).toEqual(["Minhas", "Trocas", undefined]);
    expect(ABAS.ministerios.map((a) => a.rotuloCurto)).toEqual(["Meus", "Todos"]);
  });
  it("Estudos tem só duas ações, 'Novo estudo' e 'Gerenciar': as trilhas se alcançam pelo seletor dentro da gestão (028)", () => {
    expect((ACOES_DA_AREA.estudos ?? []).map((a) => [a.rotulo, a.href])).toEqual([
      ["Novo estudo", "/estudos/gerenciar/novo"],
      ["Gerenciar", "/estudos/gerenciar"],
    ]);
  });
  it("no celular, nada de criar ou gerenciar disputa o topo: 'Novo …' fica na gestão e 'Gerenciar' vai para o fim da lista", () => {
    const todas = Object.values(ACOES_DA_AREA).flatMap((acoes) => acoes ?? []);
    expect(todas.filter((a) => a.celular === "nao").map((a) => a.rotulo).sort()).toEqual(["Novo aviso", "Novo estudo", "Novo evento"]);
    expect(todas.filter((a) => a.celular === "fim").map((a) => a.rotulo).sort()).toEqual(["Gerenciar", "Gerenciar", "Gerenciar agenda"]);
  });
});
