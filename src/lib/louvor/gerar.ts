// O gerador de escalas do Louvor (research.md, decisões 1 e 2; contracts/motor-geracao.md).
//
// Como funciona, em palavras simples:
//   1. As datas são tratadas das mais escassas (menos gente disponível) para as mais folgadas.
//   2. Para cada data, uma busca testa combinações de "quem ocupa qual vaga" e fica com a de menor
//      CUSTO. O custo é uma lista de números comparada na ordem de prioridade da spec: primeiro as
//      vagas principais em aberto, depois o Áudio, depois limite de participações, função principal
//      antes da secundária e equilíbrio,
//      depois a segunda vaga de Áudio e, por último, a afinidade familiar. Regras OBRIGATÓRIAS não
//      entram no custo: combinações que as violam nem chegam a ser formadas.
//   3. Depois, o refinamento refaz cada data olhando as contagens finais das outras, até não melhorar.
//   4. Como cada data é decidida por vez, o resultado depende da ordem delas. Por isso o mês é montado
//      várias vezes, em ordens diferentes (sempre as mesmas), e fica o mês de menor custo (ADR 0049).
//   5. Empates são decididos por ordem alfabética (nome normalizado) e, por fim, pelo identificador.
//      A busca é cortada por NÚMERO DE PASSOS, nunca por tempo: o resultado é sempre o mesmo.
// Nada aqui acessa banco, rede, relógio ou sorteio. Os parâmetros (limite de duas participações,
// composição vocal, ordem de prioridade...) vêm das regras cadastradas, não de constantes.
import { criarContexto, type Contexto } from "./contexto";
import { verificar } from "./verificar";
import { datasOrdenadas } from "./mes";
import { ROTULO_MINISTRO, normalizarNome, resolverVagas, type VagaResolvida } from "./modelo-escala";
import type { TermoDaOrdem } from "./regras";
import {
  motivoComposicaoNaoFormada, motivoDaVaga, type CausaDaVaga, type CausaDeBloqueio,
} from "./textos";
import type {
  DadosLouvor, EscalaGerada, Limitacao, Pedido, ResultadoGeracao,
} from "./tipos";

export class ErroGeracao extends Error {
  constructor(mensagem: string) {
    super(mensagem);
    this.name = "ErroGeracao";
  }
}

/** Passos máximos da busca por data (corte determinístico, não por tempo). */
const PASSOS_PRIMEIRA_RODADA = 60_000;
const PASSOS_REFINAMENTO = 20_000;
const RODADAS_DE_REFINAMENTO = 6;
/** Quantas vezes o mês é montado, em ordens de datas diferentes; fica a melhor. */
const TENTATIVAS = 24;
/** Teto de passos somados de todas as tentativas: passou dele, nenhuma tentativa nova começa. */
const PASSOS_DO_MES = 300_000;

type Slot = VagaResolvida & {
  idx: number;
  ehAudio: boolean;
  /** Posição entre as vagas de Áudio (0 = Áudio 1). */
  audioIdx: number;
  ehComposicao: boolean;
  /** Vaga principal que não é de Áudio (conta no termo "vagas principais"). */
  principalNaoAudio: boolean;
  /** É a vaga opcional de uma função com limite por função (ex.: Vocal 3): vazia não é limitação. */
  opcional: boolean;
  /** É a vaga do ministro (a lista de ministros do mês a fixa por data). */
  ehMinistro: boolean;
  funcaoNorm: string;
};

/** Quem ocupa cada vaga (índice = posição no modelo); null = em aberto. */
type Atribuicao = (string | null)[];

type Termos = {
  vagasPrincipais: number; audioMin: number; audio2: number;
  over: number; sec: number; acum: number; bal: number; secTarde: number; dep: number; fam: number;
};

