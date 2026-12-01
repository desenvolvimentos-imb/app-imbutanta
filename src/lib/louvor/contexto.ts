// Índices e consultas sobre o retrato do mês, usados pelo gerador, pelo verificador e pelo relatório.
// Aqui NÃO há regra de negócio: só montagem de mapas e leitura de disponibilidade, para os módulos
// que decidem (gerar.ts e verificar.ts) escreverem cada regra por conta própria e independentes
// um do outro (é o que dá valor ao teste de propriedade).
import { MODELO_LOUVOR, normalizarNome } from "./modelo-escala";
import { interpretarRegras, type ParametrosMotor } from "./regras";
import type { DadosLouvor, GrupoFamiliar, Pessoa } from "./tipos";

export type SituacaoNaData = "disponivel" | "indisponivel" | "sem_resposta" | "nao_avaliada";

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
  requeridasDe: Map<string, string[]>;
  grupoDe: Map<string, GrupoFamiliar>;
  /** Par de funções permitido para a pessoa (ordem canônica). */
  temExcecaoDeAcumulo: (pessoaId: string, funcaoA: string, funcaoB: string) => boolean;
  /** A pessoa tem a função de Vocal 3 (a regra de Vocal 3 existe e ela é apta nessa função)? */
  ehVocal3: (pessoaId: string) => boolean;
  funcaoPoliticaPorRotulo: (rotulo: string) => string | undefined;
  /** A vaga é principal no modelo? (pelo rótulo; sem rótulo conhecido, pela função: toda função do modelo com vaga principal) */
  vagaEhPrincipal: (rotulo: string, funcaoNome: string) => boolean;
  /** Disponibilidade da pessoa na data; "nao_avaliada" quando a data não está em nenhuma consulta. */
  situacao: (pessoaId: string, data: string) => SituacaoNaData;
  dataCoberta: (data: string) => boolean;
  /** Limite preferido de participações da pessoa no mês (restrição do mês ou regra), ou null. */
  limitePreferido: (pessoaId: string) => number | null;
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

  const requeridasDe = new Map<string, string[]>();
  for (const d of dados.dependencias) {
    requeridasDe.set(d.dependenteId, [...(requeridasDe.get(d.dependenteId) ?? []), d.requeridaId].sort());
  }

  const grupoDe = new Map<string, GrupoFamiliar>();
  for (const g of dados.grupos) for (const id of g.integrantes) grupoDe.set(id, g);

  const excecoes = new Set(dados.excecoesAcumulo.map((e) => `${e.pessoaId}|${pares(e.funcaoA, e.funcaoB)}`));

  const funcaoVocal3 = params.vocal3 ? funcaoIdPorNome.get(normalizarNome(params.vocal3.funcao)) : undefined;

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

  return {
    dados, params, pessoaPorId,
    chave: (id) => chaves.get(id) ?? `￿${id}`,
    nome: (id) => pessoaPorId.get(id)?.nome ?? id,
    funcaoIdPorNome, funcaoNomePorId, aptidoes, requeridasDe, grupoDe,
    temExcecaoDeAcumulo: (p, a, b) => excecoes.has(`${p}|${pares(a, b)}`),
    ehVocal3: (p) => funcaoVocal3 !== undefined && (aptidoes.get(p)?.has(funcaoVocal3) ?? false),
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
    limitePreferido: (p) => limitesRestricao.get(p)?.preferido ?? params.limiteMensal?.preferido ?? null,
    limiteMaximo: (p) => limitesRestricao.get(p)?.maximo ?? null,
    funcaoProibida: (p, f) => proibidas.has(`${p}|${f}`),
    datasPermitidas: (p, f) => emDatas.get(`${p}|${f}`) ?? null,
  };
}
