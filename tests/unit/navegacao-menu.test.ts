// Quem vê o quê no menu da pessoa e nas ações de cada área (regra de INTERFACE; o banco continua decidindo de verdade).
import { describe, expect, it } from "vitest";
import type { Contexto, Pendencias } from "@/lib/navegacao/definicao";
import { acoesDaArea, itensDoMenu, pendentesDeDecisao } from "@/lib/navegacao/menu";

const membro: Contexto = { papel: "membro", lidera: false };
const lider: Contexto = { papel: "membro", lidera: true };
const admin: Contexto = { papel: "administrador", lidera: false };
const zero: Pendencias = { escalasSemResposta: 0, trocas: 0, consultasAguardando: 0, pedidosEntrada: 0, contasNovas: 0, notificacoesNaoLidos: 0 };
const rotulos = (c: Contexto, p: Pendencias | null = zero) => itensDoMenu(c, p).map((i) => i.rotulo);

describe("itens do menu da pessoa", () => {
  it("membro: Conta, Instalar o app (025), Termos e privacidade e Sair", () => {
    expect(rotulos(membro)).toEqual(["Conta", "Instalar o app", "Termos e privacidade", "Sair"]);
  });
  it("líder: acrescenta Pedidos e aprovações, Relatórios (020) e Histórico de atividades (029)", () => {
    expect(rotulos(lider)).toEqual(["Conta", "Pedidos e aprovações", "Relatórios", "Histórico de atividades", "Instalar o app", "Termos e privacidade", "Sair"]);
  });
  it("administrador: acrescenta Pedidos e aprovações, Relatórios e Usuários, lidere ou não", () => {
    const esperado = ["Conta", "Pedidos e aprovações", "Relatórios", "Histórico de atividades", "Usuários", "Instalar o app", "Termos e privacidade", "Sair"];
    expect(rotulos(admin)).toEqual(esperado);
    expect(rotulos({ papel: "administrador", lidera: true })).toEqual(esperado);
  });
  it("a quantidade aparece só em Pedidos e aprovações e só quando maior que zero", () => {
    const com: Pendencias = { ...zero, pedidosEntrada: 2, contasNovas: 1 };
    expect(itensDoMenu(admin, com).filter((i) => "contagem" in i && i.contagem).map((i) => [i.rotulo, (i as { contagem: number }).contagem])).toEqual([["Pedidos e aprovações", 3]]);
    expect(itensDoMenu(admin, zero).some((i) => "contagem" in i)).toBe(false);
  });
  it("sem dados de pendências (falha), nenhum item mostra quantidade", () => {
    expect(itensDoMenu(admin, null).some((i) => "contagem" in i)).toBe(false);
    expect(pendentesDeDecisao(null)).toBe(0);
  });
  it("Sair é uma ação, não um link", () => {
    expect(itensDoMenu(membro, zero).find((i) => i.id === "sair")?.tipo).toBe("sair");
  });
});

describe("ações de criar e gerenciar dentro da área (RF-014)", () => {
  it("igreja (agenda e avisos) e estudos: só para quem administra ou lidera", () => {
    for (const area of ["avisos", "estudos"] as const) {
      const id = area === "avisos" ? "igreja" : area;
      expect(acoesDaArea(id, membro)).toEqual([]);
      // Estudos tem um só "Gerenciar" (028): as trilhas se alcançam pelo seletor Estudos | Trilhas dentro da gestão.
      // Igreja traz as ações da Agenda antes das dos avisos (024); cada uma só aparece na sua aba.
      const antes = area === "avisos" ? ["/agenda/gerenciar/novo", "/agenda/gerenciar"] : [];
      const esperado = [...antes, `/${area}/gerenciar/novo`, `/${area}/gerenciar`];
      expect(acoesDaArea(id, lider).map((a) => a.href)).toEqual(esperado);
      expect(acoesDaArea(id, admin).map((a) => a.href)).toEqual(esperado);
    }
  });
  it("novo ministério: só administrador", () => {
    expect(acoesDaArea("ministerios", lider)).toEqual([]);
    expect(acoesDaArea("ministerios", admin).map((a) => a.href)).toEqual(["/ministerios/novo"]);
  });
  it("escalas não tem ação de gerenciar na área", () => {
    expect(acoesDaArea("escalas", admin)).toEqual([]);
  });
});
