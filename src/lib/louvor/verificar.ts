// Verificador das regras: olha as escalas ATUAIS do mês (as do retrato, não o resultado de uma
// geração) e lista as violações das regras OBRIGATÓRIAS e, na História 3, as preferências que
// cederam. É escrito de forma independente do gerador, com um predicado simples por regra: assim o
// teste de propriedade ("o gerador nunca viola regra obrigatória") confere uma implementação
// contra a outra. Serve também à conferência do mês e à edição manual (contracts/motor-geracao.md).
import { criarContexto, type Contexto } from "./contexto";
import { normalizarNome } from "./modelo-escala";
import type { CodigoViolacao, DadosLouvor, EscalaDoMes, Flexibilizacao, Verificacao, Violacao } from "./tipos";

const ORDEM_DOS_CODIGOS: CodigoViolacao[] = [
  "elegibilidade", "composicao_vocal", "vocal3_complementar", "uma_funcao_por_culto", "dependencia_pessoas", "restricao_mes",
];

/** Posição do código na ordenação; os limites criados pelo líder (códigos livres) vêm depois dos fixos. */
const posicaoDoCodigo = (c: CodigoViolacao) => {
  const i = ORDEM_DOS_CODIGOS.indexOf(c);
  return i === -1 ? ORDEM_DOS_CODIGOS.length : i;
};

type Participacao = { data: string; escalaId: string };

/** Escalas ordenadas por data e id (estável, independente da ordem de entrada). */
function escalasOrdenadas(dados: DadosLouvor): EscalaDoMes[] {
  return [...dados.escalas].sort((a, b) => (a.data === b.data ? (a.id < b.id ? -1 : 1) : a.data < b.data ? -1 : 1));
}

/** Para cada pessoa, em quais escalas do mês ela está (uma entrada por escala), em ordem cronológica. */
function participacoesPorPessoa(escalas: EscalaDoMes[]): Map<string, Participacao[]> {
  const mapa = new Map<string, Participacao[]>();
  for (const e of escalas) {
    for (const id of new Set(e.vagas.map((v) => v.pessoaId).filter((x): x is string => x !== null))) {
      mapa.set(id, [...(mapa.get(id) ?? []), { data: e.data, escalaId: e.id }]);
    }
  }
  return mapa;
}

function violacaoDaEscala(
  codigo: CodigoViolacao, e: EscalaDoMes, pessoaId: string | null, dados: Violacao["dados"],
): Violacao {
  return { codigo, data: e.data, pessoaId, dados: { escalaId: e.id, ...dados } };
}

