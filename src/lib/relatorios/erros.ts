// Erros dos relatórios (feature 020). A mensagem técnica do banco NUNCA chega à tela (constituição III).

/** Sem permissão ou ministério que não existe: o banco responde igual aos dois, e a rota responde "página inexistente". */
export class ErroSemAcessoRelatorio extends Error {
  constructor() {
    super("Sem acesso ao relatório.");
    this.name = "ErroSemAcessoRelatorio";
  }
}

export class ErroPeriodoRelatorio extends Error {
  constructor() {
    super("Período inválido.");
    this.name = "ErroPeriodoRelatorio";
  }
}

export class ErroConsultaRelatorios extends Error {
  constructor() {
    super("Não foi possível carregar o relatório agora.");
    this.name = "ErroConsultaRelatorios";
  }
}

/** Traduz o erro do banco para um dos três erros acima (o resto é falha de consulta e fica registrado só pelo código, sem dados). */
export function traduzirErro(origem: string, mensagem: string): Error {
  if (mensagem.includes("sem_permissao") || mensagem.includes("nao_encontrado")) return new ErroSemAcessoRelatorio();
  if (mensagem.includes("periodo_invalido")) return new ErroPeriodoRelatorio();
  console.error(`[relatorios] falha ao ${origem}`);
  return new ErroConsultaRelatorios();
}
