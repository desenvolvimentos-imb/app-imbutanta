// Textos de erro e de confirmação das notificações, em português simples e sem termo técnico (feature 015, contracts/rotas-e-telas.md).
export const MSG_FALHA = "Não conseguimos fazer isso agora. Tente de novo em instantes.";
export const MSG_LIMITE_APARELHOS = "Você já tem 5 aparelhos. Remova um para ativar este.";
export const MSG_TESTE_FREQUENTE = "Espere um minuto para enviar outro teste.";
export const MSG_TESTE_ENVIADO = "Enviamos uma notificação de teste. Pode demorar alguns segundos.";
export const MSG_APARELHO_NAO_ENCONTRADO = "Não encontramos este aparelho. Ative as notificações de novo.";
export const MSG_APARELHO_INVALIDO = "Não foi possível ativar as notificações neste aparelho. Tente de novo.";
export const MSG_CATEGORIA_INVALIDA = "Esta opção não está disponível para você.";

/** Traduz o código devolvido pelas funções do banco. Código desconhecido vira a mensagem geral (nunca texto técnico). */
export function traduzirErroNotificacoes(codigo: string | null | undefined): string {
  switch (codigo) {
    case "limite_aparelhos":
      return MSG_LIMITE_APARELHOS;
    case "teste_muito_frequente":
      return MSG_TESTE_FREQUENTE;
    case "aparelho_nao_encontrado":
      return MSG_APARELHO_NAO_ENCONTRADO;
    case "aparelho_invalido":
      return MSG_APARELHO_INVALIDO;
    case "categoria_invalida":
    case "valor_invalido":
      return MSG_CATEGORIA_INVALIDA;
    default:
      return MSG_FALHA;
  }
}
