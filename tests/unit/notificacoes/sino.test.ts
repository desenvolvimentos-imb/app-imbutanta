import { describe, expect, it } from "vitest";
import { devoAtualizar, rotuloDoSino, textoDoSino } from "@/lib/notificacoes/sino";

describe("rotuloDoSino", () => {
  it("anuncia a quantidade, no singular e no plural", () => {
    expect(rotuloDoSino(3)).toBe("Notificações, 3 não lidas");
    expect(rotuloDoSino(1)).toBe("Notificações, 1 não lida");
    expect(rotuloDoSino(0)).toBe("Notificações, nenhuma não lida");
  });
  it("não esconde o número exato de quem usa leitor de tela, mesmo acima de nove", () => {
    expect(rotuloDoSino(25)).toBe("Notificações, 25 não lidas");
  });
  it("sem contagem (falha ao consultar) só diz Notificações", () => {
    expect(rotuloDoSino(null)).toBe("Notificações");
  });
});

describe("textoDoSino", () => {
  it("mostra o número até nove e '9+' acima", () => {
    expect(textoDoSino(1)).toBe("1");
    expect(textoDoSino(9)).toBe("9");
    expect(textoDoSino(10)).toBe("9+");
    expect(textoDoSino(250)).toBe("9+");
  });
  it("fica vazio em zero ou sem contagem", () => {
    expect(textoDoSino(0)).toBe("");
    expect(textoDoSino(null)).toBe("");
  });
});

describe("devoAtualizar", () => {
  const agora = new Date("2026-12-09T12:00:00Z").getTime();
  it("atualiza na primeira vez", () => {
    expect(devoAtualizar(null, agora)).toBe(true);
  });
  it("no máximo uma vez a cada 30 segundos", () => {
    expect(devoAtualizar(agora - 29_999, agora)).toBe(false);
    expect(devoAtualizar(agora - 30_000, agora)).toBe(true);
    expect(devoAtualizar(agora - 120_000, agora)).toBe(true);
  });
  it("relógio que voltou no tempo não trava a atualização", () => {
    expect(devoAtualizar(agora + 60_000, agora)).toBe(true);
  });
});
