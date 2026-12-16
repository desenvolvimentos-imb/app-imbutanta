// Tradução dos erros das trilhas para o português das telas (RF-005, RF-007, RF-010). Nunca devolve texto técnico do banco. Os códigos são os do contrato
// (specs/019-trilhas-de-estudo/contracts/banco-rpc.md); as mensagens de limite dizem o número.
import { MAX_DESCRICAO, MAX_NOME, MAX_OBSERVACAO, MAX_PASSOS, MAX_TRILHAS_POR_ESCOPO } from "@/lib/trilhas/limites";

export const MSG_FALHA = "Não foi possível salvar agora. Confira a conexão e tente de novo.";
export const MSG_SESSAO = "Sua sessão terminou. Entre de novo para continuar.";
export const MSG_CONFLITO = "Esta trilha mudou enquanto você editava. Nada do que você escreveu foi perdido: veja a versão atual e salve de novo.";

const PROPRIAS: Record<string, string> = {
  // Histórico de atividades (029): o registro falhou, então a ação inteira foi desfeita.
  historico_falhou: "Não foi possível registrar esta ação no histórico, então ela não foi feita. Tente de novo.",
  sem_permissao: "Você não tem permissão para fazer isto nesta trilha.",
  nao_encontrado: "Trilha não encontrada.",
  conflito_versao: MSG_CONFLITO,
  nome_invalido: `Informe o nome da trilha (até ${MAX_NOME} caracteres, não só espaços).`,
  descricao_longa: `A descrição pode ter no máximo ${MAX_DESCRICAO} caracteres.`,
  observacao_longa: `A observação de um passo pode ter no máximo ${MAX_OBSERVACAO} caracteres.`,
  passos_demais: `Uma trilha pode ter no máximo ${MAX_PASSOS} passos.`,
  passos_invalidos: "Os passos da trilha estão inválidos. Recarregue a página e tente de novo.",
  passo_repetido: "O mesmo estudo não pode aparecer duas vezes na mesma trilha.",
  estudo_fora_do_escopo: "Um dos estudos não está disponível para esta trilha. Uma trilha da igreja só aceita estudos da igreja; uma de ministério aceita os da igreja e os do próprio ministério.",
  estudo_nao_publicado: "Só é possível acrescentar estudos que já estão publicados.",
  limite_trilhas: `Este grupo já tem ${MAX_TRILHAS_POR_ESCOPO} trilhas, que é o limite. Exclua uma que não usa mais para criar outra.`,
  trilha_publicada_sem_passos: "Uma trilha publicada precisa ter ao menos um passo. Arquive a trilha se não quiser mais mostrá-la.",
  sem_passos: "Para publicar, a trilha precisa ter ao menos um passo.",
  transicao_invalida: "Esta ação não é possível na situação atual da trilha.",
  trilha_nao_marcavel: "Só uma trilha da igreja, já publicada, pode ser a trilha “Comece por aqui”.",
  ministerio_inativo: "O ministério desta trilha está desativado. Não é possível publicá-la nem reativá-la.",
  escopo_imutavel: "O escopo de uma trilha não pode mudar depois de criada.",
};

type ErroDoBanco = { message?: string | null; code?: string | null; details?: string | null } | null | undefined;

export function codigoDoErro(erro: ErroDoBanco): string {
  return (erro?.message ?? "").trim();
}

export function mensagemDeErroTrilha(erro: ErroDoBanco): string {
  const codigo = codigoDoErro(erro);
  if (codigo === "passo_nao_publicado") {
    const quais = erro?.details ? ` Publique antes: ${erro.details}.` : "";
    return `Para publicar, todos os estudos da trilha precisam estar publicados.${quais}`;
  }
  if (PROPRIAS[codigo]) return PROPRIAS[codigo];
  if (erro?.code === "22P02") return PROPRIAS.nao_encontrado;
  if (erro?.code === "28000") return MSG_SESSAO;
  return MSG_FALHA;
}
