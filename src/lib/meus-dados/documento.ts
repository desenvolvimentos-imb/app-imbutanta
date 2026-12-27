// O DOCUMENTO de "Meus dados": modelo único de que partem a tela, o arquivo de leitura e o arquivo estruturado (ADR 0023). Como os três leem o
// MESMO objeto, a cópia é, por construção, o que a tela mostra (RF-010). Função pura: recebe a resposta do banco e os textos das seções.
// SÓ SERVIDOR (o telefone é formatado com a biblioteca de telefones).
import { formatarTelefone } from "@/lib/telefone/exibir";
import { mensagemDoNotificacao } from "@/lib/notificacoes/mensagem";
import { NOME_DA_CATEGORIA } from "@/lib/notificacoes/tipos";
import type { DadosDoNotificacao, TipoNotificacao } from "@/lib/notificacoes/tipos";
import { AREAS, ACOES, TIPOS } from "@/lib/historico/rotulos";
import { SECOES } from "./secoes";
import type { Bloco, Campo, Documento, IdSecao, RespostaMeusDados, SecaoDoc } from "./tipos";

const NAO_INFORMADO = "Não informado";
const FUSO = "America/Sao_Paulo";

type Formato = "texto" | "data" | "datahora" | "hora" | "booleano" | "numero" | "telefone" | { rotulos: Record<string, string> };

const PAPEL_CONTA = { membro: "Membro", lider: "Líder de ministério", administrador: "Administrador" };
const SITUACAO_CONTA = {
  pendente: "Aguardando aprovação",
  aprovado: "Aprovada",
  recusado: "Recusada",
  acesso_removido: "Acesso removido",
};
const SEXO = { masculino: "Masculino", feminino: "Feminino" };
const PAPEL_MINISTERIO = { participante: "Participante", lider: "Líder" };
const SITUACAO_PEDIDO = { pendente: "Aguardando decisão", aceito: "Aceito", recusado: "Recusado", cancelado: "Cancelado" };
const SITUACAO_ESCALA = { rascunho: "Rascunho", publicada: "Publicada", cancelada: "Cancelada" };
const RESPOSTA_ESCALA = { confirmado: "Você confirmou", recusado: "Você recusou" };
const SITUACAO_TROCA = {
  aguardando_indicada: "Aguardando a resposta da pessoa indicada",
  aguardando_lider: "Aguardando a decisão do líder",
  aprovado: "Aprovada",
  recusado_indicada: "Recusada pela pessoa indicada",
  recusado_lider: "Recusada pelo líder",
  cancelado: "Cancelada",
  sem_efeito: "Sem efeito",
};
const LADO_TROCA = { pediu: "Você pediu a troca", foi_indicada: "Você foi indicada(o) para a troca" };
const EMOJI_REACAO = { curtir: "Curtir", amei: "Amei", orar: "Orar", celebrar: "Celebrar", sorriso: "Sorriso" };
const RESPOSTA_PRESENCA = { vou: "Vou", nao_vou: "Não vou" };
const CANAL_NOTIFICACAO = { app: "No app", aparelho: "No aparelho" };
const LEMBRETE_ESCALA = { vespera: "Na véspera", tres_dias: "Três dias antes", ambos: "Na véspera e três dias antes" };
const ESTADO_APARELHO = { ativo: "Ativo", desativado: "Desativado" };
const RESPOSTA_DISPONIBILIDADE = { disponivel: "Disponível", indisponivel: "Indisponível" };

type DefCampo = { chave: string; rotulo: string; formato: Formato };
const c = (chave: string, rotulo: string, formato: Formato = "texto"): DefCampo => ({ chave, rotulo, formato });

type DefBloco = { chave: string; titulo: string; tipo: "registro" | "lista"; vazio: string; campos: DefCampo[] };