function conferirEscala(ctx: Contexto, e: EscalaDoMes): Violacao[] {
  const { params } = ctx;
  const saida: Violacao[] = [];
  const nomeDaFuncao = (id: string) => ctx.funcaoNomePorId.get(id) ?? id;
  const ativas = e.vagas.filter((v) => v.pessoaId !== null && ctx.pessoaPorId.has(v.pessoaId));

  // Elegibilidade: aptidão e disponibilidade (esta só em data coberta por alguma consulta).
  for (const v of ativas) {
    const id = v.pessoaId!;
    if (!(ctx.aptidoes.get(id)?.has(v.funcaoId) ?? false)) {
      saida.push(violacaoDaEscala("elegibilidade", e, id, { motivo: "sem_aptidao", funcao: nomeDaFuncao(v.funcaoId), vaga: v.rotulo }));
    }
    const situacao = ctx.situacao(id, e.data);
    if (situacao === "indisponivel" || situacao === "sem_resposta") {
      saida.push(violacaoDaEscala("elegibilidade", e, id, { motivo: situacao, vaga: v.rotulo }));
    }
  }

  // Composição vocal: as vagas cuja função é a das vagas da composição (Ministro e Vocal).
  const funcoesDaComposicao = new Set(
    params.composicao.vagas.map((r) => normalizarNome(ctx.funcaoPoliticaPorRotulo(r) ?? r)));
  const doTrio = ativas.filter((v) => funcoesDaComposicao.has(normalizarNome(nomeDaFuncao(v.funcaoId))));
  let feminino = 0;
  let masculino = 0;
  let semSexo = 0;
  for (const v of doTrio) {
    const sexo = ctx.pessoaPorId.get(v.pessoaId!)?.sexo ?? null;
    if (sexo === null) {
      semSexo++;
      saida.push(violacaoDaEscala("composicao_vocal", e, v.pessoaId, { motivo: "sexo_nao_informado", vaga: v.rotulo }));
    } else if (sexo === "feminino") feminino++;
    else masculino++;
  }
  const completo = doTrio.length >= params.composicao.vagas.length;
  const excedeu = feminino > params.composicao.feminino || masculino > params.composicao.masculino;
  const errado = completo && (feminino !== params.composicao.feminino || masculino !== params.composicao.masculino);
  // Com alguém sem sexo informado a composição não dá para conferir: já há a violação específica.
  if (semSexo === 0 && (excedeu || errado)) {
    saida.push(violacaoDaEscala("composicao_vocal", e, null, { motivo: "composicao_diferente", feminino, masculino }));
  }

  // Limites por função (Vocal 3 e os que o líder criar): quem tem a função não ocupa as vagas listadas
  // (a participação mensal é conferida adiante). Só em regra obrigatória: `naoOcupa` vem vazio em preferência.
  for (const l of ctx.params.limitesPorFuncao) {
    if (l.naoOcupaVagas.length === 0) continue;
    const funcoesProibidas = new Set(l.naoOcupaVagas.map((r) => normalizarNome(ctx.funcaoPoliticaPorRotulo(r) ?? r)));
    for (const v of ativas) {
      const dela = ctx.limitesDaFuncaoDaPessoa(v.pessoaId!).some((x) => x.codigo === l.codigo);
      if (dela && funcoesProibidas.has(normalizarNome(nomeDaFuncao(v.funcaoId)))) {
        saida.push(violacaoDaEscala(l.codigo, e, v.pessoaId, { motivo: "vaga_vocal_principal", vaga: v.rotulo }));
      }
    }
  }

  // Uma função por culto, salvo exceção de acúmulo cadastrada para o par.
  const vagasPorPessoa = new Map<string, string[]>();
  for (const v of ativas) vagasPorPessoa.set(v.pessoaId!, [...(vagasPorPessoa.get(v.pessoaId!) ?? []), v.funcaoId]);
  for (const [id, funcoes] of vagasPorPessoa) {
    if (funcoes.length <= params.umaFuncaoPorCulto.maximoVagas) continue;
    const parCadastrado = funcoes.length === params.umaFuncaoPorCulto.maximoVagas + 1
      && new Set(funcoes).size === funcoes.length
      && ctx.temExcecaoDeAcumulo(id, funcoes[0], funcoes[1]);
    if (!parCadastrado) {
      saida.push(violacaoDaEscala("uma_funcao_por_culto", e, id, { vagas: funcoes.length, funcoes: funcoes.map(nomeDaFuncao) }));
    }
  }

  // Dependência: a dependente só com todas as requeridas escaladas no mesmo culto.
  const escaladas = new Set(ativas.map((v) => v.pessoaId!));
  for (const id of escaladas) {
    for (const requerida of ctx.requeridasDe.get(id) ?? []) {
      if (!escaladas.has(requerida)) {
        saida.push(violacaoDaEscala("dependencia_pessoas", e, id, { requeridaId: requerida }));
      }
    }
  }

  // Restrições do mês: função proibida e função só em certas datas.
  for (const v of ativas) {
    const id = v.pessoaId!;
    if (ctx.funcaoProibida(id, v.funcaoId)) {
      saida.push(violacaoDaEscala("restricao_mes", e, id, { motivo: "funcao_proibida", funcao: nomeDaFuncao(v.funcaoId) }));
    }
    const permitidas = ctx.datasPermitidas(id, v.funcaoId);
    if (permitidas && !permitidas.has(e.data)) {
      saida.push(violacaoDaEscala("restricao_mes", e, id, { motivo: "funcao_fora_das_datas", funcao: nomeDaFuncao(v.funcaoId) }));
    }
  }
  return saida;
}

