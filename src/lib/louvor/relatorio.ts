// Relatório de participações do mês e a explicação de por que alguém ficou de fora
// (contracts/motor-geracao.md, RF-036 e RF-037). É SEMPRE calculado das escalas atuais do mês (as do
// retrato), refletindo as edições do líder; nada disso é gravado. As justificativas são INFERIDAS do
// estado atual com as mesmas regras do gerador. Regra de ouro: quem marcou "disponível" e ficou fora
// nunca é descrito como indisponível, e quem não respondeu nunca vira "indisponível".
import { criarContexto, type Contexto } from "./contexto";
import { dataCurta } from "./mes";
import { normalizarNome } from "./modelo-escala";
import { listarNomes, textoDaFlexibilizacao } from "./textos";
import type { DadosLouvor, EscalaDoMes, LinhaRelatorio } from "./tipos";
import { verificar } from "./verificar";

const TEXTO_SEM_RESPOSTA = "Disponibilidade não informada para as datas solicitadas";

const listaDeDatas = (datas: string[]) => {
  const curtas = datas.map(dataCurta);
  return curtas.length <= 1 ? curtas.join("") : `${curtas.slice(0, -1).join(", ")} e ${curtas[curtas.length - 1]}`;
};

/** Datas do mês que estão em alguma consulta (as "datas solicitadas"), em ordem. */
function datasSolicitadas(dados: DadosLouvor): string[] {
  return [...new Set(dados.consultas.flatMap((c) => c.datas.map((d) => d.data)))].sort();
}

/** Por que a pessoa, disponível numa data, não foi escalada nela? (primeira causa que se aplica) */
function causaNaData(ctx: Contexto, pessoaId: string, escala: EscalaDoMes | undefined, data: string): string {
  if (!escala) return "não há escala criada nessa data";
  const aptas = escala.vagas.filter((v) => ctx.aptidoes.get(pessoaId)?.has(v.funcaoId));
  if (aptas.length === 0) return "não tem aptidão para nenhuma função com vaga na escala";
  const permitidas = aptas.filter((v) => !ctx.funcaoProibida(pessoaId, v.funcaoId) && (ctx.datasPermitidas(pessoaId, v.funcaoId)?.has(data) ?? true));
  if (permitidas.length === 0) return "a restrição do mês impede as funções em que é apta";
  const composicao = new Set(ctx.params.composicao.vagas.map(normalizarNome));
  if (ctx.pessoaPorId.get(pessoaId)?.sexo === null && permitidas.every((v) => composicao.has(normalizarNome(v.rotulo)))) {
    return "está sem sexo informado, necessário para a composição vocal";
  }
  const maximo = ctx.limiteMaximo(pessoaId);
  if (maximo !== null && maximo <= 0) return "já atingiu o limite máximo de participações";
  const presentes = new Set(escala.vagas.map((v) => v.pessoaId).filter((x): x is string => x !== null));
  const faltando = (ctx.requeridasDe.get(pessoaId) ?? []).filter((r) => !presentes.has(r));
  if (faltando.length > 0) return `depende de ${listarNomes(faltando.map((r) => ctx.nome(r)))}, que não estava escalada(o)`;
  if (permitidas.every((v) => ctx.perdeParaPrincipal(pessoaId, v))) return "as vagas das funções em que é apta (secundária) ficaram com quem as tem como principal";
  if (permitidas.every((v) => v.pessoaId !== null) && permitidas.some((v) => ctx.perdeParaPrincipal(pessoaId, v))) {
    return "as vagas das funções em que é apta já estavam ocupadas por quem as tem como principal ou tem menos participações";
  }
  if (permitidas.every((v) => v.pessoaId !== null)) return "as vagas das funções em que é apta já estavam ocupadas por pessoas com menos participações";
  return "outras regras do mês impediram (veja a conferência)";
}

/**
 * Por que alguém tem zero participações, inferido do estado atual. Quem não respondeu a nenhuma data
 * do mês: texto padrão. Quem só marcou "indisponível" diz isso. Quem marcou "disponível" em alguma
 * data recebe o motivo concreto, nunca "indisponível".
 */
