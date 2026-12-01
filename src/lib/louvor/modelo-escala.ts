// Modelo de escala do Louvor: as 11 vagas de cada escala gerada (RF-006).
// Fica como constante de código, não como tabela (research.md, decisão 3): a spec trata o modelo
// como parte do Louvor atual; o que a funcionalidade futura de edição altera são as REGRAS.
// As vagas se ligam às funções do ministério pelo NOME normalizado (mesma ideia da 003).
import type { Funcao } from "./tipos";

export type VagaDoModelo = {
  /** Rótulo da vaga na escala (ex.: "Vocal 1"). */
  rotulo: string;
  /** Nome da função do ministério que a vaga exige (ex.: "Vocal"). */
  funcao: string;
  /** Vagas complementares (Áudio 2 e Vocal 3) têm preenchimento menos prioritário. */
  principal: boolean;
};

/** Em ordem de exibição na escala. */
export const MODELO_LOUVOR: readonly VagaDoModelo[] = [
  { rotulo: "Áudio 1", funcao: "Áudio", principal: true },
  { rotulo: "Áudio 2", funcao: "Áudio", principal: false },
  { rotulo: "Ministro de Louvor", funcao: "Ministro de Louvor", principal: true },
  { rotulo: "Vocal 1", funcao: "Vocal", principal: true },
  { rotulo: "Vocal 2", funcao: "Vocal", principal: true },
  { rotulo: "Vocal 3", funcao: "Vocal 3", principal: false },
  { rotulo: "Teclado", funcao: "Teclado", principal: true },
  { rotulo: "Bateria", funcao: "Bateria", principal: true },
  { rotulo: "Baixo", funcao: "Baixo", principal: true },
  { rotulo: "Guitarra", funcao: "Guitarra", principal: true },
  { rotulo: "Violão", funcao: "Violão", principal: true },
];

/** Rótulo da vaga do ministro: a lista de ministros do mês fixa quem a ocupa em cada data. */
export const ROTULO_MINISTRO = "Ministro de Louvor";

/** Nomes das funções do ministério que as vagas do modelo usam (sem repetição, na ordem do modelo). */
export const FUNCOES_DO_MODELO_LOUVOR: readonly string[] = [...new Set(MODELO_LOUVOR.map((v) => v.funcao))];

/** Sem acento, sem diferenciar caixa, sem espaços repetidos nem nas pontas. */
export function normalizarNome(texto: string): string {
  return texto
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

export type VagaResolvida = VagaDoModelo & { funcaoId: string };

/**
 * Liga cada vaga do modelo à função ativa do ministério. Funções do ministério que não fazem parte
 * do modelo (como Cajon) simplesmente não aparecem. `faltando` lista (sem repetição, em ordem) os
 * nomes de função do modelo que o ministério não tem; com algum faltando, a geração é recusada
 * (geracao_sem_funcoes).
 */
export function resolverVagas(funcoes: Funcao[]): { vagas: VagaResolvida[]; faltando: string[] } {
  const porNome = new Map<string, string>();
  for (const f of funcoes) {
    if (f.ativa === false) continue; // função desativada não pode ser escolhida em vagas novas
    const chave = normalizarNome(f.nome);
    // Em caso de nomes repetidos (não deveria ocorrer), vale a de menor id: resultado estável.
    const atual = porNome.get(chave);
    if (atual === undefined || f.id < atual) porNome.set(chave, f.id);
  }
  const vagas: VagaResolvida[] = [];
  const faltando: string[] = [];
  for (const vaga of MODELO_LOUVOR) {
    const id = porNome.get(normalizarNome(vaga.funcao));
    if (id === undefined) {
      if (!faltando.includes(vaga.funcao)) faltando.push(vaga.funcao);
      continue;
    }
    vagas.push({ ...vaga, funcaoId: id });
  }
  return { vagas, faltando };
}
