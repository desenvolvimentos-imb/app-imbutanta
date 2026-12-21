import { describe, expect, it } from "vitest";
import { montarFolha } from "@/lib/folha-culto/visao";
import type { LeituraDaFolha } from "@/lib/folha-culto/tipos";

const leitura = {
  culto: {
    ocorrencia_id: "culto", titulo: "Culto da manhã", data: "2026-12-27",
    hora_inicio: "09:00:00", hora_fim: null, dia_inteiro: false,
    local: "Templo", cancelada: false, ministerio_nome: null,
  },
  papel: "escalada", ordem_publicada: true, edicao: null,
  ordem: { situacao: "publicada", momentos: [{
    posicao: 1, titulo: "Leitura", duracao_minutos: 5, observacao: "João 3:16",
    responsavel: { tipo: "pessoa", nome: "Pessoa 01" }, meu: true,
  }] },
  escalas: [{
    id: "escala", ministerio_id: "ministerio", ministerio: "Recepção",
    evento: "Culto", data: "2026-12-27", horario: "09:00:00", divergente: false,
    vagas: [{ funcao: "Recepção", rotulo: null, pessoa: { nome: "Pessoa 01" }, em_aberto: false, minha: true }],
  }],
} satisfies LeituraDaFolha;

function chaves(valor: unknown): string[] {
  if (!valor || typeof valor !== "object") return [];
  if (Array.isArray(valor)) return valor.flatMap(chaves);
  return Object.entries(valor).flatMap(([chave, dado]) => [chave, ...chaves(dado)]);
}

describe("modelo compartilhado da folha", () => {
  it("preserva os dados de culto, ordem e escalas usados na tela, no papel e no telão", () => {
    const folha = montarFolha(leitura);
    expect(folha.culto).toEqual(leitura.culto);
    expect(folha.ordem).toEqual(leitura.ordem);
    expect(folha.escalas).toEqual(leitura.escalas);
    expect(folha.duracaoPrevista).toBe(5);
  });

  it("representa a ausência de ordem publicada e de escalas", () => {
    const folha = montarFolha({ ...leitura, ordem: null, ordem_publicada: false, escalas: [] });
    expect(folha.ordem).toBeNull();
    expect(folha.duracaoPrevista).toBeNull();
    expect(folha.escalas).toEqual([]);
  });

  it("seleciona só campos de leitura, inclusive nos objetos aninhados", () => {
    const vaga = { ...leitura.escalas[0].vagas[0], resposta: "recusado", motivo: "privado",
      pessoa: { nome: "Pessoa 01", telefone: "privado", sexo: "privado", email: "privado", "e-mail": "privado" } };
    const folha = montarFolha({
      ...leitura,
      escalas: [{ ...leitura.escalas[0], vagas: [vaga] }],
      edicao: { versao: 1, momentos_ids: [], pessoas: [{ id: "pessoa", nome: "Pessoa 01" }], responsaveis: [] },
    });
    for (const chave of ["resposta", "motivo", "telefone", "sexo", "email", "e-mail", "edicao"]) {
      expect(chaves(folha)).not.toContain(chave);
    }
  });
});
