"use server";
// Server Actions da gestão de estudos. A regra de verdade (quem pode, limites, estados) está nas funções SQL; aqui se
// valida a FORMA, se LIMPA o texto antes de gravar (limparTexto, dentro de `validarConteudoDoEstudo`), se repassa e se
// traduz o erro. Devolvem `{ ok: true, ... }` ou `{ ok: false, erro }` (o editor nunca perde o que a pessoa escreveu).
import { revalidatePath } from "next/cache";
import { detectarReferencias } from "@/lib/biblia/referencias";
import { filtrarAnotacoes, lerAnotacoes, removerAnotacoesEm, suprimirOcorrencia } from "@/lib/biblia/anotacoes";
import { catalogoPublicado } from "@/lib/biblia/publicado";
import { lerEstudoParaGestao } from "@/lib/estudos/consultas";
import { obterSessao } from "@/lib/auth/sessao";
import { criarClienteServidor } from "@/lib/supabase/server";
import { baixarPrevia, consultarOembed, extrairIdYoutube } from "@/lib/estudos/youtube";
import { traduzirErroEstudo } from "@/lib/estudos/erros";
import type { ResultadoAcao } from "@/lib/estudos/resultado-acao";
import { MAX_BYTES_FOTO, MAX_BYTES_MINIATURA_CAPA } from "@/lib/estudos/imagem";
import { conferirAssinaturaJpeg } from "@/lib/avisos/imagem";
import {
  montarJsonDoBanco,
  validarConteudoDoEstudo,
  validarEscopo,
  validarId,
  validarResumo,
  validarTitulo,
} from "@/lib/estudos/validacao";

function atualizarTelas(id?: string) {
  revalidatePath("/estudos");
  revalidatePath("/estudos/arquivados");
  revalidatePath("/estudos/gerenciar");
  revalidatePath("/estudos/[id]", "page");
  revalidatePath("/inicio");
  if (id) revalidatePath(`/estudos/gerenciar/${id}`);
}

/** "Bloco 3 (texto) está vazio…" → 3 (a posição que a tela marca). */
function posicaoDoBloco(mensagem: string): number | undefined {
  const m = /^Bloco (\d+)/.exec(mensagem);
  return m ? Number(m[1]) : undefined;
}

export type EntradaSalvarEstudo = {
  /** Ausente na criação. */
  id?: string;
  /** Só na criação: "geral" ou o id do ministério. Na edição o escopo não muda e este campo é ignorado. */
  escopo?: string;
  titulo: string;
  resumo: string;
  capa: unknown;
  blocos: unknown;
  /** Anotações das referências bíblicas de cada bloco de texto (030); vão à parte do conteúdo. */
  referencias?: { blocoId: string; anotacoes: unknown }[];
};

/** Cria (sem `id`) ou atualiza o conteúdo INTEIRO do estudo, de forma atômica. Devolve o id. */
export async function salvarEstudo(entrada: EntradaSalvarEstudo): Promise<ResultadoAcao<{ id: string }>> {
  let id: string | null = null;
  if (entrada.id) {
    const lido = validarId(entrada.id);
    if (!lido.ok) return { ok: false, erro: "Estudo não encontrado." };
    id = lido.valor;
  }

  let ministerio: string | null = null;
  if (id === null) {
    const escopo = validarEscopo(entrada.escopo);
    if (!escopo.ok) return { ok: false, erro: escopo.mensagem, campo: "escopo" };
    ministerio = escopo.valor;
  }

  const titulo = validarTitulo(entrada.titulo);
  if (!titulo.ok) return { ok: false, erro: titulo.mensagem, campo: "titulo" };
  const resumo = validarResumo(entrada.resumo);
  if (!resumo.ok) return { ok: false, erro: resumo.mensagem, campo: "resumo" };

  const conteudo = validarConteudoDoEstudo({ titulo: entrada.titulo, resumo: entrada.resumo, capa: entrada.capa, blocos: entrada.blocos });
  if (!conteudo.ok) {
    return { ok: false, erro: conteudo.mensagem, bloco: posicaoDoBloco(conteudo.mensagem), campo: /^Capa/.test(conteudo.mensagem) ? "capa" : undefined };
  }

  const json = montarJsonDoBanco(conteudo.valor);
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("salvar_estudo", {
    p_id: id as string,
    p_ministerio: ministerio as string,
    p_titulo: conteudo.valor.titulo,
    p_resumo: conteudo.valor.resumo,
    p_capa: json.p_capa as never,
    p_blocos: json.p_blocos as never,
  });
  if (error) return { ok: false, erro: traduzirErroEstudo(error), codigo: error.message };
  const salvo = typeof data === "string" ? data : null;
  if (!salvo) return { ok: false, erro: "Não foi possível salvar o estudo. Tente de novo." };
  await gravarReferencias(salvo, conteudo.valor.blocos, entrada.referencias);
  atualizarTelas(salvo);
  return { ok: true, id: salvo };
}

