// Estados devolvidos pelas ações do Louvor (useActionState). Tudo serializável: a ação roda no servidor e a tela só mostra o que recebeu.

/** Montar o mês (037): dá certo e vai para a tabela do mês, ou devolve o que impede. */
export type EstadoMontagem = {
  erro?: string;
  erros?: string[];
  /** Surgiram rascunhos que a tela não tinha avisado: o próximo toque os refaz. */
  rascunhos?: string[];
};

/** Mudar uma regra (037): vale ao salvar. */
export type EstadoRegra = { erro?: string; info?: string };
