// Mensagens do histórico de atividades (029). O banco recusa a ação inteira quando não consegue registrá-la (`historico_falhou`): a pessoa vê um texto claro.
export const MENSAGEM_HISTORICO_FALHOU = "Não foi possível registrar esta ação no histórico, então ela não foi feita. Tente de novo.";
export const MENSAGEM_ENTRADA_FALHOU = "Não foi possível entrar agora. Tente de novo.";

/** O erro devolvido pelo banco foi a recusa por falha de registro? */
export function falhouRegistro(mensagem: string | null | undefined): boolean {
  return /historico_falhou/.test(mensagem ?? "");
}
