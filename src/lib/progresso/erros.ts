// Tradução dos erros da conclusão para o português das telas (RF-006, RF-007). Nunca devolve texto técnico do banco.
export const MSG_INDISPONIVEL = "Este estudo não está mais disponível.";
export const MSG_FALHA = "Não foi possível salvar agora. Confira a conexão e tente de novo.";
export const MSG_SESSAO = "Sua sessão terminou. Entre de novo para continuar.";

type ErroDoBanco = { message?: string | null; code?: string | null } | null | undefined;

/** O código estável do banco (`estudo_indisponivel`...) vira mensagem; `22P02` (id mal formado) conta como estudo indisponível. */
export function mensagemDeErroConclusao(erro: ErroDoBanco): string {
  const texto = erro?.message ?? "";
  if (erro?.code === "22P02" || texto.includes("estudo_indisponivel")) return MSG_INDISPONIVEL;
  if (erro?.code === "28000" || texto.includes("nao_autenticado")) return MSG_SESSAO;
  return MSG_FALHA;
}