/**
 * Violações que dependem de contar participações no mês: limites OBRIGATÓRIOS por função (Vocal 3 e
 * os criados pelo líder), teto rígido do limite mensal e limite máximo da restrição do mês.
 */
function conferirContagens(ctx: Contexto, porPessoa: Map<string, Participacao[]>): Violacao[] {
  const saida: Violacao[] = [];
  for (const [id, lista] of porPessoa) {
    if (!ctx.pessoaPorId.has(id)) continue;
    for (const l of ctx.limitesDaFuncaoDaPessoa(id)) {
      if (!l.rigido) continue;
      lista.slice(l.maximoPorMes).forEach((p, i) => {
        saida.push({ codigo: l.codigo, data: p.data, pessoaId: id,
          dados: { escalaId: p.escalaId, motivo: "segunda_participacao", participacao: l.maximoPorMes + i + 1 } });
      });
    }
    const rigido = ctx.limiteRigido(id);
    if (rigido !== null && ctx.params.limiteMensal) {
      lista.slice(rigido).forEach((p, i) => {
        saida.push({ codigo: ctx.params.limiteMensal!.codigo, data: p.data, pessoaId: id,
          dados: { escalaId: p.escalaId, motivo: "acima_do_limite_rigido", participacao: rigido + i + 1, limite: rigido } });
      });
    }
    const maximo = ctx.limiteMaximo(id);
    if (maximo !== null) {
      lista.slice(maximo).forEach((p, i) => {
        saida.push({ codigo: "restricao_mes", data: p.data, pessoaId: id,
          dados: { escalaId: p.escalaId, motivo: "acima_do_maximo", maximo, participacao: maximo + i + 1 } });
      });
    }
  }
  return saida;
}


// ===== Preferências que cederam =====

const ORDEM_DAS_FLEXIBILIZACOES: Flexibilizacao["codigo"][] = [
  "acima_do_limite", "audio_incompleto", "familia_separada", "requerida_sem_dependente",
];

