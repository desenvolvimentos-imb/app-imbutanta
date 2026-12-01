// Leituras e chamadas ao banco da geração de escalas do Louvor, SEMPRE por funções SQL (nunca pelas
// tabelas: sexo, grupos e dependências só podem ser vistos por líderes e administradores, e isso é
// decidido pelo banco). Aqui não há regra de negócio, só chamada, tipos e tradução do retrato.
// Toda leitura é dinâmica (sem cache de página).
import { criarClienteServidor } from "@/lib/supabase/server";
import { lerRegras } from "./regras";
import type { ContextoDeValidacao } from "./conjunto-regras";
import type {
  DadosLouvor, EscalaDoMes, RegraDoConjunto, RespostaDisponibilidade, RestricaoMes, ResultadoGeracao, Pedido,
} from "./tipos";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Erro com mensagem segura; o detalhe técnico vai só para o log do servidor. */
export class ErroDadosLouvor extends Error {
  constructor() {
    super("Não foi possível carregar os dados agora.");
    this.name = "ErroDadosLouvor";
  }
}

export const idValido = (id: string) => UUID.test(id);

async function chamar<T>(nome: string, argumentos: Record<string, unknown> = {}): Promise<T> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc(nome, argumentos);
  if (error) {
    console.error(`[louvor] falha em ${nome}`, error.message);
    throw new ErroDadosLouvor();
  }
  return data as T;
}

/** O chamador é gestor E o ministério tem regras de geração? (mostra o atalho "Louvor") */
export async function ministerioTemGeracao(ministerioId: string): Promise<boolean> {
  if (!idValido(ministerioId)) return false;
  return (await chamar<boolean | null>("ministerio_tem_geracao", { p_ministerio: ministerioId })) ?? false;
}

// ===== Dados de apoio =====

export type AptidaoDoParticipante = { funcao_id: string; funcao: string; tipo: "principal" | "secundaria" };

export type ParticipanteDeApoio = {
  id: string;
  nome: string;
  sexo: "masculino" | "feminino" | null;
  aptidoes: AptidaoDoParticipante[];
};

export type GrupoDeApoio = { id: string; nome: string; integrantes: string[] };
export type DependenciaDeApoio = { dependente_id: string; requerida_id: string };
export type ExcecaoDeApoio = { id: string; perfil_id: string; funcao_a: string; funcao_b: string };

export type DadosApoio = {
  funcoes: { id: string; nome: string }[];
  participantes: ParticipanteDeApoio[];
  grupos: GrupoDeApoio[];
  dependencias: DependenciaDeApoio[];
  excecoes: ExcecaoDeApoio[];
};

/** `null` quando quem chama não é gestor do ministério (a tela mostra "não encontrado"). */
export async function listarDadosApoio(ministerioId: string): Promise<DadosApoio | null> {
  if (!idValido(ministerioId)) return null;
  return await chamar<DadosApoio | null>("listar_dados_apoio", { p_ministerio: ministerioId });
}

// ===== Regras =====

export type RegraDoBanco = {
  codigo: string;
  tipo: string;
  classificacao: "obrigatoria" | "preferencia";
  parametros: Record<string, unknown>;
  ordem: number;
};

export async function listarRegras(ministerioId: string): Promise<RegraDoBanco[] | null> {
  if (!idValido(ministerioId)) return null;
  return await chamar<RegraDoBanco[] | null>("listar_regras", { p_ministerio: ministerioId });
}

// ===== Versões das regras (006) =====

export type VersaoPublicada = {
  id: string;
  numero: number;
  publicadaEm: string;
  publicadaPorNome: string | null;
  nota: string | null;
  regras: RegraDoConjunto[];
};

export type VersaoEmEdicao = {
  id: string;
  /** Número da vigente quando a edição nasceu (para o aviso de "a base mudou"). */
  baseNumero: number | null;
  /** Contador da versão: a publicação confirma que validou esta revisão. */
  revisao: number;
  criadaEm: string;
  criadaPorNome: string | null;
  regras: RegraDoConjunto[];
};

export type ConjuntoDeRegras = { vigente: VersaoPublicada; edicao: VersaoEmEdicao | null };

type RegraBruta = Omit<RegraDoConjunto, "observacao"> & { observacao: string | null };