const comparar = (a: number[], b: number[]): number => {
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    const d = (a[i] ?? 0) - (b[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
};

/**
 * Os números do custo dentro de cada termo da ordem de prioridade.
 *   - `sec`: vagas principais ocupadas por quem tem a função só como SECUNDÁRIA. Vem depois do limite de
 *     participações (ninguém da principal passa do limite só para evitar uma secundária) e antes do
 *     equilíbrio (quem tem a função como principal entra primeiro, mesmo com mais participações).
 *   - `secTarde`: o mesmo para as vagas complementares (Áudio 2 e Vocal 3), contando só quando alguém da
 *     principal ficou livre: a secundária nunca é motivo para deixar a vaga vazia.
 */
const NUMEROS_DO_TERMO: Record<TermoDaOrdem, (keyof Termos)[]> = {
  vagas_principais: ["vagasPrincipais"],
  audio_minimo: ["audioMin"],
  limite_e_equilibrio: ["over", "sec", "acum", "bal"],
  audio_segunda_vaga: ["audio2", "secTarde"],
  afinidade_familiar: ["dep", "fam"],
};

/** A sequência dos números do custo. Preencher a vaga vem sempre antes de evitar a secundária, em qualquer ordem do líder. */
function sequenciaDoCusto(ordem: TermoDaOrdem[]): (keyof Termos)[] {
  const sequencia = ordem.flatMap((t) => NUMEROS_DO_TERMO[t]);
  const preenchimento = Math.max(sequencia.indexOf("vagasPrincipais"), sequencia.indexOf("audioMin"));
  const sec = sequencia.indexOf("sec");
  if (sec === -1 || sec > preenchimento) return sequencia;
  sequencia.splice(preenchimento + 1, 0, "sec");
  sequencia.splice(sec, 1);
  return sequencia;
}

const montarVetor = (t: Termos, sequencia: (keyof Termos)[]): number[] => sequencia.map((k) => t[k]);

/**
 * O custo PARCIAL (só os números que só crescem: vagas principais vazias, limite, secundárias, acúmulo e
 * equilíbrio; os demais valem 0 até a atribuição ficar completa) já é maior que o do melhor resultado?
 * Então o resto da busca por esse caminho não pode vencer. Compara sem montar vetores (esta é a conta
 * mais repetida da busca).
 */
function parcialMaiorQueMelhor(
  sequencia: (keyof Termos)[], melhor: number[], vazias: number, over: number, sec: number, acum: number, bal: number,
): boolean {
  for (let i = 0; i < sequencia.length; i++) {
    let parcial = 0;
    switch (sequencia[i]) {
      case "vagasPrincipais": parcial = vazias; break;
      case "over": parcial = over; break;
      case "sec": parcial = sec; break;
      case "acum": parcial = acum; break;
      case "bal": parcial = bal; break;
    }
    // Número que ainda pode diminuir: o parcial vale 0, nunca maior que o melhor (que é >= 0).
    if (parcial !== melhor[i]) return parcial > melhor[i];
  }
  return false;
}

function prepararVagas(ctx: Contexto): Slot[] {
  const { vagas, faltando } = resolverVagas(ctx.dados.funcoes);
  if (faltando.length > 0) {
    throw new ErroGeracao(`Cadastre as funções que faltam para gerar: ${faltando.join(", ")}.`);
  }
  const { params } = ctx;
  const funcaoAudio = params.audio ? normalizarNome(params.audio.funcao) : null;
  const rotulosDaComposicao = new Set(params.composicao.vagas.map(normalizarNome));
  const funcoesOpcionais = new Set(params.limitesPorFuncao.filter((l) => l.vagaOpcional).map((l) => normalizarNome(l.funcao)));
  let audioIdx = 0;
  return vagas.map((v, idx) => {
    const funcaoNorm = normalizarNome(v.funcao);
    const ehAudio = funcaoAudio !== null && funcaoNorm === funcaoAudio;
    return {
      ...v, idx, funcaoNorm, ehAudio,
      audioIdx: ehAudio ? audioIdx++ : -1,
      ehComposicao: rotulosDaComposicao.has(normalizarNome(v.rotulo)),
      principalNaoAudio: v.principal && !ehAudio,
      opcional: funcoesOpcionais.has(funcaoNorm) && !v.principal,
      ehMinistro: normalizarNome(v.rotulo) === normalizarNome(ROTULO_MINISTRO),
    };
  });
}

type Entrada = {
  ctx: Contexto;
  slots: Slot[];
  data: string;
  /** Participações da pessoa no mês SEM contar esta data. */
  outros: (pessoaId: string) => number;
  /** Ministro definido pelo líder para esta data (ou null): só ele pode ocupar a vaga do ministro. */
  ministroFixo: string | null;
  /** Só na semente de algumas tentativas: monta sem distinguir função principal e secundária (o refinamento seguinte distingue). */
  ignoraSecundaria?: boolean;
  /** Passos gastos na geração inteira. */
  contador?: { passos: number };
};

/** Um limite que admite ultrapassagem (`lista` = onde pode) pode ser ultrapassado para ocupar esta vaga? */
function podeUltrapassarComLista(ctx: Contexto, s: Slot, lista: string[]): boolean {
  if (s.ehAudio) {
    const minimo = ctx.params.audio?.minimo ?? 1;
    return s.audioIdx < minimo && lista.includes("audio_minimo");
  }
  return s.principal && lista.includes("vaga_principal");
}

/** O limite preferido pode ser ultrapassado para ocupar esta vaga? */
function podeUltrapassarNaVaga(ctx: Contexto, s: Slot): boolean {
  const lim = ctx.params.limiteMensal;
  if (!lim) return true;
  return podeUltrapassarComLista(ctx, s, lim.podeUltrapassarPara);
}

/** Passar de `participacao` participações fura o limite PREFERIDO (da pessoa ou de uma função em preferência)? */
function acimaDoLimitePreferido(ctx: Contexto, pessoaId: string, participacao: number): boolean {
  const lim = ctx.limitePreferido(pessoaId);
  return (lim !== null && participacao > lim) || ctx.acimaDoLimiteDeFuncaoEmPreferencia(pessoaId, participacao);
}

/** Pessoas que podem ocupar a vaga nesta data, respeitando todas as regras obrigatórias individuais. */
function candidatosDaVaga(e: Entrada, s: Slot): string[] {
  const { ctx, data } = e;
  const permiteUltrapassar = podeUltrapassarNaVaga(ctx, s);
  const saida: string[] = [];
  for (const p of ctx.dados.pessoas) {
    if (s.ehMinistro && e.ministroFixo !== null && p.id !== e.ministroFixo) continue;
    if (!(ctx.aptidoes.get(p.id)?.has(s.funcaoId) ?? false)) continue;
    const situacao = ctx.situacao(p.id, data);
    if (situacao !== "disponivel" && situacao !== "nao_avaliada") continue;
    if (ctx.funcaoProibida(p.id, s.funcaoId)) continue;
    const permitidas = ctx.datasPermitidas(p.id, s.funcaoId);
    if (permitidas && !permitidas.has(data)) continue;
    const limitesDaPessoa = ctx.limitesDaFuncaoDaPessoa(p.id);
    if (limitesDaPessoa.some((l) => l.naoOcupa.has(normalizarNome(s.rotulo)))) continue;
    if (s.ehComposicao && p.sexo === null) continue;
    const outros = e.outros(p.id);
    // Limite por função: obrigatório é teto rígido; em preferência só cede nas vagas permitidas.
    if (limitesDaPessoa.some((l) => outros >= l.maximoPorMes && (l.rigido || !podeUltrapassarComLista(ctx, s, l.podeUltrapassarPara)))) continue;
    const maximo = ctx.limiteMaximo(p.id);
    if (maximo !== null && outros + 1 > maximo) continue;
    const rigido = ctx.limiteRigido(p.id);
    if (rigido !== null && outros + 1 > rigido) continue;
    const preferido = ctx.limitePreferido(p.id);
    if (!permiteUltrapassar && preferido !== null && outros + 1 > preferido) continue;
    saida.push(p.id);
  }
  return saida;
}

/** Quanto a pessoa pesa no equilíbrio: quem tem Vocal 3 não é igualada às demais (peso 0). */
function pesoNoEquilibrio(ctx: Contexto, pessoaId: string, outros: number): number {
  if (!ctx.params.equilibrio) return 0;
  const funcaoSemIgualar = ctx.funcaoIdPorNome.get(normalizarNome(ctx.params.equilibrio.funcaoSemIgualar));
  if (funcaoSemIgualar && ctx.aptidoes.get(pessoaId)?.has(funcaoSemIgualar)) return 0;
  return outros;
}

type Resultado = { atrib: Atribuicao; vetor: number[] };

/** `passos` = 0 só avalia `atual`, sem procurar outra combinação. */
function otimizarData(e: Entrada, atual: Atribuicao | null, passos: number): Resultado {
  const { ctx, slots, data } = e;
  const ehSecundaria = (p: string, funcaoId: string) => !e.ignoraSecundaria && ctx.ehSecundaria(p, funcaoId);
  const { params } = ctx;
  const n = slots.length;
  const sequencia = sequenciaDoCusto(params.ordem);

  // ----- candidatos por vaga, com a poda de dependências -----
  const candidatos: string[][] = slots.map((s) => candidatosDaVaga(e, s));
  for (let mudou = true; mudou;) {
    mudou = false;
    const elegiveis = new Set(candidatos.flat());
    for (const p of [...elegiveis]) {
      const requeridas = ctx.requeridasDe.get(p) ?? [];
      if (requeridas.some((r) => !elegiveis.has(r))) {
        for (let i = 0; i < n; i++) candidatos[i] = candidatos[i].filter((x) => x !== p);
        mudou = true;
      }
    }
  }
  // O ministro definido pelo líder só ocupa a vaga do ministro (e as vagas de uma exceção de acúmulo).
  const vagaDoMinistro = slots.find((s) => s.ehMinistro);
  if (e.ministroFixo !== null && vagaDoMinistro && candidatos[vagaDoMinistro.idx].includes(e.ministroFixo)) {
    for (const s of slots) {
      if (s.ehMinistro || ctx.temExcecaoDeAcumulo(e.ministroFixo, vagaDoMinistro.funcaoId, s.funcaoId)) continue;
      candidatos[s.idx] = candidatos[s.idx].filter((x) => x !== e.ministroFixo);
    }
  }
  const flexibilidade = new Map<string, number>();
  for (const lista of candidatos) for (const p of lista) flexibilidade.set(p, (flexibilidade.get(p) ?? 0) + 1);
  const peso = (p: string) => pesoNoEquilibrio(ctx, p, e.outros(p));
  // A segunda vaga de Áudio não entra na soma do equilíbrio: do contrário deixá-la vazia sempre
  // "equilibraria mais" e ela nunca seria preenchida por quem já tem alguma participação. O limite
  // de participações (termo anterior) continua barrando quem passaria de duas só por ela, e a
  // ordem dos candidatos (menos participações primeiro) escolhe quem entra.
  const segundaVagaDeAudio = (s: Slot) => s.ehAudio && s.audioIdx > 0;
  for (let i = 0; i < n; i++) {
    const secundaria = (p: string) => Number(ehSecundaria(p, slots[i].funcaoId));
    candidatos[i].sort((a, b) =>
      secundaria(a) - secundaria(b) || peso(a) - peso(b) || (flexibilidade.get(a) ?? 0) - (flexibilidade.get(b) ?? 0) || (ctx.chave(a) < ctx.chave(b) ? -1 : 1));
  }
  const candidatosAudio = new Set(slots.filter((s) => s.ehAudio).flatMap((s) => candidatos[s.idx]));

  // ----- custo de uma atribuição completa -----
  const disponivelNaData = (p: string) => {
    const s = ctx.situacao(p, data);
    return s === "disponivel" || s === "nao_avaliada";
  };

  /** Alguém que tem a função da vaga como principal ficou fora deste culto, podendo ocupá-la? */
  const principalLivre = (p: string, s: Slot, presentes: Map<string, number>) =>
    !ehSecundaria(p, s.funcaoId) && !presentes.has(p) && (ctx.requeridasDe.get(p) ?? []).every((r) => presentes.has(r));

  function termos(atrib: Atribuicao): Termos {
    const porPessoa = new Map<string, number>();
    for (const p of atrib) if (p) porPessoa.set(p, (porPessoa.get(p) ?? 0) + 1);
    let vagasPrincipais = 0;
    let audioPreenchidas = 0;
    let sec = 0;
    let secTarde = 0;
    for (const s of slots) {
      const ocupante = atrib[s.idx];
      if (ocupante !== null && ehSecundaria(ocupante, s.funcaoId)) {
        if (s.principal) sec++;
        else if (candidatos[s.idx].some((p) => principalLivre(p, s, porPessoa))) secTarde++;
      }
      if (s.principalNaoAudio && atrib[s.idx] === null) vagasPrincipais++;
      if (s.ehAudio && atrib[s.idx] !== null) audioPreenchidas++;
    }
    const a = params.audio;
    const audioMin = a ? Math.max(0, a.minimo - audioPreenchidas) : 0;
    const audio2 = a ? Math.max(0, a.desejado - audioPreenchidas) - audioMin : 0;
    let over = 0;
    let acum = 0;
    let bal = 0;
    const naSegundaVagaDeAudio = new Set<string>();
    for (const s of slots) if (segundaVagaDeAudio(s) && atrib[s.idx] !== null) naSegundaVagaDeAudio.add(atrib[s.idx]!);
    for (const [p, qtd] of porPessoa) {
      if (acimaDoLimitePreferido(ctx, p, e.outros(p) + 1)) over++;
      acum += qtd - 1;
      if (!naSegundaVagaDeAudio.has(p)) bal += peso(p);
    }
    let dep = 0;
    if (params.dependenteNoAudio) {
      for (const d of ctx.dados.dependencias) {
        if (porPessoa.has(d.requeridaId) && !porPessoa.has(d.dependenteId) && candidatosAudio.has(d.dependenteId)) dep++;
      }
    }
    let fam = 0;
    if (params.afinidadeFamiliar) {
      for (const g of ctx.dados.grupos) {
        const escalados = g.integrantes.filter((m) => porPessoa.has(m)).length;
        if (escalados === 0) continue;
        fam += g.integrantes.filter((m) => !porPessoa.has(m) && ctx.pessoaPorId.has(m) && disponivelNaData(m)).length;
      }
    }
    return { vagasPrincipais, audioMin, audio2, over, sec, acum, bal, secTarde, dep, fam };
  }

  const dependenciasOk = (atrib: Atribuicao) => {
    const presentes = new Set(atrib.filter((p): p is string => p !== null));
    for (const p of presentes) {
      if ((ctx.requeridasDe.get(p) ?? []).some((r) => !presentes.has(r))) return false;
    }
    return true;
  };

  /** Tira da atribuição quem depende de alguém que ficou de fora (repete até estabilizar). */
  const repararDependencias = (atrib: Atribuicao): Atribuicao => {
    const copia = [...atrib];
    for (let mudou = true; mudou;) {
      mudou = false;
      const presentes = new Set(copia.filter((p): p is string => p !== null));
      for (let i = 0; i < n; i++) {
        const p = copia[i];
        if (p && (ctx.requeridasDe.get(p) ?? []).some((r) => !presentes.has(r))) {
          copia[i] = null;
          mudou = true;
        }
      }
    }
    return copia;
  };

  // ----- ordem das vagas: as mais restritas primeiro; vagas da mesma função ficam juntas -----
  const grupos = new Map<string, Slot[]>();
  for (const s of slots) grupos.set(s.funcaoId, [...(grupos.get(s.funcaoId) ?? []), s]);
  const ordemDasVagas = [...grupos.values()]
    .sort((x, y) => candidatos[x[0].idx].length - candidatos[y[0].idx].length || x[0].idx - y[0].idx)
    .flatMap((g) => g);

  // ----- atribuição inicial (gulosa) e melhor conhecida -----
  const usadas = new Map<string, number[]>();
  const sexoDe = (p: string) => ctx.pessoaPorId.get(p)?.sexo ?? null;

  function opcoesDaVaga(s: Slot, atrib: Atribuicao, fem: number, masc: number): string[] {
    const grupo = grupos.get(s.funcaoId)!;
    const posicao = grupo.indexOf(s);
    // Vagas da mesma função se preenchem em ordem (a segunda só com a primeira preenchida).
    if (posicao > 0 && atrib[grupo[posicao - 1].idx] === null) return [];
    const anterior = posicao > 0 ? atrib[grupo[posicao - 1].idx] : null;
    return candidatos[s.idx].filter((p) => {
      const emUso = usadas.get(p);
      if (emUso) {
        const funcaoJa = slots[emUso[0]].funcaoId;
        const dentroDoLimite = emUso.length < params.umaFuncaoPorCulto.maximoVagas + 1;
        if (!dentroDoLimite || funcaoJa === s.funcaoId || !ctx.temExcecaoDeAcumulo(p, funcaoJa, s.funcaoId)) return false;
      }
      if (s.ehComposicao) {
        const sx = sexoDe(p);
        if (sx === "feminino" && fem + 1 > params.composicao.feminino) return false;
        if (sx === "masculino" && masc + 1 > params.composicao.masculino) return false;
      }
      // Vocal 1 e Vocal 2 são intercambiáveis: sem gerar a mesma dupla nas duas ordens.
      if (s.ehComposicao && !s.ehAudio && anterior && grupo.length > 1 && posicao > 0) {
        if (ctx.chave(p) < ctx.chave(anterior)) return false;
      }
      return true;
    });
  }

  let melhor: Resultado | null = null;
  if (atual) {
    const base = repararDependencias(atual);
    melhor = { atrib: base, vetor: montarVetor(termos(base), sequencia) };
    if (passos === 0) return melhor;
  }

  // Descida gulosa: dá a primeira solução válida (e o limite para podar a busca completa).
  {
    const atrib: Atribuicao = new Array(n).fill(null);
    let fem = 0;
    let masc = 0;
    for (const s of ordemDasVagas) {
      const opcoes = opcoesDaVaga(s, atrib, fem, masc);
      if (opcoes.length === 0) continue;
      const p = opcoes[0];
      atrib[s.idx] = p;
      usadas.set(p, [...(usadas.get(p) ?? []), s.idx]);
      if (s.ehComposicao) {
        if (sexoDe(p) === "feminino") fem++;
        else masc++;
      }
    }
    usadas.clear();
    const reparada = repararDependencias(atrib);
    const vetor = montarVetor(termos(reparada), sequencia);
    if (!melhor || comparar(vetor, melhor.vetor) < 0) melhor = { atrib: reparada, vetor };
  }

  // ----- busca em profundidade com poda por custo parcial e corte por passos -----
  let gastos = 0;
  const atribuicao: Atribuicao = new Array(n).fill(null);
  const corpo = (k: number, fem: number, masc: number, vazias: number, over: number, sec: number, acum: number, bal: number) => {
    if (gastos++ > passos) return;
    if (melhor && parcialMaiorQueMelhor(sequencia, melhor.vetor, vazias, over, sec, acum, bal)) return;
    if (k === n) {
      if (!dependenciasOk(atribuicao)) return;
      const vetor = montarVetor(termos(atribuicao), sequencia);
      if (!melhor || comparar(vetor, melhor.vetor) < 0) melhor = { atrib: [...atribuicao], vetor };
      return;
    }
    const s = ordemDasVagas[k];
    for (const p of opcoesDaVaga(s, atribuicao, fem, masc)) {
      const jaUsada = usadas.has(p);
      atribuicao[s.idx] = p;
      if (jaUsada) usadas.get(p)!.push(s.idx);
      else usadas.set(p, [s.idx]);
      corpo(
        k + 1,
        fem + (s.ehComposicao && sexoDe(p) === "feminino" ? 1 : 0),
        masc + (s.ehComposicao && sexoDe(p) === "masculino" ? 1 : 0),
        vazias,
        over + (!jaUsada && acimaDoLimitePreferido(ctx, p, e.outros(p) + 1) ? 1 : 0),
        sec + (s.principal && ehSecundaria(p, s.funcaoId) ? 1 : 0),
        acum + (jaUsada ? 1 : 0),
        bal + (jaUsada || segundaVagaDeAudio(s) ? 0 : peso(p)),
      );
      const restante = usadas.get(p)!;
      restante.pop();
      if (restante.length === 0) usadas.delete(p);
      atribuicao[s.idx] = null;
      if (gastos > passos) return;
    }
    // Deixar a vaga em aberto é sempre a última alternativa.
    corpo(k + 1, fem, masc, vazias + (s.principalNaoAudio ? 1 : 0), over, sec, acum, bal);
  };
  corpo(0, 0, 0, 0, 0, 0, 0, 0);
  if (e.contador) e.contador.passos += Math.min(gastos, passos);

  return melhor!;
}

// ===== Análise de vagas em aberto (limitações) =====

function causaDaVaga(e: Entrada, s: Slot, atrib: Atribuicao): CausaDaVaga {
  const { ctx, data, slots } = e;
  const { params } = ctx;
  if (s.ehMinistro && e.ministroFixo !== null) {
    const nome = ctx.nome(e.ministroFixo);
    const situacao = ctx.situacao(e.ministroFixo, data);
    const motivo = situacao === "indisponivel" ? "marcou indisponível nesta data"
      : situacao === "sem_resposta" ? "não marcou disponibilidade nesta data"
      : !(ctx.aptidoes.get(e.ministroFixo)?.has(s.funcaoId)) ? "não tem aptidão para ministrar"
      : ctx.funcaoProibida(e.ministroFixo, s.funcaoId) || (ctx.datasPermitidas(e.ministroFixo, s.funcaoId) && !ctx.datasPermitidas(e.ministroFixo, s.funcaoId)!.has(data)) ? "restrição do mês"
      : (ctx.limiteMaximo(e.ministroFixo) !== null && e.outros(e.ministroFixo) + 1 > ctx.limiteMaximo(e.ministroFixo)!) ? "já atingiu o limite máximo de participações"
      : ctx.limitesDaFuncaoDaPessoa(e.ministroFixo).find((l) => l.naoOcupa.has(normalizarNome(s.rotulo))) ? `tem ${ctx.limitesDaFuncaoDaPessoa(e.ministroFixo).find((l) => l.naoOcupa.has(normalizarNome(s.rotulo)))!.funcao} como função e não ocupa esta vaga`
      : "não coube nas regras desta data";
    return { tipo: "ministro_definido", nome, motivo };
  }
  const emOrdem = [...ctx.dados.pessoas].sort((a, b) => (ctx.chave(a.id) < ctx.chave(b.id) ? -1 : 1));
  const aptas = emOrdem.filter((p) => ctx.aptidoes.get(p.id)?.has(s.funcaoId));
  if (aptas.length === 0) return { tipo: "sem_apto" };
  const disponiveis = aptas.filter((p) => {
    const sit = ctx.situacao(p.id, data);
    return sit === "disponivel" || sit === "nao_avaliada";
  });
  if (disponiveis.length === 0) return { tipo: "sem_disponivel" };

  const emUso = new Set(atrib.filter((p): p is string => p !== null));
  const permiteUltrapassar = podeUltrapassarNaVaga(ctx, s);
  const porCodigo = new Map<string, { nomes: string[]; requeridas: string[]; funcao?: string; maximo?: number }>();
  const marcar = (codigo: string, nome: string, requerida?: string, funcao?: string, maximo?: number) => {
    const atual = porCodigo.get(codigo) ?? { nomes: [], requeridas: [] };
    atual.nomes.push(nome);
    if (requerida) atual.requeridas.push(requerida);
    if (funcao !== undefined && atual.funcao === undefined) { atual.funcao = funcao; atual.maximo = maximo; }
    porCodigo.set(codigo, atual);
  };

  for (const p of disponiveis) {
    const outros = e.outros(p.id);
    const limitesDaPessoa = ctx.limitesDaFuncaoDaPessoa(p.id);
    const limiteDaVaga = limitesDaPessoa.find((l) => l.naoOcupa.has(normalizarNome(s.rotulo)));
    const limiteEstourado = limitesDaPessoa.find((l) => outros >= l.maximoPorMes && (l.rigido || !podeUltrapassarComLista(ctx, s, l.podeUltrapassarPara)));
    if (ctx.funcaoProibida(p.id, s.funcaoId) || (ctx.datasPermitidas(p.id, s.funcaoId) && !ctx.datasPermitidas(p.id, s.funcaoId)!.has(data))) {
      marcar("restricao_mes", p.nome);
    } else if (limiteDaVaga) {
      marcar("vocal3_vaga", p.nome, undefined, limiteDaVaga.funcao);
    } else if (s.ehComposicao && p.sexo === null) {
      marcar("sem_sexo", p.nome);
    } else if (limiteEstourado) {
      marcar("vocal3_limite", p.nome, undefined, limiteEstourado.funcao, limiteEstourado.maximoPorMes);
    } else if (ctx.limiteMaximo(p.id) !== null && outros + 1 > ctx.limiteMaximo(p.id)!) {
      marcar("limite_maximo", p.nome);
    } else if (ctx.limiteRigido(p.id) !== null && outros + 1 > ctx.limiteRigido(p.id)!) {
      marcar("limite_preferido", p.nome);
    } else if (!permiteUltrapassar && ctx.limitePreferido(p.id) !== null && outros + 1 > ctx.limitePreferido(p.id)!) {
      marcar("limite_preferido", p.nome);
    } else if ((ctx.requeridasDe.get(p.id) ?? []).some((r) => !emUso.has(r))) {
      const faltando = (ctx.requeridasDe.get(p.id) ?? []).filter((r) => !emUso.has(r));
      marcar("dependencia", p.nome, ...faltando.map((r) => ctx.nome(r)));
    } else if (emUso.has(p.id)) {
      marcar("ocupada", p.nome);
    } else {
      marcar("outro", p.nome);
    }
  }

  // Vaga da composição vocal: se o trio ainda precisa de um sexo que ninguém pôde dar, é isso que
  // explica a vaga em aberto (mesmo que as pessoas disponíveis estejam ocupadas no próprio trio).
  let faltaSexo: "masculino" | "feminino" | null = null;
  if (s.ehComposicao) {
    const sexosDoTrio = slots.filter((x) => x.ehComposicao && atrib[x.idx] !== null)
      .map((x) => ctx.pessoaPorId.get(atrib[x.idx]!)?.sexo);
    if (sexosDoTrio.filter((x) => x === "masculino").length < params.composicao.masculino) faltaSexo = "masculino";
    else if (sexosDoTrio.filter((x) => x === "feminino").length < params.composicao.feminino) faltaSexo = "feminino";
  }

  const ORDEM_DAS_CAUSAS = ["restricao_mes", "vocal3_vaga", "sem_sexo", "vocal3_limite", "limite_maximo",
    "limite_preferido", "dependencia", "ocupada", "outro"];
  const causas: CausaDeBloqueio[] = [];
  if (faltaSexo) causas.push({ codigo: "composicao", faltaSexo });
  for (const codigo of ORDEM_DAS_CAUSAS) {
    const info = porCodigo.get(codigo);
    if (!info) continue;
    if (codigo === "dependencia") causas.push({ codigo: "dependencia", nomes: info.nomes, requeridas: [...new Set(info.requeridas)] });
    else if (codigo === "vocal3_vaga") causas.push({ codigo, nomes: info.nomes, funcao: info.funcao });
    else if (codigo === "vocal3_limite") causas.push({ codigo, nomes: info.nomes, funcao: info.funcao, maximo: info.maximo });
    else causas.push({ codigo: codigo as "restricao_mes", nomes: info.nomes });
  }
  return { tipo: "bloqueadas", quantidade: disponiveis.length, causas };
}

// ===== Ministros do mês =====

/**
 * Quem ministra em cada data, a partir da lista do líder: as pessoas com data definida ministram
 * nela; as que vieram só com o nome se distribuem, uma ministração por pessoa, nas datas que
 * sobram, respeitando disponibilidade e restrições (casamento máximo entre pessoas e datas, com
 * desempate por data e por nome). Sem lista, o mapa fica vazio e o gerador sugere ministros de forma
 * equilibrada. Quem não pode ministrar na data definida simplesmente deixa a vaga em aberto (a
 * limitação explica); nunca se escala quem não está disponível.
 */
function planejarMinistros(
  ctx: Contexto, slots: Slot[], pedido: Pedido, datasGerar: string[], base: Map<string, number>,
): { mapa: Map<string, string>; trocaveis: string[] } {
  const mapa = new Map<string, string>();
  const vagaMinistro = slots.find((s) => s.ehMinistro);
  if (!vagaMinistro || pedido.ministros.length === 0) return { mapa, trocaveis: [] };

  const ordenadas = [...pedido.ministros].sort((a, b) => (ctx.chave(a.pessoaId) < ctx.chave(b.pessoaId) ? -1 : 1));
  for (const m of ordenadas) {
    if (m.data !== null && datasGerar.includes(m.data) && !mapa.has(m.data)) mapa.set(m.data, m.pessoaId);
  }

  const podeNaData = (pessoaId: string, data: string) =>
    candidatosDaVaga({ ctx, slots, data, outros: (p) => base.get(p) ?? 0, ministroFixo: null }, vagaMinistro).includes(pessoaId);
  const livres = ordenadas.filter((m) => m.data === null).map((m) => m.pessoaId);
  const datasLivres = datasGerar.filter((d) => !mapa.has(d));

  // Casamento por caminhos de aumento (Kuhn): as datas com menos opções primeiro.
  const opcoes = new Map(datasLivres.map((d) => [d, livres.filter((p) => podeNaData(p, d))]));
  const ordemDasDatas = [...datasLivres].sort((a, b) => opcoes.get(a)!.length - opcoes.get(b)!.length || (a < b ? -1 : 1));
  const dono = new Map<string, string>(); // pessoa -> data
  const tentar = (data: string, visitadas: Set<string>): boolean => {
    for (const p of opcoes.get(data)!) {
      if (visitadas.has(p)) continue;
      visitadas.add(p);
      const atual = dono.get(p);
      if (atual === undefined || tentar(atual, visitadas)) {
        dono.set(p, data);
        return true;
      }
    }
    return false;
  };
  for (const d of ordemDasDatas) tentar(d, new Set());
  for (const [pessoa, data] of dono) mapa.set(data, pessoa);
  // Só as datas que o líder deixou o app distribuir (nome sem data) podem trocar de ministro depois.
  return { mapa, trocaveis: [...dono.values()].sort() };
}

type Mes = { atribuicoes: Map<string, Atribuicao>; contagens: Map<string, number>; ministroPorData: Map<string, string> };

/**
 * Monta o mês uma vez, decidindo as datas na `ordem` dada. Com `semente`, a primeira passada não distingue função
 * principal e secundária: é outro ponto de partida, que o refinamento corrige em seguida.
 */
function montarMes(
  ctx: Contexto, slots: Slot[], datasGerar: string[], ordem: string[], semente: boolean, base: Map<string, number>,
  ministros: ReturnType<typeof planejarMinistros>, contador: { passos: number },
): Mes {
  const ministroPorData = new Map(ministros.mapa);
  const datasTrocaveis = ministros.trocaveis;
  const atribuicoes = new Map<string, Atribuicao>();
  const contagens = new Map(base);
  const somar = (atrib: Atribuicao, delta: number) => {
    for (const p of new Set(atrib.filter((x): x is string => x !== null))) {
      contagens.set(p, (contagens.get(p) ?? 0) + delta);
    }
  };
  let ignoraSecundaria = semente;
  const entradaDe = (data: string): Entrada => ({
    ctx, slots, data, outros: (p) => contagens.get(p) ?? 0, ministroFixo: ministroPorData.get(data) ?? null, ignoraSecundaria, contador,
  });

  for (const data of ordem) {
    const r = otimizarData(entradaDe(data), null, PASSOS_PRIMEIRA_RODADA);
    atribuicoes.set(data, r.atrib);
    somar(r.atrib, +1);
  }

  // Refinamento: refaz cada data com as contagens finais das outras.
  const refinar = () => {
    for (let rodada = 0; rodada < RODADAS_DE_REFINAMENTO; rodada++) {
      let melhorou = false;
      for (const data of datasGerar) {
        const atual = atribuicoes.get(data)!;
        somar(atual, -1);
        const entrada = entradaDe(data);
        const r = otimizarData(entrada, atual, PASSOS_REFINAMENTO);
        const mudou = r.atrib.some((p, i) => p !== atual[i]);
        atribuicoes.set(data, r.atrib);
        somar(r.atrib, +1);
        if (mudou) melhorou = true;
      }
      if (!melhorou) break;
    }
  };
  refinar();
  if (semente) {
    ignoraSecundaria = false;
    refinar();
  }

  // Troca de ministros entre datas: a distribuição inicial dos nomes é só uma entre várias possíveis,
  // e trocar dois nomes de data pode evitar participações acima do limite (por exemplo, quando
  // quem ministra também toca e a exceção de acúmulo conta uma só participação). Aceita a troca só
  // se o conjunto das duas datas melhora, na mesma ordem de prioridade das regras.
  const custoDasDatas = (datas: string[]): number[] | null => {
    let soma: number[] | null = null;
    for (const d of datas) {
      const atual = atribuicoes.get(d)!;
      somar(atual, -1);
      const r = otimizarData(entradaDe(d), atual, PASSOS_REFINAMENTO);
      somar(atual, +1);
      soma = soma === null ? [...r.vetor] : soma.map((x, i) => x + r.vetor[i]);
    }
    return soma;
  };
  const vagaDoMinistro = slots.find((s) => s.ehMinistro);
  const podeMinistrar = (pessoaId: string, data: string) =>
    vagaDoMinistro !== undefined &&
    candidatosDaVaga({ ctx, slots, data, outros: (p) => base.get(p) ?? 0, ministroFixo: null }, vagaDoMinistro).includes(pessoaId);
  for (let passada = 0; passada < 3 && datasTrocaveis.length > 1; passada++) {
    let trocou = false;
    for (let i = 0; i < datasTrocaveis.length; i++) {
      for (let j = i + 1; j < datasTrocaveis.length; j++) {
        const [d1, d2] = [datasTrocaveis[i], datasTrocaveis[j]];
        const [m1, m2] = [ministroPorData.get(d1)!, ministroPorData.get(d2)!];
        // Cada nome precisa poder ministrar na data nova (disponibilidade, aptidão e restrições do mês).
        if (!podeMinistrar(m2, d1) || !podeMinistrar(m1, d2)) continue;
        const antes = custoDasDatas([d1, d2])!;
        const guardadas = [atribuicoes.get(d1)!, atribuicoes.get(d2)!];
        ministroPorData.set(d1, m2);
        ministroPorData.set(d2, m1);
        for (const [k, d] of [d1, d2].entries()) {
          somar(guardadas[k], -1);
          const r = otimizarData(entradaDe(d), null, PASSOS_REFINAMENTO);
          atribuicoes.set(d, r.atrib);
          somar(r.atrib, +1);
        }
        const depois = custoDasDatas([d1, d2])!;
        if (comparar(depois, antes) < 0) {
          trocou = true;
          continue;
        }
        // Não melhorou: desfaz a troca
        for (const [k, d] of [d1, d2].entries()) {
          somar(atribuicoes.get(d)!, -1);
          atribuicoes.set(d, guardadas[k]);
          somar(guardadas[k], +1);
        }
        ministroPorData.set(d1, m1);
        ministroPorData.set(d2, m2);
      }
    }
    if (!trocou) break;
    refinar(); // com os novos ministros, as outras vagas podem se reacomodar
  }
  return { atribuicoes, contagens, ministroPorData };
}

/**
 * O custo do mês inteiro, na ordem de prioridade das regras. As datas entram em sequência e cada uma só conta as
 * participações anteriores: a soma dá quantas participações passam do limite (e não quantas datas têm alguém acima dele).
 */
function custoDoMes(ctx: Contexto, slots: Slot[], datasGerar: string[], base: Map<string, number>, mes: Mes): number[] {
  const ate = new Map(base);
  let soma: number[] = [];
  for (const data of datasGerar) {
    const atrib = mes.atribuicoes.get(data)!;
    const { vetor } = otimizarData({ ctx, slots, data, outros: (p) => ate.get(p) ?? 0, ministroFixo: mes.ministroPorData.get(data) ?? null }, atrib, 0);
    soma = vetor.map((x, i) => x + (soma[i] ?? 0));
    for (const p of new Set(atrib)) if (p !== null) ate.set(p, (ate.get(p) ?? 0) + 1);
  }
  return soma;
}

/** Outras ordens das datas: embaralhamento de sequência fixa (sem sorteio), para o resultado ser sempre o mesmo. */
function outraOrdem(datas: string[], tentativa: number): string[] {
  const lista = [...datas];
  let n = tentativa * 7919;
  for (let i = lista.length - 1; i > 0; i--) {
    n = (n * 1_103_515_245 + 12_345) % 2_147_483_648;
    const j = Math.floor((n / 2_147_483_648) * (i + 1));
    [lista[i], lista[j]] = [lista[j], lista[i]];
  }
  return lista;
}

/** Só para os testes: com `tentativas: 1` o mês é montado uma vez, como antes da 037. */
export type LimitesDaBusca = { tentativas?: number; passos?: number };

/** Monta o mês várias vezes e devolve o melhor; empate fica com a primeira tentativa. */
function melhorMes(
  ctx: Contexto, slots: Slot[], datasGerar: string[], ordemDeEscassez: string[], base: Map<string, number>, ministros: ReturnType<typeof planejarMinistros>,
  limites: LimitesDaBusca,
): Mes {
  const contador = { passos: 0 };
  const tentar = (ordem: string[], semente: boolean) => {
    const mes = montarMes(ctx, slots, datasGerar, ordem, semente, base, ministros, contador);
    return { mes, custo: custoDoMes(ctx, slots, datasGerar, base, mes) };
  };
  let melhor = tentar(ordemDeEscassez, false);
  // Com uma data só não há ordem a variar: a busca da data já olha todas as combinações.
  const tentativas = datasGerar.length > 1 ? limites.tentativas ?? TENTATIVAS : 1;
  for (let t = 1; t < tentativas && contador.passos < (limites.passos ?? PASSOS_DO_MES); t++) {
    const outra = tentar(t === 1 ? ordemDeEscassez : outraOrdem(ordemDeEscassez, t), t % 2 === 1);
    if (comparar(outra.custo, melhor.custo) < 0) melhor = outra;
  }
  if (limites.tentativas !== 1) for (const atrib of melhor.mes.atribuicoes.values()) subirParaAPrimeiraVaga(slots, atrib);
  return melhor.mes;
}

/** Quem ficou sozinho no Áudio aparece no Áudio 1: nunca a segunda vaga preenchida com a primeira vazia. */
function subirParaAPrimeiraVaga(slots: Slot[], atrib: Atribuicao): void {
  const audios = slots.filter((s) => s.ehAudio);
  const pessoas = audios.map((s) => atrib[s.idx]).filter((p) => p !== null);
  audios.forEach((s, i) => { atrib[s.idx] = pessoas[i] ?? null; });
}

// ===== Função principal =====

export function gerar(dados: DadosLouvor, pedido: Pedido, limites: LimitesDaBusca = {}): ResultadoGeracao {
  const ctx = criarContexto(dados);
  const slots = prepararVagas(ctx);
  const datasDoPedido = datasOrdenadas(pedido.datas);
  const puladas = datasDoPedido.filter((d) => dados.escalas.some((e) => e.data === d && e.situacao === "publicada"));
  const datasGerar = datasDoPedido.filter((d) => !puladas.includes(d));

  // Participações que já existem no mês e continuam valendo: tudo, menos os rascunhos das datas
  // pedidas (serão substituídos). Escala cancelada nem vem no retrato.
  const base = new Map<string, number>();
  for (const e of dados.escalas) {
    if (datasDoPedido.includes(e.data) && e.situacao === "rascunho") continue;
    for (const p of new Set(e.vagas.map((v) => v.pessoaId).filter((x): x is string => x !== null))) {
      base.set(p, (base.get(p) ?? 0) + 1);
    }
  }

  // Datas mais escassas primeiro (menos pessoas disponíveis), desempate pela data.
  const escassez = (data: string) =>
    dados.pessoas.filter((p) => {
      const s = ctx.situacao(p.id, data);
      return s === "disponivel" || s === "nao_avaliada";
    }).length;
  const ordemDeEscassez = [...datasGerar].sort((a, b) => escassez(a) - escassez(b) || (a < b ? -1 : 1));
  const { atribuicoes, contagens, ministroPorData } = melhorMes(
    ctx, slots, datasGerar, ordemDeEscassez, base, planejarMinistros(ctx, slots, pedido, datasGerar, base), limites);
  const somar = (atrib: Atribuicao, delta: number) => {
    for (const p of new Set(atrib)) if (p !== null) contagens.set(p, (contagens.get(p) ?? 0) + delta);
  };
  const entradaDe = (data: string): Entrada => ({
    ctx, slots, data, outros: (p) => contagens.get(p) ?? 0, ministroFixo: ministroPorData.get(data) ?? null,
  });

  // ----- montar o resultado -----
  const escalas: EscalaGerada[] = datasGerar.map((data) => ({
    data,
    vagas: slots.map((s) => ({ funcaoId: s.funcaoId, rotulo: s.rotulo, pessoaId: atribuicoes.get(data)![s.idx] })),
  }));

  const limitacoes: Limitacao[] = [];
  for (const data of datasGerar) {
    const atrib = atribuicoes.get(data)!;
    somar(atrib, -1);
    const entrada = entradaDe(data);
    const audioPreenchidas = slots.filter((s) => s.ehAudio && atrib[s.idx] !== null).length;
    let vocaisFaltando = 0;
    for (const s of slots) {
      if (atrib[s.idx] !== null || s.opcional) continue;
      if (s.ehComposicao) vocaisFaltando++;
      const causa = causaDaVaga(entrada, s, atrib);
      limitacoes.push({
        data, vaga: s.rotulo, regra: null, codigo: "vaga_em_aberto", motivo: motivoDaVaga(causa),
        gravidade: s.ehAudio && audioPreenchidas === 0 ? "decisao_do_lider" : "limitacao",
      });
    }
    if (vocaisFaltando > 0) {
      const sexos = slots.filter((s) => s.ehComposicao && atrib[s.idx] !== null).map((s) => ctx.pessoaPorId.get(atrib[s.idx]!)?.sexo);
      const f = sexos.filter((x) => x === "feminino").length;
      const m = sexos.filter((x) => x === "masculino").length;
      limitacoes.push({
        data, vaga: null, regra: "composicao_vocal", codigo: "composicao_nao_formada",
        motivo: motivoComposicaoNaoFormada(Math.max(0, ctx.params.composicao.masculino - m), Math.max(0, ctx.params.composicao.feminino - f)),
        gravidade: "limitacao",
      });
    }
    somar(atrib, +1);
  }

  // Ministro da lista que só veio com o nome e não coube em nenhuma data: avisa o líder.
  const alocados = new Set(ministroPorData.values());
  for (const m of pedido.ministros) {
    if (m.data === null && !alocados.has(m.pessoaId) && datasGerar.length > 0) {
      limitacoes.push({
        data: datasGerar[0], vaga: null, regra: "ministros_do_mes", codigo: "ministro_sem_data",
        motivo: `${ctx.nome(m.pessoaId)} não pôde ser distribuída(o) como ministro: nenhuma das datas escolhidas serve (disponibilidade ou restrições do mês)`,
        gravidade: "limitacao",
      });
    }
  }
  limitacoes.sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : 0));

  // As preferências que cederam saem do mesmo verificador usado na conferência e no relatório, sobre
  // as escalas que ficariam no mês (as existentes, sem os rascunhos substituídos, mais as geradas).
  const existentes = dados.escalas.filter((e) => !(datasDoPedido.includes(e.data) && e.situacao === "rascunho"));
  const geradas = escalas.map((e) => ({ id: `gerada-${e.data}`, data: e.data, situacao: "rascunho" as const, vagas: e.vagas }));
  const flexibilizacoes = verificar({ ...dados, escalas: [...existentes, ...geradas] }).flexibilizacoes
    .filter((f) => f.data !== null && datasGerar.includes(f.data));

  return {
    escalas, limitacoes, flexibilizacoes,
    resumo: {
      escalas: escalas.length,
      vagasEmAberto: escalas.reduce((t, e) => t + e.vagas.filter((v) => v.pessoaId === null).length, 0),
      limitacoes: limitacoes.length,
      datasPuladas: puladas,
    },
  };
}
