// Regras do Louvor como DADOS (RF-008, research.md decisão 3).
// Cada regra tem um TIPO conhecido, parâmetros e uma classificação (obrigatória ou preferência).
// O comportamento de cada tipo é código do motor; aqui ficam três coisas:
//   1. a validação dos parâmetros de cada tipo (uma regra mal formada impede a geração, com erro claro);
//   2. a leitura dos parâmetros já tipados que o motor usa (nenhuma constante fica no gerador);
//   3. o texto em português de cada regra, para a tela "Regras do Louvor".
import { z } from "zod";
import { normalizarNome } from "./modelo-escala";
import type { Regra, TipoRegra } from "./tipos";
import {
  esquemaAcumulo, esquemaComposicao, esquemaLimiteFuncao, esquemaLimitePessoa, esquemaPorTipo, esquemaPrioridade,
  TERMOS_DA_ORDEM, type TermoDaOrdem,
} from "./tipos-regra";

/** Erro de regra mal formada ou obrigatória ausente: nada é gerado. */
export class ErroRegra extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroRegra";
  }
}

// Os esquemas dos parâmetros de cada tipo e o texto em português vivem no catálogo (`tipos-regra.ts`):
// é o único lugar que descreve os tipos. Aqui ficam a leitura da regra e os parâmetros que o motor usa.
export { TERMOS_DA_ORDEM, type TermoDaOrdem } from "./tipos-regra";

const esquemaRegra = z.object({
  codigo: z.string().min(2),
  tipo: z.enum([
    "elegibilidade", "limite_participacoes", "composicao_sexo", "dependencia_pessoas",
    "afinidade_familiar", "excecao_acumulo", "prioridade_preenchimento",
  ]),
  classificacao: z.enum(["obrigatoria", "preferencia"]),
  parametros: z.record(z.string(), z.unknown()),
});

/** Valida uma regra vinda do banco ou do arquivo local; recusa regra mal formada com erro claro. */
export function lerRegra(bruta: unknown): Regra {
  const base = esquemaRegra.safeParse(bruta);
  if (!base.success) throw new ErroRegra("Regra mal formada: tipo, classificação ou parâmetros inválidos.");
  const regra = base.data as Regra;
  const params = esquemaPorTipo[regra.tipo].safeParse(regra.parametros);
  if (!params.success) {
    throw new ErroRegra(`Regra "${regra.codigo}" com parâmetros inválidos para o tipo ${regra.tipo}.`);
  }
  return regra;
}

export function lerRegras(brutas: unknown[]): Regra[] {
  return brutas.map(lerRegra);
}

// ===== Parâmetros tipados que o motor usa =====

/**
 * Limite de participações por mês de quem tem uma função (ex.: Vocal 3). Pode haver VÁRIOS (006).
 * `rigido` = a regra é obrigatória: o limite nunca é ultrapassado e `naoOcupaVagas` vale. Em
 * preferência, o limite pode ser ultrapassado nas vagas de `podeUltrapassarPara` (com justificativa)
 * e `naoOcupaVagas` é ignorado (só faz sentido como obrigação).
 */
export type LimiteDaFuncao = {
  codigo: string;
  funcao: string;
  maximoPorMes: number;
  naoOcupaVagas: string[];
  vagaOpcional: boolean;
  rigido: boolean;
  podeUltrapassarPara: string[];
};

export type ParametrosMotor = {
  /** Regras obrigatórias (sempre presentes). */
  composicao: { vagas: string[]; feminino: number; masculino: number; funcaoExcluida: string };
  umaFuncaoPorCulto: { maximoVagas: number };
  /** Limites por função (Vocal 3 e as que o líder criar), na ordem em que as regras foram dadas. */
  limitesPorFuncao: LimiteDaFuncao[];
  /**
   * Limite mensal por pessoa; `null` = regra ausente/inativa. `rigido` (regra obrigatória): teto que
   * nunca é ultrapassado, exceto por pessoa com restrição do mês de limite, que segue a restrição.
   */
  limiteMensal: { codigo: string; preferido: number; rigido: boolean; podeUltrapassarPara: string[] } | null;
  /** Preferências: `null` = regra ausente/inativa, o motor não a considera. */
  equilibrio: { funcaoSemIgualar: string } | null;
  audio: {
    funcao: string; desejado: number; minimo: number; naoUltrapassarLimiteParaSegunda: boolean;
  } | null;
  instrumentoAntesAudio: { funcaoAudio: string } | null;
  dependenteNoAudio: { funcao: string } | null;
  afinidadeFamiliar: boolean;
  /** Ordem dos termos do custo depois das obrigatórias. */
  ordem: TermoDaOrdem[];
};

const ORDEM_PADRAO: TermoDaOrdem[] = [...TERMOS_DA_ORDEM];

/**
 * Lê as regras e devolve os parâmetros que o motor usa. As regras OBRIGATÓRIAS (elegibilidade,
 * composição, uma função por culto e dependência) precisam existir: sem elas o gerador não saberia
 * o que nunca violar, então recusa gerar. Preferência ausente = o motor simplesmente não a busca.
 */
