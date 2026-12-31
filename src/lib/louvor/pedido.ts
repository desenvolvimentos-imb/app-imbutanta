// Validação do pedido de geração, ANTES de gerar (RF-011, RF-012, RF-032, contracts/motor-geracao.md).
// Erros impedem a geração; avisos deixam continuar. As validações de ministros entram na História 4.
import { criarContexto } from "./contexto";
import { dataCurta, mesmoMes, primeiroDiaDoMes } from "./mes";
import { ROTULO_MINISTRO, normalizarNome, resolverVagas } from "./modelo-escala";
import type { DadosLouvor, Pedido, ProblemaDoPedido, ResultadoValidacao } from "./tipos";
import { listarNomes } from "./textos";

const listaDeDatas = (datas: string[]) => datas.map(dataCurta).join(", ");
const plural = (n: number, s: string, p: string) => (n === 1 ? s : p);

export function validarPedido(dados: DadosLouvor, pedido: Pedido): ResultadoValidacao {
  const erros: ProblemaDoPedido[] = [];
  const avisos: ProblemaDoPedido[] = [];
  const datas = [...new Set(pedido.datas)].sort();

  if (datas.length === 0) {
    erros.push({ codigo: "sem_datas", mensagem: "Escolha pelo menos uma data." });
  }
  if (!mesmoMes(datas)) {
    erros.push({ codigo: "datas_de_meses_diferentes", mensagem: "Escolha datas do mesmo mês: cada geração é de um mês só." });
  }

  const consulta = dados.consultas.find((c) => c.id === pedido.consultaId);
  const datasDaConsulta = new Set(consulta?.datas.map((d) => d.data) ?? []);
  const foraDaConsulta = datas.filter((d) => !datasDaConsulta.has(d));
  if (foraDaConsulta.length > 0) {
    erros.push({
      codigo: "data_fora_da_consulta",
      mensagem: `${plural(foraDaConsulta.length, "A data", "As datas")} ${listaDeDatas(foraDaConsulta)} ${plural(foraDaConsulta.length, "não está", "não estão")} na consulta escolhida.`,
      detalhes: { datas: foraDaConsulta },
    });
  }

  const passadas = datas.filter((d) => d < dados.hoje);
  if (passadas.length > 0) {
    erros.push({
      codigo: "data_passada",
      mensagem: `${plural(passadas.length, "A data", "As datas")} ${listaDeDatas(passadas)} ${plural(passadas.length, "já passou", "já passaram")}: só dá para gerar de hoje em diante.`,
      detalhes: { datas: passadas },
    });
  }

  const { faltando } = resolverVagas(dados.funcoes);
  if (faltando.length > 0) {
    erros.push({
      codigo: "funcoes_ausentes",
      mensagem: `Cadastre as funções que faltam para gerar: ${faltando.join(", ")}.`,
      detalhes: { funcoes: faltando },
    });
  }

  if (consulta?.aberta) {
    avisos.push({ codigo: "consulta_aberta", mensagem: "A consulta ainda está aberta: as pessoas podem mudar as respostas depois de gerar." });
  }

  // Pessoas sem resposta em nenhuma das datas pedidas (só quando a consulta existe).
  if (consulta) {
    const doPedido = consulta.datas.filter((d) => datas.includes(d.data));
    const semResposta = dados.pessoas.filter((p) => doPedido.every((d) => d.respostas[p.id] === undefined));
    if (semResposta.length > 0) {
      avisos.push({
        codigo: "pessoas_sem_resposta",
        mensagem: `${semResposta.length} ${plural(semResposta.length, "pessoa ainda não respondeu", "pessoas ainda não responderam")} para as datas escolhidas.`,
        detalhes: { quantidade: semResposta.length, nomes: semResposta.map((p) => p.nome).sort() },
      });
    }
  }

  // Quem tem aptidão vocal ou de ministro e está sem sexo informado não entra nas vagas da composição.
  try {
    const ctx = criarContexto(dados);
    const funcoesDaComposicao = new Set(
      ctx.params.composicao.vagas.map((r) => normalizarNome(ctx.funcaoPoliticaPorRotulo(r) ?? r)));
    const semSexo = dados.pessoas.filter((p) => p.sexo === null && p.aptidoes.some(
      (a) => funcoesDaComposicao.has(normalizarNome(ctx.funcaoNomePorId.get(a.funcaoId) ?? ""))));
    if (semSexo.length > 0) {
      avisos.push({
        codigo: "pessoas_sem_sexo",
        mensagem: `${semSexo.length} ${plural(semSexo.length, "pessoa com aptidão vocal ou de ministro está sem sexo informado", "pessoas com aptidão vocal ou de ministro estão sem sexo informado")} (${listarNomes(semSexo.map((p) => p.nome).sort())}) e não ${plural(semSexo.length, "entrará", "entrarão")} nas vagas da composição vocal.`,
        detalhes: { quantidade: semSexo.length, nomes: semSexo.map((p) => p.nome).sort() },
      });
    }
  } catch {
    // Regras mal formadas ou ausentes: quem gera mostra o erro específico (ErroRegra) ao tentar.
  }

  // Datas que já têm escala: publicada nunca é substituída; rascunho só com confirmação.
  const publicadas = datas.filter((d) => dados.escalas.some((e) => e.data === d && e.situacao === "publicada"));
  if (publicadas.length > 0) {
    avisos.push({
      codigo: "datas_publicadas",
      mensagem: `${plural(publicadas.length, "A data", "As datas")} ${listaDeDatas(publicadas)} ${plural(publicadas.length, "já tem escala publicada", "já têm escala publicada")} e ${plural(publicadas.length, "será pulada", "serão puladas")}: escala publicada nunca é substituída.`,
      detalhes: { datas: publicadas },
    });
  }
  const comRascunho = datas.filter((d) =>
    !publicadas.includes(d) && dados.escalas.some((e) => e.data === d && e.situacao === "rascunho"));
  if (comRascunho.length > 0) {
    avisos.push({
      codigo: "datas_com_rascunho",
      mensagem: `${plural(comRascunho.length, "A data", "As datas")} ${listaDeDatas(comRascunho)} ${plural(comRascunho.length, "já tem escala em rascunho", "já têm escala em rascunho")}, que ${plural(comRascunho.length, "será substituída", "serão substituídas")} se você confirmar.`,
      detalhes: { datas: comRascunho },
    });
  }

  validarMinistros(dados, pedido, datas, erros, avisos);
  void primeiroDiaDoMes; // reservado para validações de mês
  return { erros, avisos };
}

