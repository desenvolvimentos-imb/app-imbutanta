// O mês do Louvor numa tela só (037): as linhas da tabela, a situação de cada culto e, para quem gere, o que falta resolver e quantas vezes cada
// pessoa serve. Regras PURAS de tela: o que chega aqui já foi decidido pelo banco (`escalas_do_mes`) e pelo motor (`verificar`, `candidatos`).
import { fraseDaComposicao, vezesNoMes } from "./alertas-edicao";
import { quemPodeEntrar } from "./candidatos";
import { montarConferencia } from "./conferencia";
import { criarContexto, type Contexto } from "./contexto";
import { dataCurta } from "./mes";
import { MODELO_LOUVOR, normalizarNome } from "./modelo-escala";
import { listarNomes } from "./textos";
import type { DadosLouvor, EscalaDoMes, VagaEscala } from "./tipos";

export type VagaNaTela = {
  id: string; funcao_id: string; funcao: string; rotulo: string; pessoa_id: string | null; pessoa: string | null; recusou: boolean;
};
export type EscalaNaTela = {
  id: string; evento: string; data: string; horario: string; situacao: "rascunho" | "publicada"; de_culto: boolean;
  ocorrencia_id: string | null; culto_cancelado: boolean; /** Pode abrir a folha do culto. */ ve_folha: boolean; vagas: VagaNaTela[];
  /** Só com culto na agenda e em ministério que cuida das músicas. */
  musicas: { quantas: number; edito: boolean } | null;
};
export type MesDoMinisterio = {
  /** O ministério monta escalas por regras? (é o que troca a lista de cultos pela tabela do mês) */
  tem_geracao: boolean;
  escalas: EscalaNaTela[];
  cultos_sem_escala: { ocorrencia_id: string; titulo: string; data: string; tem_horario: boolean }[];
};

/** Na ordem em que se olha a escala: quem canta, quem toca, quem cuida do som. */
const ORDEM_DAS_LINHAS = ["Ministro de Louvor", "Vocal 1", "Vocal 2", "Vocal 3", "Teclado", "Bateria", "Baixo", "Violão", "Guitarra", "Áudio 1", "Áudio 2"];
const NOME_CURTO: Record<string, string> = { "Ministro de Louvor": "Ministro" };
/** Vagas que podem ficar vazias sem fazer falta. */
const OPCIONAIS = new Set(MODELO_LOUVOR.filter((v) => !v.principal && v.funcao !== "Áudio").map((v) => normalizarNome(v.rotulo)));

export type LinhaDaTabela = {
  nome: string;
  opcional: boolean;
  /** Uma posição por escala, na ordem recebida; `null` = a escala não tem esta vaga. */
  vagas: (VagaNaTela | null)[];
};

const rotuloDa = (v: { rotulo: string; funcao: string }) => v.rotulo || v.funcao;

export function linhasDaTabela(escalas: EscalaNaTela[]): LinhaDaTabela[] {
  const nomes = new Map<string, string>();
  const naEscala = escalas.map((e) => {
    const vagas = new Map<string, VagaNaTela>();
    for (const v of e.vagas) {
      // Duas vagas com o mesmo nome na mesma escala: a segunda ganha a própria linha ("Violão 2").
      let nome = rotuloDa(v);
      for (let n = 2; vagas.has(normalizarNome(nome)); n++) nome = `${rotuloDa(v)} ${n}`;
      vagas.set(normalizarNome(nome), v);
      if (!nomes.has(normalizarNome(nome))) nomes.set(normalizarNome(nome), nome);
    }
    return vagas;
  });
  const doModelo = ORDEM_DAS_LINHAS.filter((n) => nomes.has(normalizarNome(n)));
  const outras = [...nomes].filter(([k]) => !doModelo.some((n) => normalizarNome(n) === k)).map(([, n]) => n).sort((a, b) => a.localeCompare(b, "pt-BR"));
  return [...doModelo, ...outras].map((nome) => ({
    nome: NOME_CURTO[nome] ?? nome, opcional: OPCIONAIS.has(normalizarNome(nome)),
    vagas: naEscala.map((m) => m.get(normalizarNome(nome)) ?? null),
  }));
}

/** A vaga pede alguém? (vazia e não opcional, ou com quem recusou) */
export const faltaAlguem = (v: VagaNaTela) => v.recusou || (v.pessoa_id === null && !OPCIONAIS.has(normalizarNome(rotuloDa(v))));

/** "Completa", "Falta 1 no áudio", "Faltam 2". */
export function situacaoDoCulto(escala: EscalaNaTela): { texto: string; tom: "sucesso" | "atencao" } {
  const faltam = escala.vagas.filter(faltaAlguem);
  if (faltam.length === 0) return { texto: "Completa", tom: "sucesso" };
  if (faltam.length > 1) return { texto: `Faltam ${faltam.length}`, tom: "atencao" };
  const [v] = faltam;
  return { texto: normalizarNome(v.funcao) === "audio" ? "Falta 1 no áudio" : `Falta: ${rotuloDa(v).toLowerCase()}`, tom: "atencao" };
}