export function explicarAusencia(dados: DadosLouvor, pessoaId: string): string {
  const ctx = criarContexto(dados);
  const solicitadas = datasSolicitadas(dados);
  if (solicitadas.length === 0) return "Não foi escalada: nenhuma consulta de disponibilidade com datas neste mês.";

  const situacoes = solicitadas.map((d) => ({ data: d, sit: ctx.situacao(pessoaId, d) }));
  if (situacoes.every((s) => s.sit === "sem_resposta")) return TEXTO_SEM_RESPOSTA;

  const disponiveis = situacoes.filter((s) => s.sit === "disponivel").map((s) => s.data);
  if (disponiveis.length === 0) {
    const indisponiveis = situacoes.filter((s) => s.sit === "indisponivel").map((s) => s.data);
    const semResposta = situacoes.filter((s) => s.sit === "sem_resposta").map((s) => s.data);
    const partes = [`Indisponível em ${listaDeDatas(indisponiveis)}`];
    if (semResposta.length > 0) partes.push(`sem resposta em ${listaDeDatas(semResposta)}`);
    return partes.join(" e ");
  }

  const escalaPorData = new Map(dados.escalas.map((e) => [e.data, e]));
  const causas = [...new Set(disponiveis.map((d) => causaNaData(ctx, pessoaId, escalaPorData.get(d), d)))];
  return `Disponível em ${listaDeDatas(disponiveis)}, mas não foi escalada: ${causas.join("; ")}.`;
}

/** Uma linha por participante ativo (inclusive com zero), em ordem alfabética. */
export function montarRelatorio(dados: DadosLouvor): LinhaRelatorio[] {
  const ctx = criarContexto(dados);
  const verificacao = verificar(dados);

  const participacoes = new Map<string, number>();
  for (const e of dados.escalas) {
    for (const p of new Set(e.vagas.map((v) => v.pessoaId).filter((x): x is string => x !== null))) {
      participacoes.set(p, (participacoes.get(p) ?? 0) + 1);
    }
  }
  const nomeDe = (id: string) => ctx.nome(id);
  const excecoesPorPessoa = new Map<string, Set<string>>(); // pessoa -> escalas com exceção do líder
  for (const x of dados.excecoesDoLider) {
    excecoesPorPessoa.set(x.pessoaId, new Set([...(excecoesPorPessoa.get(x.pessoaId) ?? []), x.escalaId]));
  }

  const linhas = [...dados.pessoas]
    .sort((a, b) => (ctx.chave(a.id) < ctx.chave(b.id) ? -1 : 1))
    .map((p): LinhaRelatorio => {
      const n = participacoes.get(p.id) ?? 0;
      const obs: string[] = [];

      // Quem tem a função de um limite por função (Vocal 3 e os que o líder criar) ganha uma observação por limite.
      const limites = ctx.limitesDaFuncaoDaPessoa(p.id);
      if (n === 0) {
        const prefixo = limites.length > 0 ? `${limites.map((l) => l.funcao).join(" e ")}: não escalada. ` : "";
        obs.push(`${prefixo}${explicarAusencia(dados, p.id)}`);
      } else {
        for (const l of limites) {
          obs.push(`${l.funcao}: escalada ${n === 1 ? "uma vez" : `${n} vezes`} no mês${n > l.maximoPorMes ? ` (o limite é ${l.maximoPorMes} por mês)` : ` (o limite é ${l.maximoPorMes === 1 ? "uma" : l.maximoPorMes} por mês)`}.`);
        }
      }

      for (const f of verificacao.flexibilizacoes) {
        const dele = f.pessoaId === p.id
          || (f.codigo === "familia_separada" && Array.isArray(f.dados.escaladosIds) && f.dados.escaladosIds.includes(p.id));
        if (dele) obs.push(textoDaFlexibilizacao(f, nomeDe));
      }

      // Exceção feita pelo líder: a violação de limite obrigatório que ele aceitou ao ser avisado.
      const aceitas = excecoesPorPessoa.get(p.id);
      if (aceitas) {
        const emViolacao = verificacao.violacoes.filter((v) => v.pessoaId === p.id && typeof v.dados.escalaId === "string" && aceitas.has(String(v.dados.escalaId)));
        for (const v of emViolacao) obs.push(`Participação em ${dataCurta(v.data)}: exceção feita pelo líder.`);
      }
      return { pessoaId: p.id, nome: p.nome, participacoes: n, observacoes: obs.join("\n") };
    });
  return linhas;
}