// O que cada seção mostra, na ordem. As chaves são as da resposta de `meus_dados()` (data-model.md).
const BLOCOS: Record<IdSecao, DefBloco[]> = {
  conta: [
    {
      chave: "dados",
      titulo: "Seus dados",
      tipo: "registro",
      vazio: "Não há nada registrado nesta seção.",
      campos: [
        c("nome", "Nome"),
        c("email", "E-mail"),
        c("sexo", "Sexo", { rotulos: SEXO }),
        c("telefone", "Telefone (WhatsApp)", "telefone"),
        c("papel", "Papel", { rotulos: PAPEL_CONTA }),
        c("situacao", "Situação da conta", { rotulos: SITUACAO_CONTA }),
        c("criado_em", "Conta criada em", "datahora"),
        c("maioridade_confirmada_em", "Confirmação de idade em", "datahora"),
        c("ultimo_download_em", "Último download desta cópia", "datahora"),
      ],
    },
  ],
  ministerios: [
    {
      chave: "participacoes",
      titulo: "Ministérios de que você participa",
      tipo: "lista",
      vazio: "Você não participa de nenhum ministério.",
      campos: [c("ministerio", "Ministério"), c("papel", "Papel", { rotulos: PAPEL_MINISTERIO }), c("desde", "Desde", "datahora")],
    },
    {
      chave: "pedidos",
      titulo: "Pedidos para entrar em ministérios",
      tipo: "lista",
      vazio: "Não há pedidos registrados.",
      campos: [
        c("ministerio", "Ministério"),
        c("situacao", "Situação", { rotulos: SITUACAO_PEDIDO }),
        c("criado_em", "Pedido feito em", "datahora"),
        c("decidido_em", "Decidido em", "datahora"),
      ],
    },
  ],
  escalas: [
    {
      chave: "vagas",
      titulo: "Vagas em que você foi escalado",
      tipo: "lista",
      vazio: "Você não foi escalado em nenhuma vaga.",
      campos: [
        c("evento", "Evento"),
        c("data", "Data", "data"),
        c("horario", "Horário", "hora"),
        c("ministerio", "Ministério"),
        c("funcao", "Função"),
        c("rotulo", "Vaga"),
        c("situacao_escala", "Situação da escala", { rotulos: SITUACAO_ESCALA }),
      ],
    },
    {
      chave: "respostas",
      titulo: "Respostas às escalas",
      tipo: "lista",
      vazio: "Você não respondeu a nenhuma escala.",
      campos: [
        c("evento", "Evento"),
        c("data", "Data", "data"),
        c("ministerio", "Ministério"),
        c("resposta", "Resposta", { rotulos: RESPOSTA_ESCALA }),
        c("motivo", "Motivo"),
        c("respondida_em", "Respondida em", "datahora"),
      ],
    },
    {
      chave: "trocas",
      titulo: "Pedidos de troca em que você aparece",
      tipo: "lista",
      vazio: "Não há pedidos de troca registrados.",
      campos: [
        c("lado", "O que aconteceu", { rotulos: LADO_TROCA }),
        c("situacao", "Situação", { rotulos: SITUACAO_TROCA }),
        c("criado_em", "Pedido feito em", "datahora"),
        c("evento", "Evento"),
        c("data", "Data", "data"),
        c("ministerio", "Ministério"),
      ],
    },
  ],
  disponibilidade: [
    {
      chave: "respostas",
      titulo: "Suas respostas de disponibilidade",
      tipo: "lista",
      vazio: "Você não respondeu a nenhuma consulta de disponibilidade.",
      campos: [
        c("consulta", "Consulta"),
        c("ministerio", "Ministério"),
        c("data", "Data", "data"),
        c("resposta", "Resposta", { rotulos: RESPOSTA_DISPONIBILIDADE }),
        c("atualizada_em", "Atualizada em", "datahora"),
        c("preenchida_por_lider", "Preenchida por um líder", "booleano"),
      ],
    },
    {
      chave: "observacoes",
      titulo: "Suas observações",
      tipo: "lista",
      vazio: "Não há observações registradas.",
      campos: [c("consulta", "Consulta"), c("ministerio", "Ministério"), c("texto", "Observação"), c("atualizada_em", "Atualizada em", "datahora")],
    },
  ],
  quiz: [
    {
      chave: "tentativas",
      titulo: "Suas tentativas",
      tipo: "lista",
      vazio: "Você não respondeu a nenhum quiz.",
      campos: [c("estudo", "Estudo"), c("acertos", "Acertos", "numero"), c("total", "Total de perguntas", "numero"), c("criado_em", "Feita em", "datahora")],
    },
  ],
  progresso: [
    {
      chave: "conclusoes",
      titulo: "Seus estudos concluídos",
      tipo: "lista",
      vazio: "Você não marcou nenhum estudo como concluído.",
      campos: [c("estudo", "Estudo"), c("concluido_em", "Concluído em", "datahora")],
    },
  ],
  agenda: [
    {
      chave: "reacoes",
      titulo: "Suas reações",
      tipo: "lista",
      vazio: "Você não reagiu a nenhum evento.",
      campos: [c("evento", "Evento"), c("data", "Data", "data"), c("emoji", "Reação", { rotulos: EMOJI_REACAO }), c("criado_em", "Dada em", "datahora")],
    },
    {
      chave: "presencas",
      titulo: "Suas confirmações de presença",
      tipo: "lista",
      vazio: "Você não confirmou presença em nenhum evento.",
      campos: [c("evento", "Evento"), c("data", "Data", "data"), c("resposta", "Resposta", { rotulos: RESPOSTA_PRESENCA }), c("criado_em", "Respondida em", "datahora")],
    },
    {
      chave: "eventos",
      titulo: "Eventos que você criou",
      tipo: "lista",
      vazio: "Você não criou eventos.",
      campos: [c("titulo", "Título"), c("primeira_data", "Primeira data", "data"), c("criado_em", "Criado em", "datahora")],
    },
    {
      chave: "cultos",
      titulo: "Sua participação na ordem dos cultos",
      tipo: "lista",
      vazio: "Você não aparece na ordem de nenhum culto.",
      campos: [c("evento", "Culto"), c("data", "Data", "data"), c("participacao", "Participação")],
    },
  ],
  notificacoes: [
    {
      chave: "notificacoes",
      titulo: "Suas notificações",
      tipo: "lista",
      vazio: "Você não tem notificações.",
      campos: [
        c("mensagem", "Notificação"),
        c("categoria", "Categoria", { rotulos: NOME_DA_CATEGORIA }),
        c("criado_em", "Recebido em", "datahora"),
        c("lido_em", "Lido em", "datahora"),
        c("resolvido_em", "Resolvido em", "datahora"),
      ],
    },
  ],
  preferencias_notificacoes: [
    {
      chave: "lembrete",
      titulo: "Lembrete de escala",
      tipo: "registro",
      vazio: "Você não mudou nenhuma preferência.",
      campos: [c("lembrete_escala", "Lembrete de escala", { rotulos: LEMBRETE_ESCALA }), c("convite_recusado", "Disse que não quer o convite", "booleano")],
    },
    {
      chave: "preferencias",
      titulo: "Categorias que você mudou",
      tipo: "lista",
      vazio: "Você não mudou nenhuma preferência.",
      campos: [c("categoria", "Categoria", { rotulos: NOME_DA_CATEGORIA }), c("canal", "Onde", { rotulos: CANAL_NOTIFICACAO }), c("ligado", "Ligado", "booleano")],
    },
  ],
  aparelhos_notificacoes: [
    {
      chave: "aparelhos",
      titulo: "Seus aparelhos",
      tipo: "lista",
      vazio: "Você não ativou notificações em nenhum aparelho.",
      campos: [c("nome", "Aparelho"), c("ativado_em", "Ativado em", "datahora"), c("estado", "Situação", { rotulos: ESTADO_APARELHO })],
    },
  ],
  atividades: [
    {
      chave: "registros",
      titulo: "O que você fez no app",
      tipo: "lista",
      vazio: "Ainda não há atividades suas registradas.",
      campos: [
        c("criado_em", "Quando", "datahora"),
        c("area", "Área", { rotulos: AREAS }),
        c("acao", "Ação", { rotulos: ACOES }),
        c("tipo_item", "Tipo de item", { rotulos: Object.fromEntries(Object.entries(TIPOS).map(([k, v]) => [k, v.replace(/^(o|a|os|as) /, "")])) }),
        c("nome_item", "Item"),
        c("ministerio", "Ministério"),
        c("campos", "Campos alterados"),
      ],
    },
  ],
  biblia: [
    {
      chave: "consentimento",
      titulo: "Sua decisão sobre guardar marcações",
      tipo: "registro",
      vazio: "Você ainda não decidiu se o app pode guardar suas marcações, posição de leitura e versão padrão.",
      campos: [
        c("decisao", "Decisão", { rotulos: { aceito: "Aceitou", recusado: "Recusou", retirado: "Retirou o consentimento" } }),
        c("decidido_em", "Quando", "datahora"),
        c("versao_do_aviso", "Versão do aviso", "numero"),
      ],
    },
    {
      chave: "padrao",
      titulo: "Versão padrão escolhida",
      tipo: "registro",
      vazio: "Você não escolheu uma versão padrão.",
      campos: [c("versao_padrao", "Versão")],
    },
    {
      chave: "posicao",
      titulo: "Onde você parou de ler",
      tipo: "registro",
      vazio: "Nenhuma posição de leitura guardada.",
      campos: [c("versao", "Versão"), c("livro", "Livro"), c("capitulo", "Capítulo", "numero")],
    },
    {
      chave: "marcacoes",
      titulo: "Seus versículos marcados",
      tipo: "lista",
      vazio: "Nenhuma marcação guardada.",
      campos: [c("versao", "Versão"), c("livro", "Livro"), c("capitulo", "Capítulo", "numero"), c("versiculo", "Versículo", "numero"), c("marcada", "Marcado", "booleano"), c("momento", "Quando", "datahora")],
    },
  ],
  conteudos: [
    {
      chave: "avisos",
      titulo: "Avisos que você criou",
      tipo: "lista",
      vazio: "Você não criou avisos.",
      campos: [c("titulo", "Título"), c("criado_em", "Criado em", "datahora")],
    },
    {
      chave: "estudos",
      titulo: "Estudos que você criou",
      tipo: "lista",
      vazio: "Você não criou estudos.",
      campos: [c("titulo", "Título"), c("criado_em", "Criado em", "datahora")],
    },
    {
      chave: "quizzes",
      titulo: "Quizzes que você criou",
      tipo: "lista",
      vazio: "Você não criou quizzes.",
      campos: [c("estudo", "Estudo do quiz"), c("criado_em", "Criado em", "datahora")],
    },
  ],
};

