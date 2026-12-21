"use server";
// Server Actions da gestão de avisos (criar, salvar, publicar). A regra de verdade está nas funções
// SQL (quem pode, limites, validade, "público"); aqui se valida a FORMA, se LIMPA o texto antes de gravar,
// se confere a imagem e se repassa. Depois da PRIMEIRA gravação, o resultado volta por redirecionamento
// (`?alerta=` ou `?erro=<codigo>`): a tela é recarregada com os dados novos e nada fica pela metade na tela.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { EstadoForm } from "@/lib/auth/estado-form";
import type { Resultado } from "@/lib/auth/validacao";
import { criarClienteServidor } from "@/lib/supabase/server";
import { lerParaGestao, listarFixados } from "@/lib/avisos/consultas";
import type { EstadoAviso } from "@/lib/avisos/estado";
import { traduzirErroAviso } from "@/lib/avisos/erros";
import { conferirAssinaturaJpeg, conferirTamanhos } from "@/lib/avisos/imagem";
import { filtrarAnotacoes, lerAnotacoes, removerAnotacoesEm, suprimirOcorrencia } from "@/lib/biblia/anotacoes";
import { catalogoPublicado } from "@/lib/biblia/publicado";
import { detectarReferencias } from "@/lib/biblia/referencias";
import {
  lerMarcacao,
  validarDescricaoImagem,
  validarEscopo,
  validarId,
  validarTexto,
  validarTitulo,
  validarValidade,
} from "@/lib/avisos/validacao";

type Opcoes = { fixado: boolean; publico: boolean; validade: string | null };
type ImagemNova = { leitura: Buffer; miniatura: Buffer; descricao: string };
type AcaoDoBotao = "salvar" | "visualizar" | "publicar";

function atualizarTelas(id?: string) {
  revalidatePath("/avisos");
  revalidatePath("/avisos/arquivados");
  revalidatePath("/avisos/gerenciar");
  revalidatePath("/avisos/[id]", "page");
  revalidatePath("/inicio");
  if (id) revalidatePath(`/avisos/gerenciar/${id}`);
}

const paraHex = (buffer: Buffer) => `\\x${buffer.toString("hex")}`;

/** Erro do banco → estado do formulário; no limite de fixados, junta a lista dos 3 do escopo (sem perder o formulário). */
async function estadoDoErro(
  error: { message?: string } | null,
  escopo: string | null,
  valores: Record<string, string>,
  escopoConhecido = true,
): Promise<EstadoAviso> {
  const estado: EstadoAviso = { erro: traduzirErroAviso(error), valores };
  if (error?.message === "limite_fixados" && escopoConhecido) {
    estado.fixados = await listarFixados(escopo === null ? { tipo: "geral" } : { tipo: "ministerio", id: escopo });
  }
  return estado;
}

function lerAcaoDoBotao(formData: FormData): AcaoDoBotao {
  const v = String(formData.get("acao") ?? "salvar");
  return v === "visualizar" || v === "publicar" ? v : "salvar";
}

/** Validade, fixado e público só vêm do formulário quando ele os tem (campo `opcoes`); senão fica o que já está. */
function lerOpcoes(formData: FormData, atual?: Opcoes): Resultado<Opcoes> {
  if (!formData.has("opcoes")) return { ok: true, valor: atual ?? { fixado: false, publico: false, validade: null } };
  const validade = validarValidade(formData.get("validade"));
  if (!validade.ok) return validade;
  return {
    ok: true,
    valor: { fixado: lerMarcacao(formData.get("fixado")), publico: lerMarcacao(formData.get("publico")), validade: validade.valor },
  };
}

type PedidoDeImagem =
  | { acao: "manter" }
  | { acao: "remover" }
  | { acao: "substituir"; imagem: ImagemNova };

