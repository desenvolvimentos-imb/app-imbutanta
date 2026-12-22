"use server";
// Server Actions da Agenda (feature 024). A regra de verdade está nas funções SQL (quem pode, escopo, limites, versão); aqui se confere a FORMA
// (com `validacao.ts`, as mesmas mensagens do formulário), se repassa e se traduz o erro. Em erro, o estado devolve TUDO o que foi digitado
// (`valores`): a pessoa nunca perde o texto. Em sucesso, redireciona para a tela que mostra o resultado.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { EstadoEvento, ResultadoDePresenca, ResultadoDeReacao } from "@/lib/agenda/estado";
import { codigoDoErro, mensagemDoErro } from "@/lib/agenda/erros";
import { temErros, validarEvento, type CamposDoEvento } from "@/lib/agenda/validacao";
import { criarClienteServidor } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const texto = (f: FormData, nome: string) => String(f.get(nome) ?? "");
const marcado = (f: FormData, nome: string) => f.get(nome) === "on" || f.get(nome) === "true";

function atualizarTelas() {
  revalidatePath("/agenda");
  revalidatePath("/agenda/gerenciar");
  revalidatePath("/agenda/[ocorrenciaId]", "page");
  revalidatePath("/cultos/[ocorrenciaId]", "page");
  revalidatePath("/inicio");
}

function lerCampos(f: FormData): CamposDoEvento {
  return {
    titulo: texto(f, "titulo"),
    tipo: texto(f, "tipo"),
    data: texto(f, "data"),
    horaInicio: texto(f, "hora_inicio"),
    horaFim: texto(f, "hora_fim"),
    diaInteiro: marcado(f, "dia_inteiro"),
    local: texto(f, "local"),
    link: texto(f, "link"),
    descricao: texto(f, "descricao"),
    repeticao: texto(f, "repeticao") || "nao_repete",
    repeteAte: texto(f, "repete_ate"),
  };
}

/** Tudo o que foi digitado, para devolver ao formulário em caso de erro. */
function valoresDe(f: FormData): Record<string, string> {
  const v: Record<string, string> = {};
  for (const [k, val] of f.entries()) if (typeof val === "string") v[k] = val;
  return v;
}

const nulo = (s: string) => (s.trim() === "" ? null : s.trim());

export async function criarEvento(_anterior: EstadoEvento, f: FormData): Promise<EstadoEvento> {
  const valores = valoresDe(f);
  const campos = lerCampos(f);
  const erros = validarEvento(campos);
  const ministerio = texto(f, "ministerio");
  const errosDeCampo: Record<string, string> = Object.fromEntries(Object.entries(erros).filter(([, v]) => v)) as Record<string, string>;
  if (!ministerio) errosDeCampo.ministerio = "Escolha o ministério ou \"Igreja toda\".";
  else if (ministerio !== "igreja" && !UUID.test(ministerio)) errosDeCampo.ministerio = "Escolha o ministério ou \"Igreja toda\".";
  if (temErros(erros) || errosDeCampo.ministerio) return { erro: "Confira os campos marcados.", erros: errosDeCampo, valores };

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("criar_evento", {
    p_ministerio: ministerio === "igreja" ? null : ministerio,
    p_titulo: campos.titulo.trim(),
    p_tipo: campos.tipo,
    p_data: campos.data,
    p_hora_inicio: campos.diaInteiro ? null : campos.horaInicio,
    p_hora_fim: campos.diaInteiro ? null : nulo(campos.horaFim),
    p_dia_inteiro: campos.diaInteiro,
    p_local: nulo(campos.local),
    p_link: nulo(campos.link),
    p_descricao: nulo(campos.descricao),
    p_so_lideranca: marcado(f, "so_lideranca"),
    p_permite_reacoes: marcado(f, "permite_reacoes"),
    p_pede_presenca: marcado(f, "pede_presenca"),
    p_repeticao: campos.repeticao,
    p_repete_ate: campos.repeticao === "nao_repete" ? null : campos.repeteAte,
    p_avisar: marcado(f, "avisar"),
  });
  if (error) {
    console.error("[agenda] falha ao criar evento", error.message);
    return { erro: mensagemDoErro(error.message), valores };
  }
  atualizarTelas();
  const linha = (data as { ocorrencia_id: string }[] | null)?.[0];
  redirect(linha ? `/agenda/${linha.ocorrencia_id}?alerta=criado` : "/agenda/gerenciar");
}

