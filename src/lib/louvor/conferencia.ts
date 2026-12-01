// Conferência do mês (RF-040 a RF-042): a partir das escalas ATUAIS, lista as regras obrigatórias
// descumpridas (com data, pessoa e motivo), as preferências flexibilizadas e as vagas em aberto, e diz
// a situação do mês. "Sem pendências" só quando nenhuma regra obrigatória está descumprida; se todas as
// violações foram aceitas pelo líder ao ser avisado, a situação é "com exceções do líder". Registro de
// exceção sem violação correspondente é ignorado (corrigir a ultrapassagem faz o item sumir).
import { criarContexto } from "./contexto";
import { dataCurta } from "./mes";
import { textoDaFlexibilizacao, textoDaViolacao } from "./textos";
import type { DadosLouvor, ExcecaoDoLider, Flexibilizacao, SituacaoDoMes, Verificacao, Violacao } from "./tipos";
import { verificar } from "./verificar";

/** Só estas violações podem ser aceitas pelo líder como exceção (RF-041). */
const REGRAS_ACEITAVEIS = new Set(["vocal3_complementar", "uma_funcao_por_culto"]);

export type ItemDeViolacao = { violacao: Violacao; texto: string; excecaoDoLider: boolean };
export type ItemDeFlexibilizacao = { flexibilizacao: Flexibilizacao; texto: string };

export type Conferencia = {
  situacao: SituacaoDoMes;
  violacoes: ItemDeViolacao[];
  flexibilizacoes: ItemDeFlexibilizacao[];
  /** Informativo: não muda a situação do mês. */
  vagasEmAberto: { data: string; rotulo: string }[];
};

/** Esta violação foi aceita pelo líder? (o registro é da mesma escala, pessoa e regra) */
function foiAceita(v: Violacao, excecoes: ExcecaoDoLider[]): boolean {
  if (!REGRAS_ACEITAVEIS.has(v.codigo) || v.pessoaId === null) return false;
  return excecoes.some((x) => x.escalaId === v.dados.escalaId && x.pessoaId === v.pessoaId && x.regra === v.codigo);
}

export function situacaoDoMes(verificacao: Verificacao, excecoes: ExcecaoDoLider[]): SituacaoDoMes {
  // Composição vocal incompleta nunca é aceitável como exceção do líder: a regra não é flexibilizada.
  if (verificacao.composicoesIncompletas.length > 0) return "com_pendencias";
  if (verificacao.violacoes.length === 0) return "sem_pendencias";
  return verificacao.violacoes.every((v) => foiAceita(v, excecoes)) ? "com_excecoes_do_lider" : "com_pendencias";
}

export function montarConferencia(dados: DadosLouvor): Conferencia {
  const ctx = criarContexto(dados);
  const verificacao = verificar(dados);
  const nomeDe = (id: string) => ctx.nome(id);
  return {
    situacao: situacaoDoMes(verificacao, dados.excecoesDoLider),
    violacoes: [...verificacao.violacoes, ...verificacao.composicoesIncompletas]
      .sort((a, b) => (a.data === b.data ? 0 : a.data < b.data ? -1 : 1))
      .map((violacao) => {
        const excecaoDoLider = foiAceita(violacao, dados.excecoesDoLider);
        const texto = textoDaViolacao(violacao, nomeDe);
        return { violacao, excecaoDoLider, texto: excecaoDoLider ? `${texto} (exceção feita pelo líder)` : texto };
      }),
    flexibilizacoes: verificacao.flexibilizacoes.map((flexibilizacao) => ({ flexibilizacao, texto: textoDaFlexibilizacao(flexibilizacao, nomeDe) })),
    vagasEmAberto: verificacao.vagasEmAberto,
  };
}

/** "08/11, Baixo" para as listas de vagas em aberto. */
export const textoDaVagaEmAberto = (v: { data: string; rotulo: string }) => `${dataCurta(v.data)}, ${v.rotulo}`;
