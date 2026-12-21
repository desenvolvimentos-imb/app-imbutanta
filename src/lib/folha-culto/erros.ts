import { traduzirErro } from "@/lib/auth/mensagens-erro";

const MENSAGENS = new Map([
  ["sem_permissao", "Você não tem permissão para fazer isso."],
  ["nao_encontrado", "A folha do culto está indisponível."],
  ["culto_invalido", "Escolha um culto válido da Agenda."],
  ["culto_cancelado", "Este culto foi cancelado."],
  ["conflito_versao", "A ordem foi alterada por outra pessoa. Recarregue para ver a versão atual."],
  ["limite_momentos", "A ordem pode ter até 40 momentos."],
  ["momento_invalido", "Confira os campos dos momentos."],
  ["responsavel_invalido", "Escolha uma pessoa escalada neste culto ou digite um nome."],
  ["ordem_sem_momentos", "A ordem publicada precisa ter pelo menos um momento."],
  ["ordem_ja_existe", "Já há momentos neste culto. Confirme para substituí-los."],
  ["ordem_origem_vazia", "A ordem do culto de origem está vazia."],
]);

export function mensagemDoErroDaFolha(codigo: string): string {
  if (["escala_cancelada", "escala_somente_leitura", "ministerio_inativo"].includes(codigo)) {
    return traduzirErro({ message: codigo });
  }
  return MENSAGENS.get(codigo) ?? "Não foi possível carregar os dados da folha do culto. Tente de novo.";
}