async function lerImagem(formData: FormData): Promise<Resultado<PedidoDeImagem>> {
  const acao = String(formData.get("imagem_acao") ?? "manter");
  if (acao === "remover") return { ok: true, valor: { acao: "remover" } };
  if (acao !== "substituir") return { ok: true, valor: { acao: "manter" } };

  const descricao = validarDescricaoImagem(formData.get("imagem_alt"));
  if (!descricao.ok) return descricao;
  const leitura = formData.get("imagem_leitura");
  const miniatura = formData.get("imagem_miniatura");
  if (!(leitura instanceof File) || !(miniatura instanceof File) || leitura.size === 0 || miniatura.size === 0) {
    return { ok: false, mensagem: "Escolha a imagem de novo: ela não foi preparada." };
  }
  const bufferLeitura = Buffer.from(await leitura.arrayBuffer());
  const bufferMiniatura = Buffer.from(await miniatura.arrayBuffer());
  if (
    !conferirAssinaturaJpeg(bufferLeitura) ||
    !conferirAssinaturaJpeg(bufferMiniatura) ||
    !conferirTamanhos(bufferLeitura.length, bufferMiniatura.length)
  ) {
    return { ok: false, mensagem: "Não foi possível usar esta imagem. Tente outra." };
  }
  return { ok: true, valor: { acao: "substituir", imagem: { leitura: bufferLeitura, miniatura: bufferMiniatura, descricao: descricao.valor } } };
}

function valoresDigitados(formData: FormData): Record<string, string> {
  const v: Record<string, string> = {
    titulo: String(formData.get("titulo") ?? ""),
    texto: String(formData.get("texto") ?? ""),
  };
  const escopo = formData.get("escopo");
  if (typeof escopo === "string") v.escopo = escopo;
  return v;
}

/** Grava (ou apaga) a imagem. Devolve o código do erro do banco, ou `null` se deu certo. */
/**
 * Guarda as anotações das referências bíblicas do texto (feature 030, T029). O texto já foi gravado (e limpo) pela função do banco;
 * aqui as anotações são conferidas contra esse MESMO texto: o que não confere (por exemplo, depois da limpeza) cai. Falha ao gravar
 * não derruba o salvamento do aviso: o link volta à detecção automática, que é o comportamento de sempre.
 */
async function gravarAnotacoes(id: string, texto: string, bruto: FormDataEntryValue | null): Promise<void> {
  const anotacoes = filtrarAnotacoes(texto, lerAnotacoes(typeof bruto === "string" ? bruto : null), catalogoPublicado());
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("salvar_referencias_aviso", { p_id: id, p_referencias: anotacoes });
  if (error) console.error("[avisos] falha ao guardar as anotações das referências", error.message);
}

/**
 * "Manter como texto" / "Voltar a ligar" na visualização do autor (T058): o link bíblico automático de UM trecho some (ou volta)
 * para todos os leitores. O trecho é conferido no servidor contra o texto gravado; quem não gere o aviso é recusado pelo banco.
 */
export async function alterarReferenciaDoAviso(idBruto: string, inicio: number, fim: number, acao: "manter_como_texto" | "voltar_a_ligar"): Promise<{ ok: boolean }> {
  const id = validarId(idBruto);
  if (!id.ok || !Number.isInteger(inicio) || !Number.isInteger(fim) || inicio < 0 || fim <= inicio) return { ok: false };
  const aviso = await lerParaGestao(id.valor);
  if (!aviso) return { ok: false };
  const atuais = filtrarAnotacoes(aviso.texto, lerAnotacoes(aviso.referencias_biblicas));
  let novas;
  if (acao === "manter_como_texto") {
    const ocorrencia = detectarReferencias(aviso.texto, catalogoPublicado()).find((o) => o.inicio === inicio && o.fim === fim);
    if (!ocorrencia) return { ok: false };
    novas = suprimirOcorrencia(aviso.texto, atuais, ocorrencia);
  } else {
    novas = removerAnotacoesEm(atuais, inicio, fim);
  }
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("salvar_referencias_aviso", { p_id: id.valor, p_referencias: filtrarAnotacoes(aviso.texto, novas) });
  if (error) return { ok: false };
  atualizarTelas(id.valor);
  revalidatePath(`/avisos/gerenciar/${id.valor}/visualizar`);
  return { ok: true };
}