export async function editarEvento(_anterior: EstadoEvento, f: FormData): Promise<EstadoEvento> {
  const valores = valoresDe(f);
  const evento = texto(f, "evento");
  const versao = Number(texto(f, "versao"));
  const escopo = texto(f, "escopo") === "esta" ? "esta" : "todas";
  const ocorrencia = texto(f, "ocorrencia");
  if (!UUID.test(evento) || !Number.isInteger(versao) || (escopo === "esta" && !UUID.test(ocorrencia))) {
    return { erro: mensagemDoErro("dados_invalidos"), valores };
  }
  const campos = lerCampos(f);
  const erros = validarEvento(campos);
  if (temErros(erros)) return { erro: "Confira os campos marcados.", erros: erros as Record<string, string>, valores };

  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("editar_evento", {
    p_evento: evento,
    p_versao: versao,
    p_escopo: escopo,
    p_ocorrencia: escopo === "esta" ? ocorrencia : null,
    p_titulo: campos.titulo.trim(),
    p_tipo: campos.tipo,
    p_data: campos.data,
    p_hora_inicio: campos.diaInteiro ? null : campos.horaInicio,
    p_hora_fim: campos.diaInteiro ? null : nulo(campos.horaFim),
    p_dia_inteiro: campos.diaInteiro,
    p_local: nulo(campos.local),
    p_link: nulo(campos.link),
    p_descricao: nulo(campos.descricao),
    p_so_lideranca: marcado(f, "so_lideranca"),
    p_permite_reacoes: marcado(f, "permite_reacoes"),
    p_pede_presenca: marcado(f, "pede_presenca"),
    p_repete_ate: campos.repeticao === "nao_repete" || !campos.repeteAte ? null : campos.repeteAte,
    p_avisar: marcado(f, "avisar"),
  });
  if (error) {
    if (codigoDoErro(error.message) === "conflito_versao") {
      const { data } = await supabase.from("agenda_leitura").select("versao").eq("evento_id", evento).limit(1).maybeSingle();
      return { erro: mensagemDoErro(error.message), valores, versaoAtual: (data as { versao: number } | null)?.versao };
    }
    console.error("[agenda] falha ao editar evento", error.message);
    return { erro: mensagemDoErro(error.message), valores };
  }
  atualizarTelas();
  redirect(`/agenda/${UUID.test(ocorrencia) ? ocorrencia : texto(f, "voltar")}?alerta=editado`);
}

/** Cancela (ou desfaz o cancelamento de) uma ocorrência ou de todas. */
export async function cancelarOcorrencias(_anterior: EstadoEvento, f: FormData): Promise<EstadoEvento> {
  const evento = texto(f, "evento");
  const ocorrencia = texto(f, "ocorrencia");
  const versao = Number(texto(f, "versao"));
  const escopo = texto(f, "escopo") === "esta" ? "esta" : "todas";
  const cancelar = texto(f, "cancelar") !== "nao";
  if (!UUID.test(evento) || !Number.isInteger(versao) || !UUID.test(ocorrencia)) return { erro: mensagemDoErro("dados_invalidos") };
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("cancelar_ocorrencias", {
    p_evento: evento,
    p_versao: versao,
    p_escopo: escopo,
    p_ocorrencia: escopo === "esta" ? ocorrencia : null,
    p_cancelar: cancelar,
    p_avisar: marcado(f, "avisar"),
  });
  if (error) {
    console.error("[agenda] falha ao cancelar", error.message);
    return { erro: mensagemDoErro(error.message) };
  }
  atualizarTelas();
  redirect(`/agenda/${ocorrencia}?alerta=${cancelar ? "cancelado" : "restaurado"}`);
}

export async function excluirEvento(_anterior: EstadoEvento, f: FormData): Promise<EstadoEvento> {
  const evento = texto(f, "evento");
  if (!UUID.test(evento)) return { erro: mensagemDoErro("dados_invalidos") };
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("excluir_evento", { p_evento: evento });
  if (error) {
    console.error("[agenda] falha ao excluir", error.message);
    return { erro: mensagemDoErro(error.message) };
  }
  atualizarTelas();
  redirect("/agenda/gerenciar?alerta=excluido");
}

const EMOJIS_VALIDOS = ["curtir", "amei", "orar", "celebrar", "sorriso"];

/** Dá, troca ou retira (`emoji` vazio) a reação da pessoa. Devolve os totais novos; em erro, a tela mantém o estado anterior. */
export async function reagir(ocorrenciaId: string, emoji: string | null): Promise<ResultadoDeReacao> {
  if (!UUID.test(ocorrenciaId) || (emoji !== null && !EMOJIS_VALIDOS.includes(emoji))) return { ok: false, erro: mensagemDoErro("dados_invalidos") };
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("reagir", { p_ocorrencia: ocorrenciaId, p_emoji: emoji });
  if (error) {
    console.error("[agenda] falha ao reagir", error.message);
    return { ok: false, erro: mensagemDoErro(error.message) };
  }
  revalidatePath("/agenda/[ocorrenciaId]", "page");
  revalidatePath("/cultos/[ocorrenciaId]", "page");
  return { ok: true, totais: ((data ?? []) as { emoji: never; total: number; minha: boolean; nomes: string[] | null }[]).map((r) => ({ ...r, nomes: r.nomes ?? [] })) };
}

/** Responde "Vou" ou "Não vou" (ou retira, com `resposta` nula). */
export async function confirmarPresenca(ocorrenciaId: string, resposta: string | null): Promise<ResultadoDePresenca> {
  if (!UUID.test(ocorrenciaId) || (resposta !== null && resposta !== "vou" && resposta !== "nao_vou")) return { ok: false, erro: mensagemDoErro("dados_invalidos") };
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("confirmar_presenca", { p_ocorrencia: ocorrenciaId, p_resposta: resposta });
  if (error) {
    console.error("[agenda] falha ao confirmar presença", error.message);
    return { ok: false, erro: mensagemDoErro(error.message) };
  }
  revalidatePath("/agenda/[ocorrenciaId]", "page");
  revalidatePath("/cultos/[ocorrenciaId]", "page");
  return { ok: true, totais: ((data ?? []) as { resposta: never; total: number; minha: boolean; nomes: string[] | null }[]).map((r) => ({ ...r, nomes: r.nomes ?? [] })) };
}
