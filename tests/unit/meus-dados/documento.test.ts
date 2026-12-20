// Feature 014, T013: o documento é a base da tela e dos dois arquivos.
import { describe, expect, it } from "vitest";
import { montarDocumento } from "@/lib/meus-dados/documento";
import { SECOES } from "@/lib/meus-dados/secoes";
import { respostaFicticia, respostaVazia } from "./resposta-ficticia";

describe("montarDocumento", () => {
  it("traz as dez seções, na ordem, com os textos de cada uma", () => {
    const doc = montarDocumento(respostaFicticia());
    expect(doc.secoes.map((s) => s.id)).toEqual(["conta", "ministerios", "escalas", "disponibilidade", "quiz", "progresso", "agenda", "conteudos", "notificacoes", "preferencias_notificacoes", "aparelhos_notificacoes", "atividades", "biblia"]);
    for (const s of doc.secoes) {
      const def = SECOES.find((d) => d.id === s.id)!;
      expect(s.paraQueServe).toBe(def.paraQueServe);
      expect(s.comoCorrigirOuApagar).toBe(def.comoCorrigirOuApagar);
    }
  });

  it("formata datas, telefone, sexo e situação em português", () => {
    const conta = montarDocumento(respostaFicticia()).secoes[0].blocos[0].itens[0];
    const valor = (chave: string) => conta.find((c) => c.chave === chave)?.valor;
    expect(valor("nome")).toBe("Pessoa 01");
    expect(valor("sexo")).toBe("Feminino");
    expect(valor("telefone")).toBe("(11) 95673-2628");
    expect(valor("situacao")).toBe("Aprovada");
    expect(valor("criado_em")).toBe("20/11/2026 às 10:00");
    expect(valor("ultimo_download_em")).toBe("Não informado");
  });

  it("mantém o valor bruto para o arquivo estruturado (telefone em E.164, data em ISO)", () => {
    const conta = montarDocumento(respostaFicticia()).secoes[0].blocos[0].itens[0];
    expect(conta.find((c) => c.chave === "telefone")?.bruto).toBe("+5511956732628");
    expect(conta.find((c) => c.chave === "criado_em")?.bruto).toBe("2026-11-20T13:00:00+00:00");
  });

  it("a troca sai só com o lado da pessoa, a situação e a escala (sem a outra pessoa)", () => {
    const troca = montarDocumento(respostaFicticia()).secoes[2].blocos[2].itens[0];
    expect(troca.map((c) => c.chave)).toEqual(["lado", "situacao", "criado_em", "evento", "data", "ministerio"]);
    expect(troca[0].valor).toBe("Você pediu a troca");
  });

  it("seção sem dados fica marcada como vazia; a conta nunca", () => {
    const doc = montarDocumento(respostaVazia());
    expect(doc.secoes.find((s) => s.id === "conta")!.vazia).toBe(false);
    for (const id of ["ministerios", "escalas", "disponibilidade", "quiz", "progresso", "agenda", "conteudos"]) {
      expect(doc.secoes.find((s) => s.id === id)!.vazia).toBe(true);
    }
  });

  it("um campo a mais na resposta do banco NÃO aparece (só entra o que está definido)", () => {
    const r = respostaFicticia();
    (r.escalas.vagas[0] as Record<string, unknown>).perfil_id = "00000000-0000-0000-0000-000000000001";
    (r.conta as Record<string, unknown>).senha_hash = "x";
    const texto = JSON.stringify(montarDocumento(r));
    expect(texto).not.toContain("perfil_id");
    expect(texto).not.toContain("senha_hash");
  });

  it("não quebra com data só de dia e hora com segundos", () => {
    const vaga = montarDocumento(respostaFicticia()).secoes[2].blocos[0].itens[0];
    expect(vaga.find((c) => c.chave === "data")?.valor).toBe("20/12/2026");
    expect(vaga.find((c) => c.chave === "horario")?.valor).toBe("19:00");
  });

  it("seção Bíblia traz decisão, versão padrão, posição e marcações (com a desmarcação retida), sem campos técnicos", () => {
    const sec = montarDocumento(respostaFicticia()).secoes.find((x) => x.id === "biblia")!;
    expect(sec.blocos.map((b) => b.chave)).toEqual(["consentimento", "padrao", "posicao", "marcacoes"]);
    expect(sec.blocos[1].itens).toHaveLength(1);
    expect(sec.blocos[2].itens).toHaveLength(1);
    expect(sec.blocos[3].itens).toHaveLength(2);
    const rotulos = sec.blocos.flatMap((b) => b.itens.flatMap((i) => i.map((c) => c.rotulo)));
    expect(rotulos.join("|")).not.toMatch(/geração|revisão|sequência|operação/i);
  });
  it("sem nada guardado, os blocos pessoais da Bíblia ficam vazios", () => {
    const sec = montarDocumento(respostaVazia()).secoes.find((x) => x.id === "biblia")!;
    expect(sec.blocos.map((b) => b.itens.length)).toEqual([0, 0, 0, 0]);
  });
});
