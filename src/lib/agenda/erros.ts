// Código de erro do banco → mensagem em português (feature 024). Nunca mostra texto técnico (princípio III).
const MENSAGENS: Record<string, string> = {
  // Histórico de atividades (029): o registro falhou, então a ação inteira foi desfeita.
  historico_falhou: "Não foi possível registrar esta ação no histórico, então ela não foi feita. Tente de novo.",
  sem_permissao: "Você não tem permissão para fazer isso.",
  nao_encontrado: "Esse evento não existe mais.",
  conflito_versao: "Alguém alterou este evento enquanto você editava. Veja a versão atual antes de salvar.",
  dados_invalidos: "Confira os campos: algum dado não é válido.",
  limite_ocorrencias: "Esse evento teria datas demais. Escolha uma data final mais próxima.",
  evento_cancelado: "Este evento foi cancelado e não aceita mais reações nem respostas.",
  reacoes_desligadas: "As reações estão desligadas neste evento.",
  presenca_nao_pedida: "Este evento não pede confirmação de presença.",
  ocorrencia_passada: "Esta data já passou. Não dá mais para responder presença.",
};
export const MENSAGEM_PADRAO = "Não foi possível concluir agora. Tente de novo.";

/** Aceita o `message` de um erro do banco ("conflito_versao" ou algo que o contenha). */
export function codigoDoErro(mensagem: string | undefined | null): string | null {
  if (!mensagem) return null;
  return Object.keys(MENSAGENS).find((c) => mensagem.includes(c)) ?? null;
}

export function mensagemDoErro(mensagem: string | undefined | null): string {
  const c = codigoDoErro(mensagem);
  return c ? MENSAGENS[c] : MENSAGEM_PADRAO;
}
export const CODIGOS_DE_ERRO = Object.keys(MENSAGENS);
