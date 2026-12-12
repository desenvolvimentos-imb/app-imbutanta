// Feature 015, T013: a mensagem do aviso é montada no app a partir de tipo + dados, sem nome de pessoa (RF-045, research D2).
import { describe, expect, it } from "vitest";
import { TIPOS } from "@/lib/notificacoes/tipos";
import { mensagemDoNotificacao } from "@/lib/notificacoes/mensagem";

const dados = { evento: "Culto de domingo", data: "2026-12-14", horario: "19:00:00", ministerio: "Louvor", titulo: "Retiro de jovens" };

describe("mensagemDoNotificacao", () => {
  it("tem um texto em português para cada tipo, sem 'undefined' nem 'null'", () => {
    for (const tipo of TIPOS) {
      const texto = mensagemDoNotificacao(tipo, dados);
      expect(texto.length, tipo).toBeGreaterThan(10);
      expect(texto, tipo).not.toMatch(/undefined|null|\[object/);
    }
  });

  it("não quebra quando faltam os dados (usa só o que existe)", () => {
    for (const tipo of TIPOS) {
      const texto = mensagemDoNotificacao(tipo, {});
      expect(texto.length, tipo).toBeGreaterThan(5);
      expect(texto, tipo).not.toMatch(/undefined|null|\[object|, ,|\(\)/);
    }
  });

  it("escala incluída traz evento, data, horário e ministério", () => {
    const texto = mensagemDoNotificacao("escala_incluida", dados);
    expect(texto).toContain("Você foi escalado(a)");
    expect(texto).toContain("Culto de domingo");
    expect(texto).toContain("14/12");
    expect(texto).toContain("19:00");
    expect(texto).toContain("Louvor");
  });

  it("informativo e estudo novos trazem o título", () => {
    expect(mensagemDoNotificacao("informativo_novo", dados)).toContain("Retiro de jovens");
    expect(mensagemDoNotificacao("estudo_novo", dados)).toContain("Retiro de jovens");
  });

  it("pedido de troca e de entrada não citam pessoa nenhuma", () => {
    expect(mensagemDoNotificacao("troca_pedida", dados)).toContain("pedido de troca");
    expect(mensagemDoNotificacao("pedido_entrada", dados)).toContain("Louvor");
    expect(mensagemDoNotificacao("conta_nova", {})).toContain("nova conta");
  });

  it("lembrete de prazo mostra o prazo quando existe", () => {
    expect(mensagemDoNotificacao("lembrete_consulta_prazo", { titulo: "Janeiro", data: "2026-12-20" })).toContain("20/12");
  });
});
