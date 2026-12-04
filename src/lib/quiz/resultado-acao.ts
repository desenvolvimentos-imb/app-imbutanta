// O que as ações de gestão do quiz devolvem à tela (nunca lançam): ou deu certo, ou vem a mensagem em português e, quando o
// banco informa, ONDE está o problema (pergunta e campo), para a tela marcar junto do campo.
export type ResultadoAcaoQuiz<T extends object = object> =
  | ({ ok: true } & T)
  | { ok: false; erro: string; codigo?: string; pergunta?: number; campo?: string };