type ConjuntoBruto = {
  vigente: { id: string; numero: number; publicada_em: string; publicada_por_nome: string | null; nota: string | null; regras: RegraBruta[] };
  edicao: { id: string; base_numero: number | null; revisao: number; criada_em: string; criada_por_nome: string | null; regras: RegraBruta[] } | null;
};

/** `null` quando quem chama não é gestor do ministério (a tela mostra "não encontrado"). */
export async function lerConjuntoRegras(ministerioId: string): Promise<ConjuntoDeRegras | null> {
  if (!idValido(ministerioId)) return null;
  const bruto = await chamar<ConjuntoBruto | null>("ler_conjunto_regras", { p_ministerio: ministerioId });
  if (!bruto) return null;
  return {
    vigente: {
      id: bruto.vigente.id, numero: bruto.vigente.numero, publicadaEm: bruto.vigente.publicada_em,
      publicadaPorNome: bruto.vigente.publicada_por_nome, nota: bruto.vigente.nota, regras: bruto.vigente.regras,
    },
    edicao: bruto.edicao && {
      id: bruto.edicao.id, baseNumero: bruto.edicao.base_numero, revisao: bruto.edicao.revisao,
      criadaEm: bruto.edicao.criada_em, criadaPorNome: bruto.edicao.criada_por_nome, regras: bruto.edicao.regras,
    },
  };
}

/** Erro cru de uma função de escrita das regras, para a ação traduzir com `traduzirErro`. */
export type ErroCru = { message: string; details?: string } | null;

async function escrever<T>(nome: string, argumentos: Record<string, unknown>): Promise<{ dados: T | null; erro: ErroCru }> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc(nome, argumentos);
  return { dados: (data as T) ?? null, erro: error ? { message: error.message, details: error.details } : null };
}

export const criarEdicaoNoBanco = (ministerioId: string) =>
  escrever<{ criada: boolean; id: string; revisao: number }>("criar_edicao", { p_ministerio: ministerioId });

/** Cria a regra na edição; o banco gera o código (`<prefixo>_N`, nunca reutilizado). */
export const criarRegraNoBanco = (
  ministerioId: string, tipo: string, prefixoDeCodigo: string, classificacao: string, parametros: Record<string, unknown>, observacao: string | null,
) => escrever<{ codigo: string; revisao_regra: number }>("criar_regra_edicao", {
  p_ministerio: ministerioId, p_tipo: tipo, p_prefixo_codigo: prefixoDeCodigo, p_classificacao: classificacao,
  p_parametros: parametros, p_observacao: observacao,
});

/** Publicação: devolve `{publicada: true, numero}` ou `{publicada: false, base_mudou: true, ...}` (sem publicar). */
export type RespostaPublicar =
  | { publicada: true; numero: number }
  | { publicada: false; base_mudou: true; base_numero: number | null; vigente_numero: number };

export const publicarEdicaoNoBanco = (ministerioId: string, revisaoValidada: number, nota: string | null, confirmarBaseMudada: boolean) =>
  escrever<RespostaPublicar>("publicar_edicao", {
    p_ministerio: ministerioId, p_revisao_validada: revisaoValidada, p_nota: nota, p_confirmar_base_mudada: confirmarBaseMudada,
  });

export type RespostaSubstituir = { substituida: true; revisao: number } | { substituida: false; confirmacao_necessaria: true };

export const restaurarVersaoNoBanco = (ministerioId: string, numero: number, confirmarSubstituir: boolean) =>
  escrever<RespostaSubstituir>("restaurar_versao", { p_ministerio: ministerioId, p_numero: numero, p_confirmar_substituir: confirmarSubstituir });

export const substituirEdicaoNoBanco = (ministerioId: string, regras: RegraDoConjunto[], confirmarSubstituir: boolean) =>
  escrever<RespostaSubstituir>("substituir_edicao", {
    p_ministerio: ministerioId, p_confirmar_substituir: confirmarSubstituir,
    p_regras: regras.map((r) => ({
      codigo: r.codigo, tipo: r.tipo, classificacao: r.classificacao, parametros: r.parametros, ordem: r.ordem, ativa: r.ativa, observacao: r.observacao,
    })),
  });

