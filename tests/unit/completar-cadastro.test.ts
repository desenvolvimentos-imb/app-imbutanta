import { describe, expect, it } from "vitest";
import { cadastroAdiado, TETO_ADIAMENTO_MS, valorDoAdiamento } from "@/lib/auth/adiar-cadastro";
import { destinoPara } from "@/lib/auth/permissoes";

describe("cookie adiar_cadastro", () => {
  const agora = 1_800_000_000_000;
  it("vale logo depois de adiar", () => expect(cadastroAdiado(valorDoAdiamento(agora), agora + 1000)).toBe(true));
  it("deixa de valer depois de 12 horas", () => {
    expect(cadastroAdiado(valorDoAdiamento(agora), agora + TETO_ADIAMENTO_MS - 1)).toBe(true);
    expect(cadastroAdiado(valorDoAdiamento(agora), agora + TETO_ADIAMENTO_MS)).toBe(false);
  });
  it("rejeita ausente, lixo e hora do futuro", () => {
    expect(cadastroAdiado(undefined, agora)).toBe(false);
    expect(cadastroAdiado("", agora)).toBe(false);
    expect(cadastroAdiado("abc", agora)).toBe(false);
    expect(cadastroAdiado(String(agora + 60_000), agora)).toBe(false);
  });
});

describe("destino por situação e cadastro (tabela de rotas.md)", () => {
  it("pendente incompleta só usa a tela de completar", () => {
    expect(destinoPara("pendente", "membro", "/inicio", false, false)).toBe("/completar-cadastro");
    expect(destinoPara("pendente", "membro", "/aguardando-aprovacao", false, false)).toBe("/completar-cadastro");
    expect(destinoPara("pendente", "membro", "/completar-cadastro", false, false)).toBeNull();
  });
  it("pendente completa vai para a espera", () => {
    expect(destinoPara("pendente", "membro", "/completar-cadastro", false, true)).toBe("/aguardando-aprovacao");
  });
  it("aprovada incompleta pode ficar na tela e usar o app; completa é levada ao início", () => {
    expect(destinoPara("aprovado", "membro", "/completar-cadastro", false, false)).toBeNull();
    expect(destinoPara("aprovado", "membro", "/estudos", false, false)).toBeNull();
    expect(destinoPara("aprovado", "membro", "/completar-cadastro", false, true)).toBe("/inicio");
  });
  it("recusada e sem acesso vão às suas telas", () => {
    expect(destinoPara("recusado", "membro", "/completar-cadastro", false, false)).toBe("/cadastro-recusado");
    expect(destinoPara("acesso_removido", "membro", "/completar-cadastro", false, false)).toBe("/acesso-removido");
  });
});
