// Ajudantes dos testes da 006: montam variações do conjunto de regras padrão (só FICTÍCIO/genérico).
// Cada função devolve um NOVO conjunto, sem alterar `REGRAS_PADRAO_LOUVOR`.
import { regrasPadraoParaMotor } from "@/lib/louvor/regras-padrao";
import type { ClassificacaoRegra, Regra } from "@/lib/louvor/tipos";

/** Troca a classificação e/ou os parâmetros de uma regra do conjunto padrão, pelo código. */
export function alterarRegra(
  regras: Regra[], codigo: string, mudancas: { classificacao?: ClassificacaoRegra; parametros?: Record<string, unknown> },
): Regra[] {
  return regras.map((r) => (r.codigo === codigo
    ? { ...r, classificacao: mudancas.classificacao ?? r.classificacao, parametros: { ...r.parametros, ...mudancas.parametros } }
    : r));
}

/** Regras padrão com a alteração pedida. */
export function regrasComAlteracao(codigo: string, mudancas: Parameters<typeof alterarRegra>[2]): Regra[] {
  return alterarRegra(regrasPadraoParaMotor(), codigo, mudancas);
}

/** Acrescenta um limite de participações por função ao conjunto (nova regra, como a da US2). */
export function comLimitePorFuncao(
  regras: Regra[],
  codigo: string,
  funcao: string,
  opcoes: {
    maximoPorMes?: number; classificacao?: ClassificacaoRegra; vagaOpcional?: boolean;
    podeUltrapassarPara?: string[]; naoOcupaVagas?: string[];
  } = {},
): Regra[] {
  return [
    ...regras,
    {
      codigo, tipo: "limite_participacoes", classificacao: opcoes.classificacao ?? "obrigatoria",
      parametros: {
        escopo: "funcao", funcao, maximo_por_mes: opcoes.maximoPorMes ?? 1,
        nao_ocupa_vagas: opcoes.naoOcupaVagas ?? [], completa_composicao: false,
        vaga_opcional: opcoes.vagaOpcional ?? false, pode_ultrapassar_para: opcoes.podeUltrapassarPara ?? [],
      },
    },
  ];
}
