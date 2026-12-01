// Regras padrão do Louvor, iguais às cadastradas pela migração
// supabase/migrations/20261125120003_louvor_regras_padrao.sql (função `semear_regras_louvor`).
// Servem ao script local (que roda o motor sem banco) e aos testes. Um teste de integração
// (tests/integration/louvor-regras-padrao.test.ts) confere que as duas fontes são IGUAIS; se mudar
// uma, mude a outra por uma NOVA migração (nunca editando a aplicada).
// Nenhum nome de pessoa aqui: só números, nomes de funções e listas de prioridade.
import type { Regra, RegraDoConjunto } from "./tipos";

export type RegraPadrao = Regra & { ordem: number };

/**
 * Códigos das regras essenciais do Louvor (a geração não funciona sem elas; ver `tipos-regra.ts`).
 * O banco marca as mesmas cinco como `essencial` na versão 1 (migração da 006).
 */
export const CODIGOS_ESSENCIAIS_PADRAO: readonly string[] = [
  "elegibilidade", "composicao_vocal", "uma_funcao_por_culto", "dependencia_pessoas", "ordem_de_conflito",
];

export const REGRAS_PADRAO_LOUVOR: readonly RegraPadrao[] = [
  {
    codigo: "elegibilidade", tipo: "elegibilidade", classificacao: "obrigatoria", ordem: 1,
    parametros: { somente_resposta: "disponivel", exigir_participante_ativo: true, exigir_aptidao: true },
  },
  {
    codigo: "composicao_vocal", tipo: "composicao_sexo", classificacao: "obrigatoria", ordem: 2,
    parametros: { vagas: ["Ministro de Louvor", "Vocal 1", "Vocal 2"], feminino: 2, masculino: 1, funcao_excluida: "Vocal 3" },
  },
  {
    codigo: "vocal3_complementar", tipo: "limite_participacoes", classificacao: "obrigatoria", ordem: 3,
    parametros: {
      escopo: "funcao", funcao: "Vocal 3", maximo_por_mes: 1,
      nao_ocupa_vagas: ["Ministro de Louvor", "Vocal 1", "Vocal 2"], completa_composicao: false,
    },
  },
  {
    codigo: "uma_funcao_por_culto", tipo: "excecao_acumulo", classificacao: "obrigatoria", ordem: 4,
    parametros: { maximo_vagas_por_culto: 1, conta_uma_participacao: true },
  },
  {
    codigo: "dependencia_pessoas", tipo: "dependencia_pessoas", classificacao: "obrigatoria", ordem: 5,
    parametros: { mesmo_culto: true },
  },
  {
    codigo: "limite_mensal", tipo: "limite_participacoes", classificacao: "preferencia", ordem: 6,
    parametros: { escopo: "pessoa", preferido: 2, pode_ultrapassar_para: ["vaga_principal", "audio_minimo"] },
  },
  {
    codigo: "equilibrio", tipo: "prioridade_preenchimento", classificacao: "preferencia", ordem: 7,
    parametros: { variante: "equilibrio", funcao_sem_igualar: "Vocal 3" },
  },
  {
    codigo: "audio_duas_pessoas", tipo: "prioridade_preenchimento", classificacao: "preferencia", ordem: 8,
    parametros: { variante: "audio", funcao: "Áudio", desejado: 2, minimo: 1, nao_ultrapassar_limite_para_segunda: true },
  },
  {
    codigo: "instrumento_antes_audio", tipo: "prioridade_preenchimento", classificacao: "preferencia", ordem: 9,
    parametros: { variante: "instrumento_antes_audio", funcao_audio: "Áudio" },
  },
  {
    codigo: "dependente_no_audio", tipo: "prioridade_preenchimento", classificacao: "preferencia", ordem: 10,
    parametros: { variante: "dependente_no_audio", funcao: "Áudio" },
  },
  {
    codigo: "afinidade_familiar", tipo: "afinidade_familiar", classificacao: "preferencia", ordem: 11,
    parametros: { mesmo_culto: true },
  },
  {
    codigo: "ordem_de_conflito", tipo: "prioridade_preenchimento", classificacao: "obrigatoria", ordem: 12,
    parametros: {
      variante: "ordem_de_conflito",
      ordem: ["obrigatorias", "vagas_principais", "audio_minimo", "limite_e_equilibrio", "audio_segunda_vaga", "afinidade_familiar"],
    },
  },
];

/** As regras como o motor as recebe (sem o campo `ordem` de exibição). */
export function regrasPadraoParaMotor(): Regra[] {
  return REGRAS_PADRAO_LOUVOR.map(({ codigo, tipo, classificacao, parametros }) => ({ codigo, tipo, classificacao, parametros }));
}

/** As regras padrão como um conjunto completo (como a versão 1 do banco): ativas, com essenciais e sem observação. */
export function regrasPadraoDoConjunto(): RegraDoConjunto[] {
  return REGRAS_PADRAO_LOUVOR.map((r) => ({
    ...r, ativa: true, essencial: CODIGOS_ESSENCIAIS_PADRAO.includes(r.codigo), observacao: null, revisao: 1,
  }));
}