/**
 * Guarda as anotações das referências bíblicas dos blocos de texto, DEPOIS do conteúdo (030, T029). Cada lista é conferida aqui
 * contra o texto já limpo que foi gravado; a que não confere cai. Falha aqui não perde o estudo (só volta ao link automático),
 * por isso o erro é apenas registrado.
 */
async function gravarReferencias(
  estudoId: string,
  blocos: { id: string; tipo: string; texto?: string }[],
  brutas: EntradaSalvarEstudo["referencias"],
): Promise<void> {
  if (!Array.isArray(brutas)) return;
  const catalogo = catalogoPublicado();
  const lote = blocos.flatMap((b) => {
    if (b.tipo !== "texto" || typeof b.texto !== "string") return [];
    const dele = brutas.find((r) => r && typeof r.blocoId === "string" && r.blocoId.toLowerCase() === b.id.toLowerCase());
    if (!dele) return [];
    return [{ bloco_id: b.id, referencias: filtrarAnotacoes(b.texto, lerAnotacoes(dele.anotacoes), catalogo) }];
  });
  if (lote.length === 0) return;
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("salvar_referencias_estudo", { p_id: estudoId, p_blocos: lote as never });
  if (error) console.error("[estudos] falha ao guardar as anotações das referências", error.message);
}

/**
 * "Manter como texto" / "Voltar a ligar" na prévia do autor (T058, FR-014): o link bíblico automático de UM trecho de UM bloco
 * de texto some (ou volta) para todos os leitores. O trecho é conferido no servidor contra o texto gravado; quem não gere o
 * estudo é recusado pelo banco.
 */
export async function alterarReferenciaDoEstudo(
  estudoBruto: string,
  blocoBruto: string,
  inicio: number,
  fim: number,
  acao: "manter_como_texto" | "voltar_a_ligar",
): Promise<{ ok: boolean }> {
  const estudo = validarId(estudoBruto);
  const blocoId = validarId(blocoBruto);
  if (!estudo.ok || !blocoId.ok || !Number.isInteger(inicio) || !Number.isInteger(fim) || inicio < 0 || fim <= inicio) return { ok: false };
  const dados = await lerEstudoParaGestao(estudo.valor);
  const bloco = dados?.blocos.find((b) => b.id === blocoId.valor && b.tipo === "texto");
  if (!dados || !bloco || bloco.tipo !== "texto") return { ok: false };
  const catalogo = catalogoPublicado();
  const atuais = filtrarAnotacoes(bloco.texto, lerAnotacoes(bloco.referencias), catalogo);
  let novas;
  if (acao === "manter_como_texto") {
    const ocorrencia = detectarReferencias(bloco.texto, catalogo).find((o) => o.inicio === inicio && o.fim === fim);
    if (!ocorrencia) return { ok: false };
    novas = suprimirOcorrencia(bloco.texto, atuais, ocorrencia);
  } else {
    novas = removerAnotacoesEm(atuais, inicio, fim);
  }
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("salvar_referencias_estudo", {
    p_id: estudo.valor,
    p_blocos: [{ bloco_id: bloco.id, referencias: filtrarAnotacoes(bloco.texto, novas, catalogo) }] as never,
  });
  if (error) return { ok: false };
  atualizarTelas(estudo.valor);
  revalidatePath(`/estudos/gerenciar/${estudo.valor}/visualizar`);
  return { ok: true };
}

export type AcaoDeEstado = "publicar" | "despublicar" | "arquivar" | "desarquivar";

const FUNCAO_DO_ESTADO = {
  publicar: "publicar_estudo",
  despublicar: "despublicar_estudo",
  arquivar: "arquivar_estudo",
  desarquivar: "desarquivar_estudo",
} as const;

/** Muda o estado do estudo (a regra de quem pode e de qual estado para qual é do banco). */
export async function mudarEstado(id: string, acao: AcaoDeEstado): Promise<ResultadoAcao> {
  const lido = validarId(id);
  if (!lido.ok) return { ok: false, erro: "Estudo não encontrado." };
  if (!Object.hasOwn(FUNCAO_DO_ESTADO, acao)) return { ok: false, erro: "Ação desconhecida." };
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc(FUNCAO_DO_ESTADO[acao], { p_id: lido.valor });
  atualizarTelas(lido.valor);
  if (error) return { ok: false, erro: traduzirErroEstudo(error), codigo: error.message };
  return { ok: true };
}

/** Exclusão DEFINITIVA (a confirmação é da tela): apaga o estudo, os blocos, as fotos, a capa e as prévias de vídeo. */
export async function excluirEstudo(id: string): Promise<ResultadoAcao> {
  const lido = validarId(id);
  if (!lido.ok) return { ok: false, erro: "Estudo não encontrado." };
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("excluir_estudo", { p_id: lido.valor });
  if (error) return { ok: false, erro: traduzirErroEstudo(error), codigo: error.message };
  atualizarTelas(lido.valor);
  return { ok: true };
}

