// Regras do Louvor como DADOS (RF-008, research.md decisão 3).
// Cada regra tem um TIPO conhecido, parâmetros e uma classificação (obrigatória ou preferência).
// O comportamento de cada tipo é código do motor; aqui ficam três coisas:
//   1. a validação dos parâmetros de cada tipo (uma regra mal formada impede a geração, com erro claro);
//   2. a leitura dos parâmetros já tipados que o motor usa (nenhuma constante fica no gerador);
//   3. o texto em português de cada regra, para a tela "Regras do Louvor".
import { z } from "zod";
import { normalizarNome } from "./modelo-escala";
import type { Regra, TipoRegra } from "./tipos";

/** Erro de regra mal formada ou obrigatória ausente: nada é gerado. */
export class ErroRegra extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroRegra";
  }
}

// ===== Esquemas dos parâmetros por tipo =====

const texto = z.string().min(1);
const inteiro = z.number().int().min(0).max(31);

const esquemaElegibilidade = z.strictObject({
  somente_resposta: z.literal("disponivel"),
  exigir_participante_ativo: z.literal(true),
  exigir_aptidao: z.literal(true),
});

const esquemaComposicao = z.strictObject({
  vagas: z.array(texto).min(2),
  feminino: inteiro,
  masculino: inteiro,
  funcao_excluida: texto,
});

const OPCOES_DE_ULTRAPASSAR = z.enum(["vaga_principal", "audio_minimo"]);

// Os dois últimos parâmetros são da 006. Os PADRÕES reproduzem o comportamento da 005 (o único limite
// por função era o do Vocal 3, com a vaga opcional), então as regras já gravadas continuam válidas.
const esquemaLimiteFuncao = z.strictObject({
  escopo: z.literal("funcao"),
  funcao: texto,
  maximo_por_mes: inteiro,
  nao_ocupa_vagas: z.array(texto),
  completa_composicao: z.literal(false),
  /** Vaga da função em aberto não é limitação (era o caso do Vocal 3). */
  vaga_opcional: z.boolean().default(true),
  /** Só vale quando a regra é PREFERÊNCIA: em que vagas o limite pode ser ultrapassado. */
  pode_ultrapassar_para: z.array(OPCOES_DE_ULTRAPASSAR).default([]),
});

const esquemaLimitePessoa = z.strictObject({
  escopo: z.literal("pessoa"),
  preferido: inteiro,
  pode_ultrapassar_para: z.array(OPCOES_DE_ULTRAPASSAR),
});

const esquemaAcumulo = z.strictObject({
  maximo_vagas_por_culto: z.number().int().min(1).max(3),
  conta_uma_participacao: z.literal(true),
});

const esquemaDependencia = z.strictObject({ mesmo_culto: z.literal(true) });
const esquemaAfinidade = z.strictObject({ mesmo_culto: z.literal(true) });

/** Termos do custo, em ordem de prioridade (as obrigatórias vêm antes de tudo, sempre). */
export const TERMOS_DA_ORDEM = [
  "vagas_principais",
  "audio_minimo",
  "limite_e_equilibrio",
  "audio_segunda_vaga",
  "afinidade_familiar",
] as const;
export type TermoDaOrdem = (typeof TERMOS_DA_ORDEM)[number];

const esquemaPrioridade = z.discriminatedUnion("variante", [
  z.strictObject({ variante: z.literal("equilibrio"), funcao_sem_igualar: texto }),
  z.strictObject({
    variante: z.literal("audio"),
    funcao: texto,
    desejado: z.number().int().min(1).max(5),
    minimo: z.number().int().min(0).max(5),
    nao_ultrapassar_limite_para_segunda: z.boolean(),
  }),
  z.strictObject({ variante: z.literal("instrumento_antes_audio"), funcao_audio: texto }),
  z.strictObject({ variante: z.literal("dependente_no_audio"), funcao: texto }),
  z.strictObject({
    variante: z.literal("ordem_de_conflito"),
    ordem: z.tuple([z.literal("obrigatorias")]).rest(z.enum(TERMOS_DA_ORDEM)),
  }),
]);

const esquemaPorTipo: Record<TipoRegra, z.ZodType> = {
  elegibilidade: esquemaElegibilidade,
  composicao_sexo: esquemaComposicao,
  limite_participacoes: z.union([esquemaLimiteFuncao, esquemaLimitePessoa]),
  excecao_acumulo: esquemaAcumulo,
  dependencia_pessoas: esquemaDependencia,
  afinidade_familiar: esquemaAfinidade,
  prioridade_preenchimento: esquemaPrioridade,
};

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

// ===== Texto em português =====