async function gravarImagem(id: string, pedido: PedidoDeImagem): Promise<string | null> {
  if (pedido.acao === "manter") return null;
  const supabase = await criarClienteServidor();
  const { error } =
    pedido.acao === "remover"
      ? await supabase.rpc("remover_imagem_aviso", { p_id: id })
      : await supabase.rpc("salvar_imagem_aviso", {
          p_id: id,
          p_descricao: pedido.imagem.descricao,
          p_leitura: paraHex(pedido.imagem.leitura),
          p_miniatura: paraHex(pedido.imagem.miniatura),
        });
  return error ? (error.message ?? "erro") : null;
}

async function publicarNoBanco(id: string, validade?: { nova: string | null }): Promise<string | null> {
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("publicar_aviso", {
    p_id: id,
    p_nova_validade: validade?.nova ?? null,
    p_alterar_validade: validade !== undefined,
  });
  return error ? (error.message ?? "erro") : null;
}

/** Depois da gravação: leva a pessoa para onde ela pediu, com o aviso (ou o erro parcial) na tela. */
async function concluir(id: string, acao: AcaoDoBotao, erroDeImagem: string | null, jaPublicado = false): Promise<never> {
  let erro = erroDeImagem ? `imagem:${erroDeImagem}` : null;
  let alerta = "salvo";
  if (acao === "publicar" && !jaPublicado) {
    const falha = await publicarNoBanco(id);
    if (falha) erro = erro ?? falha;
    else alerta = "publicado";
  }
  atualizarTelas(id);
  if (acao === "visualizar" && !erro) redirect(`/avisos/gerenciar/${id}/visualizar`);
  const consulta = erro ? `erro=${encodeURIComponent(erro)}` : `alerta=${alerta}`;
  redirect(`/avisos/gerenciar/${id}?${consulta}`);
}

export async function criarAviso(_anterior: EstadoAviso, formData: FormData): Promise<EstadoAviso> {
  const valores = valoresDigitados(formData);
  const escopo = validarEscopo(formData.get("escopo"));
  const titulo = validarTitulo(formData.get("titulo"));
  const texto = validarTexto(formData.get("texto"));
  const opcoes = lerOpcoes(formData);
  const imagem = await lerImagem(formData);

  const erros: Record<string, string> = {};
  if (!escopo.ok) erros.escopo = escopo.mensagem;
  if (!titulo.ok) erros.titulo = titulo.mensagem;
  if (!texto.ok) erros.texto = texto.mensagem;
  if (!opcoes.ok) erros.validade = opcoes.mensagem;
  if (!imagem.ok) erros.imagem = imagem.mensagem;
  if (!escopo.ok || !titulo.ok || !texto.ok || !opcoes.ok || !imagem.ok) return { erros, valores };

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("criar_aviso", {
    p_ministerio: escopo.valor,
    p_titulo: titulo.valor,
    p_texto: texto.valor,
    p_fixado: opcoes.valor.fixado,
    p_publico: opcoes.valor.publico,
    p_validade: opcoes.valor.validade,
  });
  if (error) return estadoDoErro(error, escopo.valor, valores);
  const criado = (Array.isArray(data) ? data[0] : data) as { id?: string } | null;
  if (!criado?.id) return { erro: "Não foi possível criar o aviso. Tente de novo.", valores };

  await gravarAnotacoes(criado.id, texto.valor, formData.get("texto-anotacoes"));
  const falhaDaImagem = await gravarImagem(criado.id, imagem.valor);
  return concluir(criado.id, lerAcaoDoBotao(formData), falhaDaImagem);
}

