// Auditoria (009): contas de teste online vindas do ambiente do terminal. Todos os valores são fictícios.
import { describe, expect, it } from "vitest";
import { contasDoAmbiente, ErroContasDoAmbiente, rotaNoAmbiente, variaveisDaConta } from "../../../scripts/auditoria/lib/contas-ambiente";

const SEED = "22222222-2222-2222-2222-222222222201";
const ONLINE = "aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee";

describe("contasDoAmbiente", () => {
  const completo = {
    AUDITORIA_MEMBRO_EMAIL: " membro@exemplo.test ",
    AUDITORIA_MEMBRO_SENHA: "senha-fake-1",
    AUDITORIA_LIDER_EMAIL: "lider@exemplo.test",
    AUDITORIA_LIDER_SENHA: "senha-fake-2",
  };

  it("lê email (sem espaços nas pontas) e senha de cada ator pedido", () => {
    expect(contasDoAmbiente(["membro", "lider"], completo)).toEqual({
      membro: { email: "membro@exemplo.test", senha: "senha-fake-1" },
      lider: { email: "lider@exemplo.test", senha: "senha-fake-2" },
    });
  });

  it("o visitante não tem conta e só exige as contas dos atores pedidos", () => {
    expect(contasDoAmbiente(["visitante", "membro", "membro"], completo)).toEqual({ membro: { email: "membro@exemplo.test", senha: "senha-fake-1" } });
  });

  it("falha listando todas as variáveis que faltam, e só os nomes: nunca um valor", () => {
    const parcial = { AUDITORIA_MEMBRO_EMAIL: "membro@exemplo.test", AUDITORIA_MEMBRO_SENHA: "senha-fake-1" };
    let erro: unknown;
    try {
      contasDoAmbiente(["membro", "lider", "admin"], parcial);
    } catch (e) {
      erro = e;
    }
    expect(erro).toBeInstanceOf(ErroContasDoAmbiente);
    const mensagem = (erro as Error).message;
    for (const nome of [...variaveisDaConta("lider"), ...variaveisDaConta("admin")]) expect(mensagem).toContain(nome);
    expect(mensagem).not.toContain("AUDITORIA_MEMBRO");
    expect(mensagem).not.toContain("senha-fake-1");
    expect(mensagem).not.toContain("membro@exemplo.test");
  });

  it("variável vazia conta como ausente", () => {
    expect(() => contasDoAmbiente(["admin"], { AUDITORIA_ADMIN_EMAIL: "  ", AUDITORIA_ADMIN_SENHA: "" })).toThrow(/AUDITORIA_ADMIN_EMAIL, AUDITORIA_ADMIN_SENHA/);
  });
});

describe("rotaNoAmbiente", () => {
  it("troca o ministério do seed pelo do ambiente medido", () => {
    expect(rotaNoAmbiente(`/ministerios/${SEED}/louvor`, SEED, { AUDITORIA_MINISTERIO: ONLINE })).toBe(`/ministerios/${ONLINE}/louvor`);
  });

  it("rota sem o ministério do seed passa igual, sem exigir a variável", () => {
    expect(rotaNoAmbiente("/inicio", SEED, {})).toBe("/inicio");
  });

  it("exige AUDITORIA_MINISTERIO quando a rota depende dele", () => {
    expect(() => rotaNoAmbiente(`/ministerios/${SEED}/louvor`, SEED, {})).toThrow(/AUDITORIA_MINISTERIO/);
  });

  it("recusa um valor que não seja UUID (ele vira parte do caminho)", () => {
    expect(() => rotaNoAmbiente(`/ministerios/${SEED}/louvor`, SEED, { AUDITORIA_MINISTERIO: "../../conta" })).toThrow(/UUID/);
  });
});