// ===== Para quem gere =====

/** "07/02", "07 e 14/02", "07, 14 e 21/02" (todas do mesmo mês). */
export function datasJuntas(datas: string[]): string {
  const unicas = [...new Set(datas)].sort();
  const dias = unicas.map((d) => d.slice(8));
  if (dias.length <= 1) return unicas.map(dataCurta).join("");
  return `${dias.slice(0, -1).join(", ")} e ${dataCurta(unicas[unicas.length - 1])}`;
}

export type ItemAResolver = { quando: string; onde: string; texto: string };

const COMO_SE_DIZ: Record<string, string> = {
  audio: "que cuida do som", "ministro de louvor": "que ministra", vocal: "que canta", "vocal 3": "do Vocal 3",
};

function porQueEstaVazia(ctx: Contexto, dados: DadosLouvor, escala: EscalaDoMes, vaga: VagaEscala): string {
  const funcao = normalizarNome(ctx.funcaoNomePorId.get(vaga.funcaoId) ?? "");
  const quem = COMO_SE_DIZ[funcao] ?? "que toca";
  const { podem, naoPodem } = quemPodeEntrar(dados, { escalaId: escala.id, vagaId: vaga.id ?? null, funcaoId: vaga.funcaoId, rotulo: vaga.rotulo, pessoaId: null });
  if (podem.length > 0) {
    // Vaga esvaziada à mão: há quem entre sem passar do limite.
    const semPassar = podem.filter((p) => !p.passaDoLimite).map((p) => p.nome);
    if (semPassar.length > 0) return `${listarNomes(semPassar.slice(0, 3))} ${semPassar.length === 1 ? "pode" : "podem"} entrar.`;
    return podem.length === 1 ? `só ${podem[0].nome} pode, e ${seriaAVez(podem[0].vezes)}.` : `${listarNomes(podem.map((p) => p.nome))} podem, mas passariam do limite do mês.`;
  }
  if (naoPodem.length === 0) return "ninguém da equipe tem esta função.";
  const disponiveis = naoPodem.filter((p) => p.codigo !== "indisponivel" && p.codigo !== "sem_resposta");
  if (disponiveis.length === 0) return `ninguém ${quem} está disponível.`;
  if (disponiveis.length === 1) return `${disponiveis[0].nome} está disponível, mas ${disponiveis[0].motivo}.`;
  const [primeiro] = disponiveis;
  if (disponiveis.every((p) => p.codigo === primeiro.codigo)) {
    if (primeiro.codigo === "ocupada") return `quem está disponível já serve em outra função neste culto (${listarNomes(disponiveis.map((p) => p.nome))}).`;
  }
  const barradas = disponiveis.filter((p) => p.codigo === "composicao");
  if (barradas.length > 0 && disponiveis.every((p) => p.codigo === "composicao" || p.codigo === "ocupada")) {
    const falta = barradas.some((p) => ctx.pessoaPorId.get(p.pessoaId)?.sexo === "masculino") ? "uma mulher" : "um homem";
    return `falta ${falta} disponível para o culto ter ${fraseDaComposicao(ctx.params.composicao)}.`;
  }
  return `quem está disponível não pode: ${disponiveis.slice(0, 3).map((p) => `${p.nome} ${p.motivo}`).join("; ")}.`;
}

const seriaAVez = (n: number) => `seria a ${n}ª vez no mês`;