/** Todo código de regra já usado em qualquer versão do ministério; `null` quando quem chama não é gestor. */
export async function lerCodigosDeRegras(ministerioId: string): Promise<string[] | null> {
  if (!idValido(ministerioId)) return null;
  return await chamar<string[] | null>("ler_codigos_regras", { p_ministerio: ministerioId });
}

export type ResumoDeVersao = { numero: number; publicadaEm: string; publicadaPorNome: string | null; nota: string | null };

/** Versões publicadas, da mais recente para a mais antiga; `null` quando quem chama não é gestor. */
export async function lerHistoricoRegras(ministerioId: string): Promise<ResumoDeVersao[] | null> {
  if (!idValido(ministerioId)) return null;
  const bruto = await chamar<{ numero: number; publicada_em: string; publicada_por_nome: string | null; nota: string | null }[] | null>(
    "ler_historico_regras", { p_ministerio: ministerioId });
  return bruto && bruto.map((v) => ({ numero: v.numero, publicadaEm: v.publicada_em, publicadaPorNome: v.publicada_por_nome, nota: v.nota }));
}

/** Uma versão publicada com as regras e a anterior (para "o que mudou"); `null` se não for gestor ou não existir. */
export async function lerVersaoRegras(ministerioId: string, numero: number): Promise<{ versao: VersaoPublicada; anterior: VersaoPublicada | null } | null> {
  if (!idValido(ministerioId) || !Number.isInteger(numero)) return null;
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("ler_versao_regras", { p_ministerio: ministerioId, p_numero: numero });
  if (error) {
    if (error.message === "versao_inexistente") return null;
    console.error("[louvor] falha em ler_versao_regras", error.message);
    throw new ErroDadosLouvor();
  }
  type Bruta = { numero: number; publicada_em: string; publicada_por_nome: string | null; nota: string | null; regras: RegraDoConjunto[] };
  const traduzir = (v: Bruta): VersaoPublicada => ({ id: "", numero: v.numero, publicadaEm: v.publicada_em, publicadaPorNome: v.publicada_por_nome, nota: v.nota, regras: v.regras });
  const bruto = data as { versao: Bruta; anterior: Bruta | null } | null;
  return bruto && { versao: traduzir(bruto.versao), anterior: bruto.anterior && traduzir(bruto.anterior) };
}

export const descartarEdicaoNoBanco = (ministerioId: string) => escrever<null>("descartar_edicao", { p_ministerio: ministerioId });

export const salvarRegraNoBanco = (
  ministerioId: string, regra: RegraDoConjunto, revisaoDaRegra: number,
) => escrever<{ revisao_regra: number; revisao_versao: number }>("salvar_regra_edicao", {
  p_ministerio: ministerioId, p_codigo: regra.codigo, p_classificacao: regra.classificacao, p_parametros: regra.parametros,
  p_ativa: regra.ativa, p_observacao: regra.observacao, p_revisao_regra: revisaoDaRegra,
});

/**
 * O que a validação das regras precisa saber do ministério: as funções (ativas valem) e os nomes dos
 * participantes (para recusar nomes nas observações). `null` quando quem chama não é gestor.
 */
export async function contextoDeValidacao(ministerioId: string): Promise<ContextoDeValidacao | null> {
  const dados = await listarDadosApoio(ministerioId);
  if (!dados) return null;
  // `listarDadosApoio` devolve só as funções ativas; as desativadas não servem a regra nenhuma.
  return { funcoes: dados.funcoes.map((f) => ({ nome: f.nome, ativa: true })), nomesDePessoas: dados.participantes.map((p) => p.nome) };
}

// ===== Retrato do mês (entrada do motor) =====


