// Avisos curtos que as telas de gestão mostram depois de uma ação (vêm em `?alerta=<código>`; o texto é sempre desta tabela).
export const ALERTAS_ESTUDO: Record<string, string> = {
  salvo: "Estudo salvo.",
  publicado: "Estudo publicado.",
  despublicado: "O estudo voltou a ser rascunho: os leitores não o veem mais.",
  arquivado: "Estudo arquivado. Ele continua consultável em Arquivados.",
  desarquivado: "Estudo desarquivado: os leitores voltam a vê-lo na lista.",
  excluido: "Estudo excluído.",
  "quiz-publicado": "Quiz publicado: quem lê o estudo já pode respondê-lo.",
  "quiz-excluido": "Quiz excluído, junto com os resultados.",
  "quiz-rascunho": "O quiz voltou a rascunho: os leitores não o veem mais.",
};
