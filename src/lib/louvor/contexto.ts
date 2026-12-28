// Índices e consultas sobre o retrato do mês, usados pelo gerador, pelo verificador e pelo relatório.
// Aqui NÃO há regra de negócio: só montagem de mapas e leitura de disponibilidade, para os módulos
// que decidem (gerar.ts e verificar.ts) escreverem cada regra por conta própria e independentes
// um do outro (é o que dá valor ao teste de propriedade).
import { MODELO_LOUVOR, normalizarNome } from "./modelo-escala";
import { interpretarRegras, type LimiteDaFuncao, type ParametrosMotor } from "./regras";
import type { DadosLouvor, GrupoFamiliar, Pessoa } from "./tipos";

export type SituacaoNaData = "disponivel" | "indisponivel" | "sem_resposta" | "nao_avaliada";

/** Limite por função com a função e as vagas já ligadas aos identificadores do retrato. */
export type LimiteResolvido = LimiteDaFuncao & {
  /** `undefined` quando o ministério não tem (mais) a função: o limite não se aplica a ninguém. */
  funcaoId: string | undefined;
  /** Rótulos de vaga normalizados que a pessoa dessa função não ocupa (só em regra obrigatória). */
  naoOcupa: Set<string>;
};

export type Contexto = {
  dados: DadosLouvor;
  params: ParametrosMotor;
  pessoaPorId: Map<string, Pessoa>;
  /** Chave de desempate estável: nome normalizado e, por fim, o identificador. */
  chave: (pessoaId: string) => string;
  nome: (pessoaId: string) => string;
  funcaoIdPorNome: Map<string, string>;
  funcaoNomePorId: Map<string, string>;
  aptidoes: Map<string, Set<string>>;
  /** A pessoa tem a função só como SECUNDÁRIA? (na geração, quem tem como principal vem primeiro) */
  ehSecundaria: (pessoaId: string, funcaoId: string) => boolean;
  /** A vaga está com alguém que tem a função como principal, e esta pessoa só a tem como secundária? (explica a ausência) */
  perdeParaPrincipal: (pessoaId: string, vaga: { funcaoId: string; pessoaId: string | null }) => boolean;
  requeridasDe: Map<string, string[]>;
  grupoDe: Map<string, GrupoFamiliar>;
  /** Par de funções permitido para a pessoa (ordem canônica). */
  temExcecaoDeAcumulo: (pessoaId: string, funcaoA: string, funcaoB: string) => boolean;
  /** Limites por função que se aplicam à pessoa (ela é apta na função do limite), na ordem das regras. */
  limitesDaFuncaoDaPessoa: (pessoaId: string) => LimiteResolvido[];
  /**
   * Passar de `participacao` participações no mês fura um limite por função em PREFERÊNCIA da pessoa?
   * (os obrigatórios nunca são furados pelo gerador; são violações, não flexibilizações)
   */
  acimaDoLimiteDeFuncaoEmPreferencia: (pessoaId: string, participacao: number) => boolean;
  funcaoPoliticaPorRotulo: (rotulo: string) => string | undefined;
  /** A vaga é principal no modelo? (pelo rótulo; sem rótulo conhecido, pela função: toda função do modelo com vaga principal) */
  vagaEhPrincipal: (rotulo: string, funcaoNome: string) => boolean;
  /** Disponibilidade da pessoa na data; "nao_avaliada" quando a data não está em nenhuma consulta. */
  situacao: (pessoaId: string, data: string) => SituacaoNaData;
  dataCoberta: (data: string) => boolean;
  /**
   * Limite PREFERIDO de participações da pessoa no mês, que pode ser ultrapassado com justificativa:
   * o da restrição do mês ou, se a regra do limite mensal é preferência, o da regra; senão null.
   */
  limitePreferido: (pessoaId: string) => number | null;
  /**
   * Teto RÍGIDO da regra de limite mensal (obrigatória), ou null. Quem tem restrição do mês de limite
   * segue a restrição (decisão explícita do líder para aquele mês) e não tem teto rígido da regra.
   */
  limiteRigido: (pessoaId: string) => number | null;
  /** Máximo que nunca é ultrapassado (só vem de restrição do mês), ou null. */
  limiteMaximo: (pessoaId: string) => number | null;
  funcaoProibida: (pessoaId: string, funcaoId: string) => boolean;
  /** Datas permitidas para a função, quando há restrição "só em datas específicas"; senão null. */
  datasPermitidas: (pessoaId: string, funcaoId: string) => Set<string> | null;
};

const pares = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