const EXTENSO_FEMININO = ["zero", "uma", "duas", "três", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez"];
const EXTENSO_MASCULINO = ["zero", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove", "dez"];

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

/** "2" vira "duas" (ou "dois"); acima de dez, os próprios dígitos. */
function extenso(n: number, genero: "f" | "m"): string {
  const lista = genero === "f" ? EXTENSO_FEMININO : EXTENSO_MASCULINO;
  return lista[n] ?? String(n);
}

const NOME_DO_TERMO: Record<TermoDaOrdem, string> = {
  vagas_principais: "o preenchimento das vagas principais",
  audio_minimo: "ao menos uma pessoa no Áudio",
  limite_e_equilibrio: "o limite de participações e o equilíbrio",
  audio_segunda_vaga: "a segunda vaga de Áudio",
  afinidade_familiar: "a afinidade familiar",
};

function listaEmTexto(itens: string[]): string {
  if (itens.length <= 1) return itens.join("");
  return `${itens.slice(0, -1).join(", ")} e ${itens[itens.length - 1]}`;
}

/** Texto da tela "Regras do Louvor", a partir do tipo e dos parâmetros (nunca gravado no banco). */
export function descreverRegra(regra: Regra): string {
  const p = esquemaPorTipo[regra.tipo].parse(regra.parametros) as Record<string, unknown>;
  switch (regra.tipo) {
    case "elegibilidade":
      return "Só é escalada a pessoa que marcou “disponível” na data, que é participante ativa do ministério e que tem aptidão (principal ou secundária) para a função da vaga. “Sem resposta” e “indisponível” não tornam ninguém elegível.";
    case "composicao_sexo": {
      const c = p as z.infer<typeof esquemaComposicao>;
      return `${listaEmTexto(c.vagas)} formam sempre ${extenso(c.feminino, "m")} ${c.feminino === 1 ? "vocal feminino" : "vocais femininos"} e ${extenso(c.masculino, "m")} ${c.masculino === 1 ? "masculino" : "masculinos"}. Quem tem ${c.funcao_excluida} como função não completa essa composição. Se não for possível, a composição não é apresentada como válida e a limitação é registrada.`;
    }
    case "limite_participacoes": {
      if (p.escopo === "funcao") {
        const l = p as z.infer<typeof esquemaLimiteFuncao>;
        return `Quem tem ${l.funcao} como função não ocupa ${listaEmTexto(l.nao_ocupa_vagas)} e é escalada no máximo ${extenso(l.maximo_por_mes, "f")} ${l.maximo_por_mes === 1 ? "vez" : "vezes"} por mês. O preenchimento dessa vaga é opcional: vaga vazia não é limitação.`;
      }
      const l = p as z.infer<typeof esquemaLimitePessoa>;
      const para = l.pode_ultrapassar_para.map((x) =>
        x === "vaga_principal" ? "preencher vagas principais" : "garantir ao menos uma pessoa no Áudio");
      return `O limite é de ${extenso(l.preferido, "f")} participações por pessoa no mês. Pode ser ultrapassado ${para.length ? `para ${listaEmTexto(para)}` : "somente com justificativa"}; toda participação acima do limite é justificada no relatório.`;
    }
    case "excecao_acumulo": {
      const a = p as z.infer<typeof esquemaAcumulo>;
      return `Cada pessoa ocupa no máximo ${extenso(a.maximo_vagas_por_culto, "f")} ${a.maximo_vagas_por_culto === 1 ? "vaga" : "vagas"} por culto, salvo as exceções de acúmulo cadastradas; quando a exceção é usada, a pessoa conta uma única participação.`;
    }
    case "dependencia_pessoas":
      return "A pessoa dependente só é escalada quando a pessoa da qual ela depende também estiver escalada no mesmo culto.";
    case "afinidade_familiar":
      return "Escalar juntos, no mesmo culto, os integrantes de um grupo familiar quando estiverem disponíveis na mesma data e houver funções compatíveis para todos. É permitido separá-los quando só um estiver disponível, quando não houver função adequada para outro ou quando a aplicação prejudicar o equilíbrio de participações; o motivo é sempre registrado.";
    case "prioridade_preenchimento": {
      const pr = p as z.infer<typeof esquemaPrioridade>;
      switch (pr.variante) {
        case "equilibrio":
          return `Entre as pessoas aptas e disponíveis para uma função, tem prioridade quem tem menos participações no mês. As pessoas de ${pr.funcao_sem_igualar} não têm as participações aumentadas para se igualar às dos demais.`;
        case "audio":
          return `Buscar ${extenso(pr.desejado, "f")} pessoas no ${pr.funcao}. Admite-se apenas ${extenso(pr.minimo, "f")}, com a limitação registrada; se não houver nenhuma pessoa possível, o problema é apresentado ao líder para decisão.${pr.nao_ultrapassar_limite_para_segunda ? " Quando já houver uma pessoa, ninguém passa do limite de participações apenas para preencher a segunda vaga." : ""}`;
        case "instrumento_antes_audio":
          return `Se uma pessoa é disputada entre um instrumento e o ${pr.funcao_audio}, ela vai para o instrumento.`;
        case "dependente_no_audio":
          return `Quando a pessoa da qual outra depende estiver escalada e a dependente estiver disponível, a preferência é escalar a dependente no ${pr.funcao}, respeitando o equilíbrio. A primeira pode ser escalada sem a dependente quando esta estiver indisponível, quando não houver vaga no ${pr.funcao} ou por equilíbrio, e o motivo é registrado.`;
        case "ordem_de_conflito": {
          const termos = pr.ordem.slice(1).map((t) => NOME_DO_TERMO[t as TermoDaOrdem]);
          return `Quando as regras entram em conflito, vale esta ordem: primeiro as regras obrigatórias, depois ${listaEmTexto(termos)} (nessa sequência).`;
        }
      }
    }
  }
}