function flexibilizacoesDasEscalas(ctx: Contexto, escalas: EscalaDoMes[], porPessoa: Map<string, Participacao[]>): Flexibilizacao[] {
  const { params } = ctx;
  const saida: Flexibilizacao[] = [];
  const nomeDaFuncao = (id: string) => ctx.funcaoNomePorId.get(id) ?? id;
  const funcaoAudioId = params.audio ? ctx.funcaoIdPorNome.get(normalizarNome(params.audio.funcao)) : undefined;
  const ehAudio = (funcaoId: string) => funcaoAudioId !== undefined && funcaoId === funcaoAudioId;
  const escalaPorId = new Map(escalas.map((e) => [e.id, e]));

  // 1. Participações acima do limite preferido, justificadas pela vaga que a pessoa ocupou.
  const justificativa = (p: Participacao, id: string) => {
    const e = escalaPorId.get(p.escalaId)!;
    const vagas = e.vagas.filter((v) => v.pessoaId === id);
    let motivo = "outra";
    if (vagas.some((v) => !ehAudio(v.funcaoId) && ctx.vagaEhPrincipal(v.rotulo, nomeDaFuncao(v.funcaoId)))) motivo = "vaga_principal";
    // Áudio 1 é a vaga que garante "ao menos uma pessoa no Áudio"; Áudio 2 não justifica passar do limite.
    else if (vagas.some((v) => ehAudio(v.funcaoId) && ctx.vagaEhPrincipal(v.rotulo, nomeDaFuncao(v.funcaoId)))) motivo = "audio_minimo";
    return { motivo, vaga: vagas[0]?.rotulo ?? "" };
  };
  for (const [id, lista] of porPessoa) {
    const limite = ctx.limitePreferido(id);
    if (limite === null || !ctx.pessoaPorId.has(id)) continue;
    lista.slice(limite).forEach((p, i) => {
      saida.push({
        codigo: "acima_do_limite", data: p.data, pessoaId: id,
        dados: { escalaId: p.escalaId, participacao: limite + i + 1, limite, ...justificativa(p, id) },
      });
    });
  }
  // 1b. Limite por função em PREFERÊNCIA ultrapassado (o obrigatório é violação, não flexibilização).
  for (const [id, lista] of porPessoa) {
    if (!ctx.pessoaPorId.has(id)) continue;
    for (const l of ctx.limitesDaFuncaoDaPessoa(id)) {
      if (l.rigido) continue;
      lista.slice(l.maximoPorMes).forEach((p, i) => {
        saida.push({
          codigo: "acima_do_limite", data: p.data, pessoaId: id,
          dados: { escalaId: p.escalaId, participacao: l.maximoPorMes + i + 1, limite: l.maximoPorMes, ...justificativa(p, id), funcao: l.funcao },
        });
      });
    }
  }

  for (const e of escalas) {
    const presentes = new Set(e.vagas.map((v) => v.pessoaId).filter((x): x is string => x !== null && ctx.pessoaPorId.has(x)));
    const audioPreenchidas = e.vagas.filter((v) => ehAudio(v.funcaoId) && v.pessoaId !== null).length;

    // 2. Áudio com menos pessoas do que o desejado.
    if (params.audio && audioPreenchidas < params.audio.desejado) {
      saida.push({
        codigo: "audio_incompleto", data: e.data, pessoaId: null,
        dados: { escalaId: e.id, preenchidas: audioPreenchidas, desejado: params.audio.desejado },
      });
    }

    // Motivo de uma pessoa disponível-ou-não ter ficado de fora desta escala.
    const motivoDeFora = (m: string, grupoDaPessoa: Set<string> | null): string => {
      const situacao = ctx.situacao(m, e.data);
      if (situacao === "indisponivel" || situacao === "sem_resposta") return situacao;
      const aptas = e.vagas.filter((v) => ctx.aptidoes.get(m)?.has(v.funcaoId));
      if (aptas.length === 0) return "sem_funcao";
      if (aptas.some((v) => v.pessoaId === null)) return "outro";
      const ocupantes = aptas.map((v) => v.pessoaId!);
      if (grupoDaPessoa && ocupantes.every((o) => grupoDaPessoa.has(o))) return "sem_funcao";
      if (aptas.every((v) => ctx.perdeParaPrincipal(m, v))) return "funcao_principal";
      return "equilibrio";
    };

    // 3. Grupo familiar escalado só em parte.
    for (const g of ctx.dados.grupos) {
      const daFamilia = new Set(g.integrantes);
      const escalados = g.integrantes.filter((m) => presentes.has(m));
      if (escalados.length === 0) continue;
      for (const m of g.integrantes) {
        if (presentes.has(m) || !ctx.pessoaPorId.has(m)) continue;
        saida.push({
          codigo: "familia_separada", data: e.data, pessoaId: m,
          dados: {
            escalaId: e.id, grupo: g.nome, motivo: motivoDeFora(m, daFamilia),
            escalados: escalados.map((x) => ctx.nome(x)).sort(), escaladosIds: [...escalados].sort(),
          },
        });
      }
    }

    // 4. A pessoa da qual outra depende escalada sem a dependente (apta ao Áudio).
    if (params.dependenteNoAudio && funcaoAudioId !== undefined) {
      for (const d of ctx.dados.dependencias) {
        if (!presentes.has(d.requeridaId) || presentes.has(d.dependenteId)) continue;
        if (!ctx.pessoaPorId.has(d.dependenteId) || !ctx.aptidoes.get(d.dependenteId)?.has(funcaoAudioId)) continue;
        const situacao = ctx.situacao(d.dependenteId, e.data);
        const todosPreenchidos = e.vagas.filter((v) => ehAudio(v.funcaoId)).every((v) => v.pessoaId !== null);
        const motivo = situacao === "indisponivel" || situacao === "sem_resposta" ? situacao
          : todosPreenchidos ? "sem_vaga_audio" : "equilibrio";
        saida.push({
          codigo: "requerida_sem_dependente", data: e.data, pessoaId: d.requeridaId,
          dados: { escalaId: e.id, dependente: ctx.nome(d.dependenteId), motivo },
        });
      }
    }
  }

  saida.sort((a, b) => {
    if ((a.data ?? "") !== (b.data ?? "")) return (a.data ?? "") < (b.data ?? "") ? -1 : 1;
    const c = ORDEM_DAS_FLEXIBILIZACOES.indexOf(a.codigo) - ORDEM_DAS_FLEXIBILIZACOES.indexOf(b.codigo);
    if (c !== 0) return c;
    const ka = a.pessoaId ? ctx.chave(a.pessoaId) : "";
    const kb = b.pessoaId ? ctx.chave(b.pessoaId) : "";
    return ka < kb ? -1 : ka > kb ? 1 : 0;
  });
  return saida;
}