function formatarData(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : iso;
}

export function formatarDataHora(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const f = new Intl.DateTimeFormat("pt-BR", { timeZone: FUSO, day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }).format(d);
  return f.replace(", ", " às ");
}

function formatarValor(bruto: unknown, formato: Formato, resposta: Record<string, unknown>): string {
  if (bruto === null || bruto === undefined || bruto === "") return NAO_INFORMADO;
  if (typeof formato === "object") return formato.rotulos[String(bruto)] ?? String(bruto);
  switch (formato) {
    case "data":
      return formatarData(String(bruto));
    case "datahora":
      return formatarDataHora(String(bruto));
    case "hora":
      return String(bruto).slice(0, 5);
    case "booleano":
      return bruto ? "Sim" : "Não";
    case "numero":
      return String(bruto);
    case "telefone":
      return formatarTelefone(String(bruto), (resposta.telefone_pais as string | null) ?? null) ?? String(bruto);
    default:
      return String(bruto);
  }
}

function paraCampos(linha: Record<string, unknown>, defs: DefCampo[]): Campo[] {
  // Só os campos definidos entram: um campo a mais na resposta do banco NUNCA aparece na cópia sem alguém decidir (e registrar).
  return defs.map((d) => {
    const bruto = (linha[d.chave] ?? null) as Campo["bruto"];
    return { chave: d.chave, rotulo: d.rotulo, valor: formatarValor(bruto, d.formato, linha), bruto };
  });
}