export async function salvarAviso(_anterior: EstadoAviso, formData: FormData): Promise<EstadoAviso> {
  const valores = valoresDigitados(formData);
  const id = validarId(formData.get("id"));
  if (!id.ok) return { erro: "Aviso não encontrado.", valores };
  const titulo = validarTitulo(formData.get("titulo"));
  const texto = validarTexto(formData.get("texto"));
  const imagem = await lerImagem(formData);

  const atual = await lerParaGestao(id.valor);
  if (!atual) return { erro: "Aviso não encontrado.", valores };
  const opcoes = lerOpcoes(formData, { fixado: atual.fixado, publico: atual.publico, validade: atual.validade });

  const erros: Record<string, string> = {};
  if (!titulo.ok) erros.titulo = titulo.mensagem;
  if (!texto.ok) erros.texto = texto.mensagem;
  if (!opcoes.ok) erros.validade = opcoes.mensagem;
  if (!imagem.ok) erros.imagem = imagem.mensagem;
  if (!titulo.ok || !texto.ok || !opcoes.ok || !imagem.ok) return { erros, valores };

  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("editar_aviso", {
    p_id: id.valor,
    p_titulo: titulo.valor,
    p_texto: texto.valor,
    p_fixado: opcoes.valor.fixado,
    p_publico: opcoes.valor.publico,
    p_validade: opcoes.valor.validade,
  });
  if (error) return estadoDoErro(error, atual.ministerio_id, valores);

  await gravarAnotacoes(id.valor, texto.valor, formData.get("texto-anotacoes"));
  const falhaDaImagem = await gravarImagem(id.valor, imagem.valor);
  return concluir(id.valor, lerAcaoDoBotao(formData), falhaDaImagem, atual.situacao_efetiva === "publicado");
}

/**
 * Publicar (ou voltar a publicar) direto, sem passar pelo formulário (botões da gestão). Com a validade
 * vencida, a tela manda `nova_validade` (uma data) ou `remover_validade`; sem nenhum dos dois, a validade
 * que está continua valendo (e, se já passou, o banco recusa com `validade_vencida`).
 */
export async function publicarAviso(_anterior: EstadoAviso, formData: FormData): Promise<EstadoAviso> {
  const id = validarId(formData.get("id"));
  if (!id.ok) return { erro: "Aviso não encontrado." };

  let validade: { nova: string | null } | undefined;
  if (formData.has("remover_validade")) {
    validade = { nova: null };
  } else if (formData.has("nova_validade")) {
    const lida = validarValidade(formData.get("nova_validade"));
    if (!lida.ok) return { erros: { nova_validade: lida.mensagem } };
    if (lida.valor === null) return { erros: { nova_validade: "Informe a nova validade ou escolha remover a validade." } };
    validade = { nova: lida.valor };
  }

  const falha = await publicarNoBanco(id.valor, validade);
  atualizarTelas(id.valor);
  if (falha) {
    const atual = falha === "limite_fixados" ? await lerParaGestao(id.valor) : null;
    return estadoDoErro({ message: falha }, atual?.ministerio_id ?? null, {}, atual !== null);
  }
  return { info: "Aviso publicado." };
}

/** Tira o aviso da lista principal; ele continua consultável em "Arquivados". */
export async function arquivarAviso(_anterior: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const id = validarId(formData.get("id"));
  if (!id.ok) return { erro: "Aviso não encontrado." };
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("arquivar_aviso", { p_id: id.valor });
  atualizarTelas(id.valor);
  if (error) return { erro: traduzirErroAviso(error) };
  return { info: "Aviso arquivado." };
}

/** Exclusão DEFINITIVA (a confirmação é da tela). Volta à lista de gestão com o aviso. */
export async function excluirAviso(_anterior: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const id = validarId(formData.get("id"));
  if (!id.ok) return { erro: "Aviso não encontrado." };
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("excluir_aviso", { p_id: id.valor });
  if (error) return { erro: traduzirErroAviso(error) };
  atualizarTelas(id.valor);
  redirect("/avisos/gerenciar?alerta=excluido");
}