/** O que o líder ainda precisa olhar no mês, uma linha por assunto; as mesmas falta e razão em datas diferentes viram uma linha só. */
export function paraResolver(dados: DadosLouvor, tela: MesDoMinisterio): ItemAResolver[] {
  const ctx = criarContexto(dados);
  const conferencia = montarConferencia(dados);
  const itens: { data: string; onde: string; texto: string }[] = [];

  for (const v of conferencia.violacoes) {
    // A composição incompleta já aparece como vaga vazia.
    if (v.excecaoDoLider || v.violacao.dados.motivo === "composicao_incompleta") continue;
    itens.push({ data: v.violacao.data, onde: "", texto: v.texto });
  }
  for (const e of tela.escalas) {
    if (!e.de_culto) continue;
    for (const v of e.vagas) if (v.recusou) itens.push({ data: e.data, onde: rotuloDa(v), texto: `${v.pessoa} avisou que não vai poder.` });
  }
  const funcaoAudio = ctx.params.audio ? normalizarNome(ctx.params.audio.funcao) : null;
  const ehAudio = (v: VagaEscala) => funcaoAudio !== null && normalizarNome(ctx.funcaoNomePorId.get(v.funcaoId) ?? "") === funcaoAudio;
  for (const e of dados.escalas) {
    const audio = e.vagas.filter(ehAudio);
    const noAudio = audio.filter((v) => v.pessoaId !== null).length;
    for (const v of e.vagas) {
      const nome = v.rotulo || (ctx.funcaoNomePorId.get(v.funcaoId) ?? "");
      if (v.pessoaId !== null || ehAudio(v) || OPCIONAIS.has(normalizarNome(nome))) continue;
      itens.push({ data: e.data, onde: NOME_CURTO[nome] ?? nome, texto: porQueEstaVazia(ctx, dados, e, v) });
    }
    if (audio.length > 0 && noAudio === 0) itens.push({ data: e.data, onde: "Áudio", texto: porQueEstaVazia(ctx, dados, e, audio[0]) });
    else if (noAudio < audio.length && noAudio < (ctx.params.audio?.desejado ?? 0)) {
      itens.push({ data: e.data, onde: "Áudio", texto: noAudio === 1 ? "só uma pessoa." : `só ${noAudio} pessoas.` });
    }
  }
  for (const c of tela.cultos_sem_escala) {
    itens.push({ data: c.data, onde: "", texto: c.tem_horario ? "culto da agenda ainda sem escala." : "culto da agenda sem horário e sem escala." });
  }

  const porAssunto = new Map<string, { datas: string[]; onde: string; texto: string }>();
  for (const i of itens) {
    const k = `${i.onde}|${i.texto}`;
    const igual = porAssunto.get(k);
    if (igual) igual.datas.push(i.data);
    else porAssunto.set(k, { datas: [i.data], onde: i.onde, texto: i.texto });
  }
  return [...porAssunto.values()]
    .sort((a, b) => a.datas.sort()[0].localeCompare(b.datas.sort()[0]))
    .map((i) => ({
      quando: datasJuntas(i.datas), onde: i.onde,
      texto: i.onde === "Áudio" && i.datas.length > 1 && i.texto.startsWith("só ") ? i.texto.replace(".", " em cada culto.") : i.texto,
    }));
}

export type ParticipacaoNoMes = { pessoaId: string; nome: string; vezes: number; explicacao: string | null };

/** Quantas vezes cada pessoa serve no mês, de quem mais serve para quem menos serve, com a razão quando passa do limite. */
export function participacoesNoMes(dados: DadosLouvor): ParticipacaoNoMes[] {
  const ctx = criarContexto(dados);
  const vezes = vezesNoMes(dados);
  return [...dados.pessoas]
    .map((p) => {
      const n = vezes.get(p.id) ?? 0;
      const limite = ctx.limitePreferido(p.id);
      return { pessoaId: p.id, nome: p.nome, vezes: n, explicacao: limite !== null && n > limite ? porQuePassou(ctx, dados, p.id, n - limite) : null };
    })
    .sort((a, b) => b.vezes - a.vezes || (ctx.chave(a.pessoaId) < ctx.chave(b.pessoaId) ? -1 : 1));
}

function porQuePassou(ctx: Contexto, dados: DadosLouvor, pessoaId: string, aMais: number): string {
  const inicio = aMais === 1 ? "Uma vez a mais" : `${aMais} vezes a mais`;
  const sozinha: string[] = [];
  for (const e of dados.escalas) {
    const dela = e.vagas.filter((v) => v.pessoaId === pessoaId);
    if (dela.length === 0) continue;
    const outros = dela.map((v) => quemPodeEntrar(dados, { escalaId: e.id, vagaId: v.id ?? null, funcaoId: v.funcaoId, rotulo: v.rotulo, pessoaId })
      .podem.filter((p) => !p.passaDoLimite && p.avisos.length === 0));
    const semOutro = dela.findIndex((_, i) => outros[i].length === 0);
    if (semOutro === -1) {
      const nomes = [...new Set(outros.flat().map((p) => p.nome))].sort((a, b) => a.localeCompare(b, "pt-BR"));
      return `${inicio}: em ${dataCurta(e.data)}, ${listarNomes(nomes)} ${nomes.length === 1 ? "poderia" : "poderiam"} servir no lugar.`;
    }
    const v = dela[semOutro];
    sozinha.push(`${(v.rotulo || (ctx.funcaoNomePorId.get(v.funcaoId) ?? "")).toLowerCase()} em ${dataCurta(e.data)}`);
  }
  return `${inicio}: não há outra pessoa para ${sozinha.slice(-1)[0]}.`;
}

/** A consulta de onde o mês é montado: a pedida ou, sem pedido, a que tem mais datas no mês (empate: a mais nova). */
export function consultaDoMes(dados: DadosLouvor, pedida?: string): { id: string; datas: string[]; responderam: number; total: number } | null {
  const comDatas = dados.consultas.filter((c) => c.datas.length > 0);
  const consulta = comDatas.find((c) => c.id === pedida)
    ?? comDatas.reduce<(typeof comDatas)[number] | null>((m, c) => (m === null || c.datas.length >= m.datas.length ? c : m), null);
  if (!consulta) return null;
  const quem = new Set(consulta.datas.flatMap((d) => Object.keys(d.respostas)));
  return { id: consulta.id, datas: consulta.datas.map((d) => d.data).sort(), responderam: dados.pessoas.filter((p) => quem.has(p.id)).length, total: dados.pessoas.length };
}