export function criarContexto(dados: DadosLouvor): Contexto {
  const params = interpretarRegras(dados.regras);
  const pessoaPorId = new Map(dados.pessoas.map((p) => [p.id, p]));
  const chaves = new Map(dados.pessoas.map((p) => [p.id, `${normalizarNome(p.nome)}\u0000${p.id}`]));

  const funcaoIdPorNome = new Map<string, string>();
  const funcaoNomePorId = new Map<string, string>();
  for (const f of [...dados.funcoes].sort((a, b) => (a.id < b.id ? -1 : 1))) {
    funcaoNomePorId.set(f.id, f.nome);
    if (f.ativa === false) continue; // só as funções ativas valem para as vagas novas
    const k = normalizarNome(f.nome);
    if (!funcaoIdPorNome.has(k)) funcaoIdPorNome.set(k, f.id);
  }

  const aptidoes = new Map(dados.pessoas.map((p) => [p.id, new Set(p.aptidoes.map((a) => a.funcaoId))]));

  const secundarias = new Map(dados.pessoas.map((p) => [p.id, new Set(p.aptidoes.filter((a) => a.tipo === "secundaria").map((a) => a.funcaoId))]));

  const requeridasDe = new Map<string, string[]>();
  for (const d of dados.dependencias) {
    requeridasDe.set(d.dependenteId, [...(requeridasDe.get(d.dependenteId) ?? []), d.requeridaId].sort());
  }

  const grupoDe = new Map<string, GrupoFamiliar>();
  for (const g of dados.grupos) for (const id of g.integrantes) grupoDe.set(id, g);

  const excecoes = new Set(dados.excecoesAcumulo.map((e) => `${e.pessoaId}|${pares(e.funcaoA, e.funcaoB)}`));

  const limitesResolvidos: LimiteResolvido[] = params.limitesPorFuncao.map((l) => ({
    ...l,
    funcaoId: funcaoIdPorNome.get(normalizarNome(l.funcao)),
    naoOcupa: new Set(l.naoOcupaVagas.map(normalizarNome)),
  }));

  // Disponibilidade: uma data está em no máximo uma consulta (garantido pela 004).
  const respostas = new Map<string, Record<string, "disponivel" | "indisponivel">>();
  for (const c of dados.consultas) for (const d of c.datas) respostas.set(d.data, d.respostas);

  const proibidas = new Set<string>();
  const emDatas = new Map<string, Set<string>>();
  const limitesRestricao = new Map<string, { preferido: number; maximo: number | null }>();
  for (const r of dados.restricoesMes) {
    if (r.tipo === "funcao_proibida") proibidas.add(`${r.pessoaId}|${r.funcaoId}`);
    else if (r.tipo === "funcao_em_datas") {
      const k = `${r.pessoaId}|${r.funcaoId}`;
      emDatas.set(k, new Set([...(emDatas.get(k) ?? []), ...r.datas]));
    } else limitesRestricao.set(r.pessoaId, { preferido: r.limitePreferido, maximo: r.limiteMaximo });
  }

  // Nome da função de cada rótulo do modelo ("Vocal 1" -> "Vocal"), para ligar regras a vagas.
  const funcaoDoRotulo = new Map(MODELO_LOUVOR.map((v) => [normalizarNome(v.rotulo), v.funcao]));

  const ehSecundaria = (p: string, f: string) => secundarias.get(p)?.has(f) ?? false;

  return {
    dados, params, pessoaPorId,
    chave: (id) => chaves.get(id) ?? `￿${id}`,
    nome: (id) => pessoaPorId.get(id)?.nome ?? id,
    funcaoIdPorNome, funcaoNomePorId, aptidoes, requeridasDe, grupoDe,
    ehSecundaria,
    perdeParaPrincipal: (p, v) => v.pessoaId !== null && ehSecundaria(p, v.funcaoId)
      && (aptidoes.get(v.pessoaId)?.has(v.funcaoId) ?? false) && !ehSecundaria(v.pessoaId, v.funcaoId),
    temExcecaoDeAcumulo: (p, a, b) => excecoes.has(`${p}|${pares(a, b)}`),
    limitesDaFuncaoDaPessoa: (p) => limitesResolvidos.filter((l) => l.funcaoId !== undefined && (aptidoes.get(p)?.has(l.funcaoId) ?? false)),
    acimaDoLimiteDeFuncaoEmPreferencia: (p, participacao) => limitesResolvidos.some(
      (l) => !l.rigido && l.funcaoId !== undefined && (aptidoes.get(p)?.has(l.funcaoId) ?? false) && participacao > l.maximoPorMes),
    funcaoPoliticaPorRotulo: (rotulo) => funcaoDoRotulo.get(normalizarNome(rotulo)),
    vagaEhPrincipal: (rotulo, funcaoNome) => {
      const doRotulo = MODELO_LOUVOR.find((v) => normalizarNome(v.rotulo) === normalizarNome(rotulo));
      if (doRotulo) return doRotulo.principal;
      // Vaga manual sem rótulo conhecido: principal se alguma vaga principal do modelo usa a função.
      return MODELO_LOUVOR.some((v) => normalizarNome(v.funcao) === normalizarNome(funcaoNome) && v.principal);
    },
    situacao: (p, data) => {
      const r = respostas.get(data);
      if (!r) return "nao_avaliada";
      return r[p] ?? "sem_resposta";
    },
    dataCoberta: (data) => respostas.has(data),
    limitePreferido: (p) => limitesRestricao.get(p)?.preferido
      ?? (params.limiteMensal && !params.limiteMensal.rigido ? params.limiteMensal.preferido : null),
    limiteRigido: (p) => (limitesRestricao.has(p) || !params.limiteMensal?.rigido ? null : params.limiteMensal.preferido),
    limiteMaximo: (p) => limitesRestricao.get(p)?.maximo ?? null,
    funcaoProibida: (p, f) => proibidas.has(`${p}|${f}`),
    datasPermitidas: (p, f) => emDatas.get(`${p}|${f}`) ?? null,
  };
}