type RetratoBruto = {
  ministerio: { id: string; nome: string; ativo: boolean };
  mes: string;
  hoje: string;
  regras: unknown[];
  funcoes: { id: string; nome: string; ativa: boolean }[];
  pessoas: { id: string; nome: string; sexo: "masculino" | "feminino" | null; aptidoes: { funcao_id: string; tipo: "principal" | "secundaria" }[] }[];
  grupos: { id: string; nome: string; integrantes: string[] }[];
  dependencias: { dependente_id: string; requerida_id: string }[];
  excecoes: { pessoa_id: string; funcao_a: string; funcao_b: string }[];
  restricoes_mes: {
    tipo: RestricaoMes["tipo"]; pessoa_id: string; funcao_id: string | null; datas: string[];
    limite_preferido: number | null; limite_maximo: number | null;
  }[];
  escalas: { id: string; data: string; situacao: "rascunho" | "publicada"; vagas: { id: string; funcao_id: string; rotulo: string; pessoa_id: string | null }[] }[];
  consultas: { id: string; titulo: string; aberta: boolean; datas: { data: string; respostas: Record<string, RespostaDisponibilidade> }[] }[];
  excecoes_do_lider: { escala_id: string; pessoa_id: string; regra: string }[];
  ultima_geracao: { mes: string; ministros: { perfil_id: string; data: string | null }[]; evento: string; horario: string } | null;
  versao: string;
  /** Versão vigente das regras que veio no retrato (a geração a registra). */
  versao_regras: { id: string; numero: number; publicada_em: string };
};

/** Versão das regras (vigente) com que um retrato foi lido. */
export type VersaoDasRegras = { id: string; numero: number; publicadaEm: string };

export type RetratoLouvor = {
  dados: DadosLouvor;
  /** Impressão digital das escalas do mês: volta no `salvarGeracao` para detectar retrato velho. */
  versao: string;
  /** Versão vigente das regras usada para ler o retrato: volta no `salvarGeracao` (006). */
  versaoRegras: VersaoDasRegras;
  ministerio: { id: string; nome: string; ativo: boolean };
  /** Ministros informados na última geração do MESMO mês (para pré-preencher), senão null. */
  ultimaGeracao: { evento: string; horario: string; ministros: { pessoaId: string; data: string | null }[] } | null;
};

/** Traduz o retrato do banco (snake_case) para os tipos do motor (camelCase), validando as regras. */
export function traduzirRetrato(bruto: RetratoBruto): RetratoLouvor {
  const restricoesMes: RestricaoMes[] = bruto.restricoes_mes.map((r) => {
    if (r.tipo === "funcao_proibida") return { tipo: r.tipo, pessoaId: r.pessoa_id, funcaoId: r.funcao_id! };
    if (r.tipo === "funcao_em_datas") return { tipo: r.tipo, pessoaId: r.pessoa_id, funcaoId: r.funcao_id!, datas: r.datas };
    return { tipo: r.tipo, pessoaId: r.pessoa_id, limitePreferido: r.limite_preferido ?? 0, limiteMaximo: r.limite_maximo };
  });
  const escalas: EscalaDoMes[] = bruto.escalas.map((e) => ({
    id: e.id, data: e.data, situacao: e.situacao,
    vagas: e.vagas.map((v) => ({ id: v.id, funcaoId: v.funcao_id, rotulo: v.rotulo, pessoaId: v.pessoa_id })),
  }));
  return {
    versao: bruto.versao,
    versaoRegras: { id: bruto.versao_regras.id, numero: bruto.versao_regras.numero, publicadaEm: bruto.versao_regras.publicada_em },
    ministerio: bruto.ministerio,
    ultimaGeracao: bruto.ultima_geracao
      ? {
          evento: bruto.ultima_geracao.evento, horario: bruto.ultima_geracao.horario,
          ministros: bruto.ultima_geracao.ministros.map((m) => ({ pessoaId: m.perfil_id, data: m.data })),
        }
      : null,
    dados: {
      hoje: bruto.hoje,
      mes: bruto.mes,
      regras: lerRegras(bruto.regras),
      funcoes: bruto.funcoes,
      pessoas: bruto.pessoas.map((p) => ({
        id: p.id, nome: p.nome, sexo: p.sexo, aptidoes: p.aptidoes.map((a) => ({ funcaoId: a.funcao_id, tipo: a.tipo })),
      })),
      grupos: bruto.grupos,
      dependencias: bruto.dependencias.map((d) => ({ dependenteId: d.dependente_id, requeridaId: d.requerida_id })),
      excecoesAcumulo: bruto.excecoes.map((e) => ({ pessoaId: e.pessoa_id, funcaoA: e.funcao_a, funcaoB: e.funcao_b })),
      restricoesMes,
      escalas,
      consultas: bruto.consultas.map((c) => ({ id: c.id, titulo: c.titulo, aberta: c.aberta, datas: c.datas ?? [] })),
      excecoesDoLider: bruto.excecoes_do_lider.map((x) => ({ escalaId: x.escala_id, pessoaId: x.pessoa_id, regra: x.regra })),
    },
  };
}