/** Escalas que têm as vagas da composição vocal e deixaram alguma vazia (ver `Verificacao`). */
function composicoesIncompletas(ctx: Contexto, escalas: EscalaDoMes[]): Violacao[] {
  const { composicao } = ctx.params;
  const funcoesDaComposicao = new Set(composicao.vagas.map((r) => normalizarNome(ctx.funcaoPoliticaPorRotulo(r) ?? r)));
  const saida: Violacao[] = [];
  for (const e of escalas) {
    const doTrio = e.vagas.filter((v) => funcoesDaComposicao.has(normalizarNome(ctx.funcaoNomePorId.get(v.funcaoId) ?? v.funcaoId)));
    const preenchidas = doTrio.filter((v) => v.pessoaId !== null && ctx.pessoaPorId.has(v.pessoaId));
    if (doTrio.length === 0 || preenchidas.length >= composicao.vagas.length) continue;
    const sexos = preenchidas.map((v) => ctx.pessoaPorId.get(v.pessoaId!)?.sexo ?? null);
    saida.push(violacaoDaEscala("composicao_vocal", e, null, {
      motivo: "composicao_incompleta",
      feminino: sexos.filter((x) => x === "feminino").length,
      masculino: sexos.filter((x) => x === "masculino").length,
    }));
  }
  return saida;
}

export function verificar(dados: DadosLouvor): Verificacao {
  const ctx = criarContexto(dados);
  const escalas = escalasOrdenadas(dados);
  const porPessoa = participacoesPorPessoa(escalas);
  const violacoes: Violacao[] = [
    ...escalas.flatMap((e) => conferirEscala(ctx, e)),
    ...conferirContagens(ctx, porPessoa),
  ];
  violacoes.sort((a, b) => {
    if (a.data !== b.data) return a.data < b.data ? -1 : 1;
    const ca = posicaoDoCodigo(a.codigo) - posicaoDoCodigo(b.codigo);
    if (ca !== 0) return ca;
    const ka = a.pessoaId ? ctx.chave(a.pessoaId) : "";
    const kb = b.pessoaId ? ctx.chave(b.pessoaId) : "";
    return ka < kb ? -1 : ka > kb ? 1 : 0;
  });
  const vagasEmAberto = escalas.flatMap((e) => e.vagas.filter((v) => v.pessoaId === null).map((v) => ({ data: e.data, rotulo: v.rotulo })));
  return {
    violacoes, flexibilizacoes: flexibilizacoesDasEscalas(ctx, escalas, porPessoa),
    composicoesIncompletas: composicoesIncompletas(ctx, escalas), vagasEmAberto,
  };
}
