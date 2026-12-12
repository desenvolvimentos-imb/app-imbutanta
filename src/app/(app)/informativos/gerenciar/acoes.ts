"use server";
// Server Actions da gestão de informativos (criar, salvar, publicar). A regra de verdade está nas funções
// SQL (quem pode, limites, validade, "público"); aqui se valida a FORMA, se LIMPA o texto antes de gravar,
// se confere a imagem e se repassa. Depois da PRIMEIRA gravação, o resultado volta por redirecionamento
// (`?alerta=` ou `?erro=<codigo>`): a tela é recarregada com os dados novos e nada fica pela metade na tela.
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { EstadoForm } from "@/lib/auth/estado-form";
import type { Resultado } from "@/lib/auth/validacao";
import { criarClienteServidor } from "@/lib/supabase/server";
import { lerParaGestao, listarFixados } from "@/lib/informativos/consultas";
import type { EstadoInformativo } from "@/lib/informativos/estado";
import { traduzirErroInformativo } from "@/lib/informativos/erros";
import { conferirAssinaturaJpeg, conferirTamanhos } from "@/lib/informativos/imagem";
import {
  lerMarcacao,
  validarDescricaoImagem,
  validarEscopo,
  validarId,
  validarTexto,
  validarTitulo,
  validarValidade,
} from "@/lib/informativos/validacao";

type Opcoes = { fixado: boolean; publico: boolean; validade: string | null };
type ImagemNova = { leitura: Buffer; miniatura: Buffer; descricao: string };
type AcaoDoBotao = "salvar" | "visualizar" | "publicar";

function atualizarTelas(id?: string) {
  revalidatePath("/informativos");
  revalidatePath("/informativos/arquivados");
  revalidatePath("/informativos/gerenciar");
  revalidatePath("/informativos/[id]", "page");
  revalidatePath("/inicio");
  if (id) revalidatePath(`/informativos/gerenciar/${id}`);
}

const paraHex = (buffer: Buffer) => `\\x${buffer.toString("hex")}`;

/** Erro do banco → estado do formulário; no limite de fixados, junta a lista dos 3 do escopo (sem perder o formulário). */
async function estadoDoErro(
  error: { message?: string } | null,
  escopo: string | null,
  valores: Record<string, string>,
  escopoConhecido = true,
): Promise<EstadoInformativo> {
  const estado: EstadoInformativo = { erro: traduzirErroInformativo(error), valores };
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
async function gravarImagem(id: string, pedido: PedidoDeImagem): Promise<string | null> {
  if (pedido.acao === "manter") return null;
  const supabase = await criarClienteServidor();
  const { error } =
    pedido.acao === "remover"
      ? await supabase.rpc("remover_imagem_informativo", { p_id: id })
      : await supabase.rpc("salvar_imagem_informativo", {
          p_id: id,
          p_descricao: pedido.imagem.descricao,
          p_leitura: paraHex(pedido.imagem.leitura),
          p_miniatura: paraHex(pedido.imagem.miniatura),
        });
  return error ? (error.message ?? "erro") : null;
}

async function publicarNoBanco(id: string, validade?: { nova: string | null }): Promise<string | null> {
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("publicar_informativo", {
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
  if (acao === "visualizar" && !erro) redirect(`/informativos/gerenciar/${id}/visualizar`);
  const consulta = erro ? `erro=${encodeURIComponent(erro)}` : `alerta=${alerta}`;
  redirect(`/informativos/gerenciar/${id}?${consulta}`);
}

export async function criarInformativo(_anterior: EstadoInformativo, formData: FormData): Promise<EstadoInformativo> {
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
  const { data, error } = await supabase.rpc("criar_informativo", {
    p_ministerio: escopo.valor,
    p_titulo: titulo.valor,
    p_texto: texto.valor,
    p_fixado: opcoes.valor.fixado,
    p_publico: opcoes.valor.publico,
    p_validade: opcoes.valor.validade,
  });
  if (error) return estadoDoErro(error, escopo.valor, valores);
  const criado = (Array.isArray(data) ? data[0] : data) as { id?: string } | null;
  if (!criado?.id) return { erro: "Não foi possível criar o informativo. Tente de novo.", valores };

  const falhaDaImagem = await gravarImagem(criado.id, imagem.valor);
  return concluir(criado.id, lerAcaoDoBotao(formData), falhaDaImagem);
}

export async function salvarInformativo(_anterior: EstadoInformativo, formData: FormData): Promise<EstadoInformativo> {
  const valores = valoresDigitados(formData);
  const id = validarId(formData.get("id"));
  if (!id.ok) return { erro: "Informativo não encontrado.", valores };
  const titulo = validarTitulo(formData.get("titulo"));
  const texto = validarTexto(formData.get("texto"));
  const imagem = await lerImagem(formData);

  const atual = await lerParaGestao(id.valor);
  if (!atual) return { erro: "Informativo não encontrado.", valores };
  const opcoes = lerOpcoes(formData, { fixado: atual.fixado, publico: atual.publico, validade: atual.validade });

  const erros: Record<string, string> = {};
  if (!titulo.ok) erros.titulo = titulo.mensagem;
  if (!texto.ok) erros.texto = texto.mensagem;
  if (!opcoes.ok) erros.validade = opcoes.mensagem;
  if (!imagem.ok) erros.imagem = imagem.mensagem;
  if (!titulo.ok || !texto.ok || !opcoes.ok || !imagem.ok) return { erros, valores };

  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("editar_informativo", {
    p_id: id.valor,
    p_titulo: titulo.valor,
    p_texto: texto.valor,
    p_fixado: opcoes.valor.fixado,
    p_publico: opcoes.valor.publico,
    p_validade: opcoes.valor.validade,
  });
  if (error) return estadoDoErro(error, atual.ministerio_id, valores);

  const falhaDaImagem = await gravarImagem(id.valor, imagem.valor);
  return concluir(id.valor, lerAcaoDoBotao(formData), falhaDaImagem, atual.situacao_efetiva === "publicado");
}

/**
 * Publicar (ou voltar a publicar) direto, sem passar pelo formulário (botões da gestão). Com a validade
 * vencida, a tela manda `nova_validade` (uma data) ou `remover_validade`; sem nenhum dos dois, a validade
 * que está continua valendo (e, se já passou, o banco recusa com `validade_vencida`).
 */
export async function publicarInformativo(_anterior: EstadoInformativo, formData: FormData): Promise<EstadoInformativo> {
  const id = validarId(formData.get("id"));
  if (!id.ok) return { erro: "Informativo não encontrado." };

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
  return { info: "Informativo publicado." };
}

/** Tira o informativo da lista principal; ele continua consultável em "Arquivados". */
export async function arquivarInformativo(_anterior: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const id = validarId(formData.get("id"));
  if (!id.ok) return { erro: "Informativo não encontrado." };
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("arquivar_informativo", { p_id: id.valor });
  atualizarTelas(id.valor);
  if (error) return { erro: traduzirErroInformativo(error) };
  return { info: "Informativo arquivado." };
}

/** Exclusão DEFINITIVA (a confirmação é da tela). Volta à lista de gestão com o aviso. */
export async function excluirInformativo(_anterior: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const id = validarId(formData.get("id"));
  if (!id.ok) return { erro: "Informativo não encontrado." };
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("excluir_informativo", { p_id: id.valor });
  if (error) return { erro: traduzirErroInformativo(error) };
  atualizarTelas(id.valor);
  redirect("/informativos/gerenciar?alerta=excluido");
}