/** Retrato do mês (qualquer dia dele). `null` quando quem chama não é gestor do ministério. */
export async function lerDadosLouvor(ministerioId: string, mes: string): Promise<RetratoLouvor | null> {
  if (!idValido(ministerioId)) return null;
  const bruto = await chamar<RetratoBruto | null>("ler_dados_louvor", { p_ministerio: ministerioId, p_mes: mes });
  return bruto ? traduzirRetrato(bruto) : null;
}

// ===== Última geração (limitações) =====

export type LimitacaoGravada = {
  data: string; vaga: string | null; regra: string | null; motivo: string; gravidade: "limitacao" | "decisao_do_lider";
};

export type UltimaGeracao = {
  mes: string; datas: string[]; evento: string; horario: string; gerada_em: string; gerada_por_nome: string | null;
  /** Com qual versão das regras a geração foi feita (nula em geração anterior à 006). */
  versao_regras: { numero: number; publicada_em: string } | null;
  resumo: Record<string, unknown>; limitacoes: LimitacaoGravada[];
};

export async function lerUltimaGeracao(ministerioId: string): Promise<UltimaGeracao | null> {
  if (!idValido(ministerioId)) return null;
  return await chamar<UltimaGeracao | null>("ler_ultima_geracao", { p_ministerio: ministerioId });
}

// ===== Aplicar a geração =====

export type RespostaSalvarGeracao =
  | { salva: true; escalas_criadas: number; datas_puladas: string[]; escalas: string[] }
  | { salva: false; confirmacao_necessaria: true; datas_com_rascunho: string[]; datas_publicadas: string[] };

/** Monta o `p_resultado` da função SQL a partir da saída do motor. */
export function montarResultadoParaSalvar(resultado: ResultadoGeracao, pedido: Pedido, mes: string) {
  return {
    mes, evento: pedido.evento, horario: pedido.horario,
    ministros: pedido.ministros.map((m) => ({ perfil_id: m.pessoaId, data: m.data })),
    escalas: resultado.escalas.map((e) => ({
      data: e.data,
      vagas: e.vagas.map((v) => ({ funcao_id: v.funcaoId, rotulo: v.rotulo, perfil_id: v.pessoaId })),
    })),
    limitacoes: resultado.limitacoes.map((l) => ({
      data: l.data, vaga: l.vaga, regra: l.regra, motivo: l.motivo, gravidade: l.gravidade,
    })),
    resumo: resultado.resumo,
  };
}

/** Erro cru do Supabase, para a ação traduzir com `traduzirErro`. */
export async function salvarGeracao(
  ministerioId: string, consultaId: string, resultadoParaSalvar: ReturnType<typeof montarResultadoParaSalvar>,
  versao: string, versaoRegras: string, substituir: boolean,
): Promise<{ resposta: RespostaSalvarGeracao | null; erro: { message: string; details?: string } | null }> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("salvar_geracao", {
    p_ministerio: ministerioId, p_consulta: consultaId, p_resultado: resultadoParaSalvar, p_versao: versao, p_versao_regras: versaoRegras, p_substituir: substituir,
  });
  if (error) return { resposta: null, erro: { message: error.message, details: error.details } };
  return { resposta: data as RespostaSalvarGeracao, erro: null };
}

// ===== Restrições do mês =====

/** Troca o conjunto de restrições do mês (só ele). Devolve o erro cru para a ação traduzir. */
export async function salvarRestricoesMes(
  ministerioId: string, mes: string, restricoes: RestricaoMes[],
): Promise<{ erro: { message: string; details?: string } | null }> {
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("salvar_restricoes_mes", {
    p_ministerio: ministerioId, p_mes: mes,
    p_restricoes: restricoes.map((r) => ({
      tipo: r.tipo, perfil_id: r.pessoaId,
      funcao_id: "funcaoId" in r ? r.funcaoId : null,
      datas: r.tipo === "funcao_em_datas" ? r.datas : [],
      limite_preferido: r.tipo === "limite_participacoes" ? r.limitePreferido : null,
      limite_maximo: r.tipo === "limite_participacoes" ? r.limiteMaximo : null,
    })),
  });
  return { erro: error ? { message: error.message, details: error.details } : null };
}