// ===== Ministros do mês (RF-031, RF-032) =====

function validarMinistros(
  dados: DadosLouvor, pedido: Pedido, datas: string[], erros: ProblemaDoPedido[], avisos: ProblemaDoPedido[],
) {
  const ministros = pedido.ministros;
  if (ministros.length === 0) return; // lista vazia é válida: o gerador sugere ministros de forma equilibrada

  const n = ministros.length;
  const d = datas.length;
  // Menos nomes do que datas é válido: o app escolhe quem ministra nas outras (ADR 0049).
  if (n > d) {
    erros.push({
      codigo: "ministros_quantidade",
      mensagem: `${n} ${plural(n, "nome", "nomes")} para ${d} ${plural(d, "data", "datas")}: tire da lista quem não vai ministrar.`,
      detalhes: { nomes: n, datas: d },
    });
  }

  let ctx;
  try {
    ctx = criarContexto(dados);
  } catch {
    return; // regras mal formadas: quem gera mostra o erro específico
  }
  const funcaoId = ctx.funcaoIdPorNome.get(normalizarNome(ROTULO_MINISTRO));
  const nomeDe = (id: string) => ctx.nome(id);

  const vistos = new Set<string>();
  const datasUsadas = new Set<string>();
  for (const m of ministros) {
    if (!ctx.pessoaPorId.has(m.pessoaId) || funcaoId === undefined || !ctx.aptidoes.get(m.pessoaId)?.has(funcaoId)) {
      erros.push({
        codigo: "ministro_invalido",
        mensagem: `${nomeDe(m.pessoaId)} não é participante ativo com aptidão em ${ROTULO_MINISTRO}: corrija a lista de ministros.`,
      });
      continue;
    }
    // Quem o líder pôs em duas datas ministra nas duas; repetir um nome sem data não diz onde.
    if (vistos.has(m.pessoaId) && ministros.some((x) => x.pessoaId === m.pessoaId && x.data === null)) {
      erros.push({ codigo: "ministro_repetido", mensagem: `${nomeDe(m.pessoaId)} aparece mais de uma vez: escolha as datas em que ministra.` });
    }
    vistos.add(m.pessoaId);
    if (m.data !== null) {
      if (!datas.includes(m.data)) {
        erros.push({ codigo: "ministro_data_fora", mensagem: `A data ${dataCurta(m.data)} de ${nomeDe(m.pessoaId)} não está entre as datas escolhidas.` });
      } else if (datasUsadas.has(m.data)) {
        erros.push({ codigo: "ministro_data_repetida", mensagem: `Mais de um ministro na data ${dataCurta(m.data)}.` });
      }
      datasUsadas.add(m.data);

      // Aviso (a vaga ficará em aberto): nunca se escala quem não está disponível.
      const situacao = ctx.situacao(m.pessoaId, m.data);
      const permitidas = ctx.datasPermitidas(m.pessoaId, funcaoId!);
      const motivo = situacao === "indisponivel" ? "marcou indisponível nesta data"
        : situacao === "sem_resposta" ? "não marcou disponibilidade nesta data"
        : ctx.funcaoProibida(m.pessoaId, funcaoId!) || (permitidas && !permitidas.has(m.data)) ? "tem restrição do mês para ministrar"
        : null;
      if (motivo) {
        avisos.push({
          codigo: "ministro_sem_condicao",
          mensagem: `${nomeDe(m.pessoaId)} ${motivo} (${dataCurta(m.data)}): a vaga de ministro dessa data ficará em aberto.`,
          detalhes: { pessoa: nomeDe(m.pessoaId), data: m.data },
        });
      }
    }
  }
}
