// Resposta fictícia de `meus_dados()` para os testes (só "Pessoa NN" e números de teste; repositório público, ADR 0004).
import type { RespostaMeusDados } from "@/lib/meus-dados/tipos";

export function respostaFicticia(sobrescrever: Partial<RespostaMeusDados["conta"]> = {}): RespostaMeusDados {
  return {
    conta: {
      nome: "Pessoa 01",
      email: "pessoa01@teste.local",
      sexo: "feminino",
      telefone: "+5511956732628",
      telefone_pais: "BR",
      papel: "membro",
      situacao: "aprovado",
      criado_em: "2026-11-20T13:00:00+00:00",
      maioridade_confirmada_em: "2026-11-20T13:00:00+00:00",
      ultimo_download_em: null,
      ...sobrescrever,
    },
    ministerios: {
      participacoes: [{ ministerio: "Louvor", papel: "participante", desde: "2026-11-21T10:00:00+00:00" }],
      pedidos: [{ ministerio: "Recepção", situacao: "pendente", criado_em: "2026-12-01T10:00:00+00:00", decidido_em: null }],
    },
    escalas: {
      vagas: [{ evento: "Culto de domingo", data: "2026-12-20", horario: "19:00:00", ministerio: "Louvor", funcao: "Vocal", rotulo: "Vocal 1", situacao_escala: "publicada" }],
      respostas: [{ evento: "Culto de domingo", data: "2026-12-20", ministerio: "Louvor", resposta: "confirmado", motivo: "Estarei lá", respondida_em: "2026-12-02T10:00:00+00:00" }],
      trocas: [{ lado: "pediu", situacao: "aguardando_indicada", criado_em: "2026-12-03T10:00:00+00:00", evento: "Culto de domingo", data: "2026-12-20", ministerio: "Louvor" }],
    },
    disponibilidade: {
      respostas: [{ consulta: "Escala de janeiro", ministerio: "Louvor", data: "2027-01-10", resposta: "disponivel", atualizada_em: "2026-12-04T10:00:00+00:00", preenchida_por_lider: true }],
      observacoes: [{ consulta: "Escala de janeiro", ministerio: "Louvor", texto: "Viajo no fim do mês", atualizada_em: "2026-12-04T10:00:00+00:00" }],
    },
    quiz: { tentativas: [{ estudo: "Estudo de Romanos", acertos: 3, total: 5, criado_em: "2026-12-05T10:00:00+00:00" }] },
    progresso: { conclusoes: [{ estudo: "Estudo de Romanos", concluido_em: "2026-12-05T09:00:00+00:00" }] },
    agenda: {
      reacoes: [{ evento: "Culto de domingo", data: "2026-12-14", emoji: "amei", criado_em: "2026-12-10T10:00:00+00:00" }],
      presencas: [{ evento: "Ensaio do Louvor", data: "2026-12-16", resposta: "vou", criado_em: "2026-12-10T11:00:00+00:00" }],
      eventos: [],
      cultos: [{ evento: "Culto de domingo", data: "2026-12-20", participacao: "Pregação" }],
    },
    conteudos: {
      avisos: [{ titulo: "Notificação da semana", criado_em: "2026-11-25T10:00:00+00:00" }],
      estudos: [],
      quizzes: [],
    },
    notificacoes: {
      notificacoes: [
        {
          categoria: "escalas_trocas",
          tipo: "escala_incluida",
          dados: { evento: "Culto de domingo", data: "2026-12-20", horario: "19:00:00", ministerio: "Louvor" },
          criado_em: "2026-12-06T10:00:00+00:00",
          lido_em: "2026-12-06T11:00:00+00:00",
          resolvido_em: null,
        },
        { categoria: "avisos", tipo: "aviso_novo", dados: { titulo: "Notificação da semana" }, criado_em: "2026-12-05T10:00:00+00:00", lido_em: null, resolvido_em: null },
      ],
    },
    preferencias_notificacoes: {
      lembrete_escala: "vespera",
      convite_recusado: false,
      convite_dispensado_em: null,
      preferencias: [{ categoria: "estudos", canal: "app", ligado: false }],
    },
    aparelhos_notificacoes: { aparelhos: [{ nome: "iPhone, Safari", ativado_em: "2026-12-01T10:00:00+00:00", estado: "ativo" }] },
    atividades: {
      total: 1,
      registros: [{ criado_em: "2026-12-02T15:00:00+00:00", area: "estudos", acao: "alterou", tipo_item: "estudo", nome_item: "Estudo fictício", ministerio: null, campos: ["titulo"] }],
    },
    biblia: {
      consentimento: { decisao: "aceito", versao_do_aviso: 1, decidido_em: "2026-12-19T12:00:00+00:00" },
      versao_padrao: "versao-ficticia",
      posicao: { versao: "versao-ficticia", livro: "livro-a", capitulo: 2 },
      marcacoes: [
        { versao: "versao-ficticia", livro: "livro-a", capitulo: 1, versiculo: 1, marcada: true, momento: "2026-12-19T12:05:00+00:00" },
        { versao: "versao-ficticia", livro: "livro-a", capitulo: 1, versiculo: 2, marcada: false, momento: "2026-12-19T12:06:00+00:00" },
      ],
    },
  };
}

/** Resposta sem nada além do cadastro. */
export function respostaVazia(): RespostaMeusDados {
  const r = respostaFicticia();
  return {
    ...r,
    ministerios: { participacoes: [], pedidos: [] },
    escalas: { vagas: [], respostas: [], trocas: [] },
    disponibilidade: { respostas: [], observacoes: [] },
    quiz: { tentativas: [] },
    progresso: { conclusoes: [] },
    agenda: { reacoes: [], presencas: [], eventos: [], cultos: [] },
    conteudos: { avisos: [], estudos: [], quizzes: [] },
    notificacoes: { notificacoes: [] },
    preferencias_notificacoes: { lembrete_escala: null, convite_recusado: null, convite_dispensado_em: null, preferencias: [] },
    aparelhos_notificacoes: { aparelhos: [] },
    atividades: { total: 0, registros: [] },
    biblia: { consentimento: null, versao_padrao: null, posicao: null, marcacoes: [] },
  };
}
