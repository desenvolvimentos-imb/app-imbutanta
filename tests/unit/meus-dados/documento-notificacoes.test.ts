// Feature 015, T049: as três seções de notificações no documento de "Meus dados" e nos dois arquivos.
import { describe, expect, it } from "vitest";
import { gerarArquivoEstruturado } from "@/lib/meus-dados/arquivo-estruturado";
import { gerarArquivoLeitura } from "@/lib/meus-dados/arquivo-leitura";
import { montarDocumento } from "@/lib/meus-dados/documento";
import { mensagemDoNotificacao } from "@/lib/notificacoes/mensagem";
import { respostaFicticia, respostaVazia } from "./resposta-ficticia";

const secao = (id: string) => montarDocumento(respostaFicticia()).secoes.find((s) => s.id === id)!;

describe("documento: seções de notificações", () => {
  it("cada seção tem o texto de finalidade e de como corrigir ou apagar", () => {
    for (const id of ["notificacoes", "preferencias_notificacoes", "aparelhos_notificacoes"]) {
      const s = secao(id);
      expect(s.paraQueServe.length).toBeGreaterThan(20);
      expect(s.comoCorrigirOuApagar).toMatch(/Excluir conta|Preferências de notificações|sozinhos/);
    }
  });

  it("a mensagem da notificação na cópia é a mesma da tela", () => {
    const itens = secao("notificacoes").blocos[0].itens;
    const mensagem = (i: number) => itens[i].find((c) => c.chave === "mensagem")?.valor;
    expect(mensagem(0)).toBe(mensagemDoNotificacao("escala_incluida", { evento: "Culto de domingo", data: "2026-12-20", horario: "19:00:00", ministerio: "Louvor" }));
    expect(mensagem(1)).toBe(mensagemDoNotificacao("informativo_novo", { titulo: "Notificação da semana" }));
  });

  it("categoria, canal, lembrete e situação saem em português; datas formatadas", () => {
    const notificacoes = secao("notificacoes").blocos[0].itens[0];
    expect(notificacoes.find((c) => c.chave === "categoria")?.valor).toBe("Escalas e trocas");
    expect(notificacoes.find((c) => c.chave === "lido_em")?.valor).toBe("06/12/2026 às 08:00");
    expect(notificacoes.find((c) => c.chave === "resolvido_em")?.valor).toBe("Não informado");
    const prefs = secao("preferencias_notificacoes").blocos;
    expect(prefs[0].itens[0].find((c) => c.chave === "lembrete_escala")?.valor).toBe("Na véspera");
    expect(prefs[1].itens[0].map((c) => c.valor)).toEqual(["Estudos", "No app", "Não"]);
    expect(secao("aparelhos_notificacoes").blocos[0].itens[0].map((c) => c.valor)).toEqual(["iPhone, Safari", "01/12/2026 às 07:00", "Ativo"]);
  });

  it("sem notificações, a seção fica vazia com a mensagem própria", () => {
    const s = montarDocumento(respostaVazia()).secoes.find((x) => x.id === "notificacoes")!;
    expect(s.vazia).toBe(true);
    expect(s.blocos[0].vazio).toBe("Você não tem notificações.");
  });

  it("a cópia nunca traz endereço de envio nem chaves do aparelho", () => {
    const doc = montarDocumento(respostaFicticia());
    const tudo = JSON.stringify(doc);
    expect(tudo).not.toMatch(/endpoint|p256dh|chave_auth/i);
  });

  it("arquivo de leitura e estruturado trazem o mesmo conteúdo da tela", () => {
    const doc = montarDocumento(respostaFicticia());
    const leitura = gerarArquivoLeitura(doc, "2026-12-08T12:00:00Z");
    expect(leitura).toContain("iPhone, Safari");
    expect(leitura).toContain("Escalas e trocas");
    const estruturado = gerarArquivoEstruturado(doc, "2026-12-08T12:00:00Z");
    expect(estruturado).toContain("iPhone, Safari");
    expect(estruturado).toContain("preferencias_notificacoes");
  });
});