const MSG_LINK_INVALIDO = "Use um link de vídeo do YouTube, como https://youtu.be/…";
const MSG_VIDEO_NAO_ENCONTRADO = "Não encontramos esse vídeo ou ele não permite ser exibido em outros sites.";
const MSG_VIDEO_SEM_RESPOSTA = "Não foi possível verificar o vídeo agora. Tente de novo em instantes.";

/**
 * Confere o link de um vídeo do YouTube: extrai o id, pergunta ao YouTube (pelo SERVIDOR) se o vídeo existe e pode ser
 * exibido, baixa a imagem de pré-visualização e a guarda como pendente. Devolve o título (para preencher o campo), o id da
 * pré-visualização e a própria imagem como `data:` para a tela mostrá-la antes de salvar. Só quem gerencia algum escopo
 * consulta (o banco confere de novo ao guardar a imagem).
 */
export async function consultarVideo(
  url: string,
): Promise<ResultadoAcao<{ videoId: string; titulo: string; previaId: string | null; previaDataUrl: string | null }>> {
  const perfil = await obterSessao();
  if (!perfil || perfil.situacao !== "aprovado" || (perfil.papel !== "administrador" && !perfil.lidera)) {
    return { ok: false, erro: traduzirErroEstudo({ message: "sem_permissao" }), codigo: "sem_permissao" };
  }
  const videoId = extrairIdYoutube(url);
  if (!videoId) return { ok: false, erro: MSG_LINK_INVALIDO };

  const oembed = await consultarOembed(videoId);
  if (oembed.situacao === "indisponivel") return { ok: false, erro: MSG_VIDEO_NAO_ENCONTRADO };
  if (oembed.situacao === "inconclusivo") return { ok: false, erro: MSG_VIDEO_SEM_RESPOSTA };

  const previa = await baixarPrevia(videoId);
  if (!previa) return { ok: true, videoId, titulo: oembed.titulo, previaId: null, previaDataUrl: null };

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("guardar_imagem_pendente_estudo", {
    p_papel: "previa_video",
    p_largura: previa.largura,
    p_altura: previa.altura,
    p_leitura: `\\x${previa.bytes.toString("hex")}`,
    p_miniatura: null as never,
  });
  if (error) return { ok: false, erro: traduzirErroEstudo(error), codigo: error.message };
  return {
    ok: true,
    videoId,
    titulo: oembed.titulo,
    previaId: typeof data === "string" ? data : null,
    previaDataUrl: `data:image/jpeg;base64,${previa.bytes.toString("base64")}`,
  };
}

const MSG_IMAGEM_INVALIDA = "Não foi possível usar esta imagem. Escolha outra.";

const comoHex = (bytes: Uint8Array) => `\\x${Buffer.from(bytes).toString("hex")}`;

async function lerArquivo(valor: FormDataEntryValue | null): Promise<Uint8Array | null> {
  if (!(valor instanceof Blob) || valor.size === 0) return null;
  return new Uint8Array(await valor.arrayBuffer());
}

const lerLado = (valor: FormDataEntryValue | null): number | null => {
  const n = typeof valor === "string" ? Number(valor) : NaN;
  return Number.isInteger(n) && n >= 1 && n <= 4000 ? n : null;
};

/**
 * Recebe UMA imagem já reduzida pelo navegador (foto de bloco ou capa), confere a forma (assinatura de JPEG, tetos de
 * tamanho, medidas) e a guarda como PENDENTE; a imagem só passa a fazer parte do estudo quando `salvarEstudo` a usa.
 * A capa traz as duas versões (`leitura` e `miniatura`); a foto, só a `leitura`. O banco confere tudo de novo.
 */
export async function enviarImagem(formulario: FormData): Promise<ResultadoAcao<{ id: string }>> {
  const papel = formulario.get("papel");
  if (papel !== "capa" && papel !== "foto") return { ok: false, erro: MSG_IMAGEM_INVALIDA };
  const largura = lerLado(formulario.get("largura"));
  const altura = lerLado(formulario.get("altura"));
  const leitura = await lerArquivo(formulario.get("leitura"));
  const miniatura = papel === "capa" ? await lerArquivo(formulario.get("miniatura")) : null;
  if (
    largura === null ||
    altura === null ||
    !leitura ||
    !conferirAssinaturaJpeg(leitura) ||
    leitura.length > MAX_BYTES_FOTO ||
    (papel === "capa" && (!miniatura || !conferirAssinaturaJpeg(miniatura) || miniatura.length > MAX_BYTES_MINIATURA_CAPA))
  ) {
    return { ok: false, erro: MSG_IMAGEM_INVALIDA };
  }

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("guardar_imagem_pendente_estudo", {
    p_papel: papel,
    p_largura: largura,
    p_altura: altura,
    p_leitura: comoHex(leitura),
    p_miniatura: (miniatura ? comoHex(miniatura) : null) as never,
  });
  if (error) return { ok: false, erro: traduzirErroEstudo(error), codigo: error.message };
  if (typeof data !== "string") return { ok: false, erro: MSG_IMAGEM_INVALIDA };
  return { ok: true, id: data };
}
