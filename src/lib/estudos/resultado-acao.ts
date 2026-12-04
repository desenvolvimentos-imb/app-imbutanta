// O que as ações de gestão de estudos devolvem à tela (nunca lançam para a pessoa): ou deu certo, ou vem a mensagem em
// português e, quando dá para saber, ONDE está o problema (campo ou posição do bloco) para a tela marcar junto do campo.
export type ResultadoAcao<T extends object = object> =
  | ({ ok: true } & T)
  | { ok: false; erro: string; /** Código estável do banco, quando a falha veio dele. */ codigo?: string; campo?: "escopo" | "titulo" | "resumo" | "capa"; bloco?: number };