/** Junta a resposta do banco com os textos das seções. Ordem das seções, dos blocos e das linhas é a do banco (mais recente primeiro). */
export function montarDocumento(resposta: RespostaMeusDados): Documento {
  const secoes: SecaoDoc[] = SECOES.map((def) => {
    const dadosSecao = (resposta as unknown as Record<string, Record<string, unknown>>)[def.id] ?? {};
    const blocos: Bloco[] = BLOCOS[def.id].map((b) => {
      let origem = b.tipo === "registro" ? [dadosSecao] : ((dadosSecao[b.chave] as Record<string, unknown>[] | undefined) ?? []);
      // A cópia mostra a MESMA frase da tela de Notificações (a mensagem é montada de `tipo` + `dados`, que não têm nome de outra pessoa).
      if (def.id === "notificacoes") {
        origem = origem.map((l) => ({ ...l, mensagem: mensagemDoNotificacao(l.tipo as TipoNotificacao, (l.dados ?? {}) as DadosDoNotificacao) }));
      }
      if (def.id === "biblia") {
        if (b.chave === "consentimento") origem = dadosSecao.consentimento ? [dadosSecao.consentimento as Record<string, unknown>] : [];
        else if (b.chave === "padrao") origem = dadosSecao.versao_padrao ? [{ versao_padrao: dadosSecao.versao_padrao }] : [];
        else if (b.chave === "posicao") origem = dadosSecao.posicao ? [dadosSecao.posicao as Record<string, unknown>] : [];
      }
      if (def.id === "atividades") origem = origem.map((l) => ({ ...l, campos: Array.isArray(l.campos) ? l.campos.join(", ") : null }));
      return { chave: b.chave, titulo: b.titulo, tipo: b.tipo, vazio: b.vazio, itens: origem.map((l) => paraCampos(l, b.campos)) };
    });
    return {
      id: def.id,
      titulo: def.titulo,
      paraQueServe: def.paraQueServe,
      comoCorrigirOuApagar: def.comoCorrigirOuApagar,
      blocos,
      // A conta sempre tem dados; as demais estão vazias quando nenhum bloco tem linha.
      vazia: blocos.every((b) => b.itens.length === 0),
    };
  });
  return { secoes, ultimoDownloadEm: resposta.conta.ultimo_download_em };
}
