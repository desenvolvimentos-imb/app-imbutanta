import { describe, expect, it } from "vitest";
import type { Contexto, Pendencias } from "@/lib/navegacao/definicao";
import { MENSAGEM_PAINEL_FALHA, MENSAGEM_PAINEL_VAZIO, contagemDaAba, contagemDoDestino, linhasDoPainel } from "@/lib/navegacao/painel";
import { ABAS } from "@/lib/navegacao/definicao";

const membro: Contexto = { papel: "membro", lidera: false };
const lider: Contexto = { papel: "membro", lidera: true };
const admin: Contexto = { papel: "administrador", lidera: false };
const zero: Pendencias = { escalasSemResposta: 0, trocas: 0, consultasAguardando: 0, pedidosEntrada: 0, contasNovas: 0, avisosNaoLidos: 0 };

describe("painel de atenção", () => {
  it("sem pendências mostra a mensagem de vazio", () => {
    expect(linhasDoPainel(zero, admin)).toEqual({ estado: "vazio", mensagem: MENSAGEM_PAINEL_VAZIO });
  });
  it("falha ao ler (null) mostra aviso curto, sem erro técnico", () => {
    expect(linhasDoPainel(null, admin)).toEqual({ estado: "falha", mensagem: MENSAGEM_PAINEL_FALHA });
  });
  it("lista só o que existe e cada linha leva à tela da ação", () => {
    const r = linhasDoPainel({ ...zero, escalasSemResposta: 2, consultasAguardando: 1 }, membro);
    expect(r.estado).toBe("linhas");
    if (r.estado !== "linhas") return;
    expect(r.linhas.map((l) => l.href)).toEqual(["/minhas-escalas", "/disponibilidade"]);
    expect(r.linhas[0].texto).toBe("2 escalas esperando sua resposta");
  });
  it("singular e plural", () => {
    const r = linhasDoPainel({ ...zero, escalasSemResposta: 1, trocas: 1 }, membro);
    if (r.estado !== "linhas") throw new Error("esperava linhas");
    expect(r.linhas.map((l) => l.texto)).toEqual(["1 escala esperando sua resposta", "1 pedido de troca aguardando"]);
  });
  it("pedidos de entrada só para quem decide; contas novas só para administrador", () => {
    const p = { ...zero, pedidosEntrada: 3, contasNovas: 2 };
    expect(linhasDoPainel(p, membro)).toEqual({ estado: "vazio", mensagem: MENSAGEM_PAINEL_VAZIO });
    const doLider = linhasDoPainel(p, lider);
    if (doLider.estado !== "linhas") throw new Error("esperava linhas");
    expect(doLider.linhas.map((l) => l.chave)).toEqual(["pedidos"]);
    const doAdmin = linhasDoPainel(p, admin);
    if (doAdmin.estado !== "linhas") throw new Error("esperava linhas");
    expect(doAdmin.linhas.map((l) => l.chave)).toEqual(["pedidos", "contas"]);
    expect(doAdmin.linhas.every((l) => l.href === "/aprovacoes")).toBe(true);
  });
});

describe("indicadores", () => {
  const p: Pendencias = { escalasSemResposta: 2, trocas: 1, consultasAguardando: 1, pedidosEntrada: 0, contasNovas: 0, avisosNaoLidos: 0 };
  it("Escalas soma as três abas; os outros destinos não têm indicador", () => {
    expect(contagemDoDestino(p, "escalas")).toBe(4);
    for (const area of ["inicio", "informativos", "estudos", "ministerios"] as const) expect(contagemDoDestino(p, area)).toBe(0);
  });
  it("cada aba de Escalas mostra a sua contagem; abas sem indicador mostram 0", () => {
    expect(ABAS.escalas.map((a) => contagemDaAba(p, a))).toEqual([2, 1, 1]);
    expect(ABAS.informativos.map((a) => contagemDaAba(p, a))).toEqual([0, 0]);
  });
  it("sem dados, nenhum indicador", () => {
    expect(contagemDoDestino(null, "escalas")).toBe(0);
  });
});