export function interpretarRegras(regras: Regra[]): ParametrosMotor {
  const validas = lerRegras(regras);
  const achar = (tipo: TipoRegra) => validas.filter((r) => r.tipo === tipo);

  const exigir = <T>(tipo: TipoRegra, nome: string): T => {
    const r = achar(tipo)[0];
    if (!r) throw new ErroRegra(`Regra obrigatória ausente: ${nome}.`);
    return esquemaPorTipo[tipo].parse(r.parametros) as T;
  };

  exigir("elegibilidade", "elegibilidade");
  exigir("dependencia_pessoas", "dependência entre pessoas");
  const composicao = exigir<z.infer<typeof esquemaComposicao>>("composicao_sexo", "composição vocal");
  const acumulo = exigir<z.infer<typeof esquemaAcumulo>>("excecao_acumulo", "uma função por culto");

  const limites = achar("limite_participacoes").map((r) => ({
    regra: r,
    p: esquemaPorTipo.limite_participacoes.parse(r.parametros) as z.infer<typeof esquemaLimiteFuncao> | z.infer<typeof esquemaLimitePessoa>,
  }));
  const limitesPorFuncao: LimiteDaFuncao[] = [];
  for (const { regra, p } of limites) {
    if (p.escopo !== "funcao") continue;
    const rigido = regra.classificacao === "obrigatoria";
    if (limitesPorFuncao.some((l) => normalizarNome(l.funcao) === normalizarNome(p.funcao))) {
      throw new ErroRegra(`Mais de uma regra de limite de participações para a função “${p.funcao}”. Mantenha só uma.`);
    }
    limitesPorFuncao.push({
      codigo: regra.codigo, funcao: p.funcao, maximoPorMes: p.maximo_por_mes,
      naoOcupaVagas: rigido ? p.nao_ocupa_vagas : [], vagaOpcional: p.vaga_opcional, rigido,
      podeUltrapassarPara: rigido ? [] : p.pode_ultrapassar_para,
    });
  }
  const limitePessoa = limites.find((l) => l.p.escopo === "pessoa") as
    { regra: Regra; p: z.infer<typeof esquemaLimitePessoa> } | undefined;

  const prioridades = achar("prioridade_preenchimento").map((r) => esquemaPrioridade.parse(r.parametros));
  const variante = <V extends string>(v: V) =>
    prioridades.find((p) => p.variante === v) as Extract<z.infer<typeof esquemaPrioridade>, { variante: V }> | undefined;

  const equilibrio = variante("equilibrio");
  const audio = variante("audio");
  const instrumento = variante("instrumento_antes_audio");
  const dependente = variante("dependente_no_audio");
  const ordem = variante("ordem_de_conflito");

  return {
    composicao: {
      vagas: composicao.vagas, feminino: composicao.feminino, masculino: composicao.masculino,
      funcaoExcluida: composicao.funcao_excluida,
    },
    umaFuncaoPorCulto: { maximoVagas: acumulo.maximo_vagas_por_culto },
    limitesPorFuncao,
    limiteMensal: limitePessoa
      ? {
          codigo: limitePessoa.regra.codigo, preferido: limitePessoa.p.preferido,
          rigido: limitePessoa.regra.classificacao === "obrigatoria", podeUltrapassarPara: limitePessoa.p.pode_ultrapassar_para,
        }
      : null,
    equilibrio: equilibrio ? { funcaoSemIgualar: equilibrio.funcao_sem_igualar } : null,
    audio: audio
      ? {
          funcao: audio.funcao, desejado: audio.desejado, minimo: audio.minimo,
          naoUltrapassarLimiteParaSegunda: audio.nao_ultrapassar_limite_para_segunda,
        }
      : null,
    instrumentoAntesAudio: instrumento ? { funcaoAudio: instrumento.funcao_audio } : null,
    dependenteNoAudio: dependente ? { funcao: dependente.funcao } : null,
    afinidadeFamiliar: achar("afinidade_familiar").length > 0,
    ordem: ordem ? (ordem.ordem.slice(1) as TermoDaOrdem[]) : ORDEM_PADRAO,
  };
}

// ===== Regras que o líder pode aceitar como exceção =====

/**
 * Códigos de regra cujo descumprimento o líder pode ACEITAR ao editar à mão (vira "exceção do líder",
 * RF-041): "uma função por culto" e todo limite de participações OBRIGATÓRIO (por função ou por
 * pessoa). Calculado das regras, não de uma lista fixa, porque o líder pode criar limites novos (006).
 */
export function codigosAceitaveis(regras: Regra[]): Set<string> {
  const codigos = new Set<string>(["uma_funcao_por_culto"]);
  for (const r of regras) if (r.tipo === "limite_participacoes" && r.classificacao === "obrigatoria") codigos.add(r.codigo);
  return codigos;
}

// O texto em português de cada regra é gerado pelo catálogo.
export { descreverRegra } from "./tipos-regra";
