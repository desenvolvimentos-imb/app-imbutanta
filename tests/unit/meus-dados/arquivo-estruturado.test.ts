// Feature 014, T032: o arquivo estruturado é um JSON válido, com os mesmos dados da tela.
import { describe, expect, it } from "vitest";
import { montarDocumento } from "@/lib/meus-dados/documento";
import { FORMATO_VERSAO, gerarArquivoEstruturado } from "@/lib/meus-dados/arquivo-estruturado";
import { respostaFicticia, respostaVazia } from "./resposta-ficticia";

const GERADO = "2026-12-08T14:32:10-03:00";
const gerar = (r = respostaFicticia()) => JSON.parse(gerarArquivoEstruturado(montarDocumento(r), GERADO));

describe("arquivo estruturado (JSON)", () => {
  it("tem versão, data de geração, notificação e uma chave por seção", () => {
    const j = gerar();
    expect(j.formato_versao).toBe(FORMATO_VERSAO);
    expect(j.gerado_em).toBe(GERADO);
    expect(j.alerta).toMatch(/dados pessoais/);
    expect(Object.keys(j.secoes)).toEqual(["conta", "ministerios", "escalas", "disponibilidade", "quiz", "progresso", "agenda", "conteudos", "notificacoes", "preferencias_notificacoes", "aparelhos_notificacoes", "atividades", "biblia"]);
  });

  it("a conta é um objeto; o telefone vai em E.164 e a data em ISO", () => {
    const { dados } = gerar().secoes.conta;
    expect(dados.nome).toBe("Pessoa 01");
    expect(dados.telefone).toBe("+5511956732628");
    expect(dados.criado_em).toBe("2026-11-20T13:00:00+00:00");
    expect(dados.sexo).toBe("feminino");
    expect(dados.ultimo_download_em).toBeNull();
  });

  it("seção sem dados traz listas vazias, nunca a chave ausente", () => {
    const j = gerar(respostaVazia());
    expect(j.secoes.escalas.dados).toEqual({ vagas: [], respostas: [], trocas: [] });
    expect(j.secoes.quiz.dados).toEqual({ tentativas: [] });
    expect(j.secoes.progresso.dados).toEqual({ conclusoes: [] });
    expect(j.secoes.conteudos.dados).toEqual({ avisos: [], estudos: [], quizzes: [] });
  });

  it("não traz id interno nem identificação de outra pessoa", () => {
    const texto = JSON.stringify(gerar());
    expect(texto).not.toMatch(/"(id|perfil_id|pessoa_id|solicitante_id|indicada_id|decidido_por|preenchida_por)"/);
    expect(texto).not.toMatch(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/);
  });

  it("preserva acentos e caracteres especiais", () => {
    expect(gerar(respostaFicticia({ nome: "José \"Conceição\" <&>" })).secoes.conta.dados.nome).toBe('José "Conceição" <&>');
  });
});
