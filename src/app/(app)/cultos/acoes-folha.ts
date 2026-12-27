"use server";
// Gravações da folha do culto (032 a 034) e do repertório. Quem pode, limites e versão são regras do banco; aqui só a forma e a tradução dos erros.
// As telas de edição guardam o que a pessoa escreveu: em erro, nada se perde.
import { revalidatePath } from "next/cache";
import type { EstadoForm } from "@/lib/auth/estado-form";
import { traduzirErro } from "@/lib/auth/mensagens-erro";
import { validarId } from "@/lib/escalas/validacao";
import type { ItemDeModelo, MomentoParaSalvar } from "@/lib/cultos/folha";
import { LIMITES_MUSICA, linkDeMusicaValido } from "@/lib/musicas/tipos";
import { criarClienteServidor } from "@/lib/supabase/server";

export type ResultadoDaFolha = { ok: true; id?: string } | { ok: false; erro: string };

async function gravar(nome: string, argumentos: Record<string, unknown>): Promise<{ erro?: string; dado?: unknown }> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc(nome, argumentos);
  return error ? { erro: traduzirErro(error) } : { dado: data };
}

function atualizarCulto(id: string) {
  revalidatePath(`/cultos/${id}`, "layout");
  revalidatePath("/cultos");
  revalidatePath("/inicio");
}

export type EntradaDaFolha = {
  culto: string;
  versao: number;
  pregacao: { pregador_id: string | null; pregador_nome: string; tema: string; texto_base: string; serie: string };
  momentos: MomentoParaSalvar[];
};

export async function salvarFolha(e: EntradaDaFolha): Promise<ResultadoDaFolha> {
  const culto = validarId(e.culto);
  if (!culto.ok) return { ok: false, erro: "Culto não encontrado." };
  const { erro } = await gravar("salvar_folha_culto", { p_ocorrencia: culto.valor, p_versao: e.versao, p_pregacao: e.pregacao, p_momentos: e.momentos });
  if (erro) return { ok: false, erro };
  atualizarCulto(culto.valor);
  return { ok: true };
}

export async function salvarModelo(e: { id: string | null; nome: string; itens: ItemDeModelo[] }): Promise<ResultadoDaFolha> {
  if (e.nome.trim().length < 2) return { ok: false, erro: "Escreva um nome para o modelo (2 a 60 caracteres)." };
  if (e.itens.length === 0) return { ok: false, erro: "O modelo precisa de pelo menos um momento." };
  const { erro, dado } = await gravar("salvar_modelo_culto", { p_id: e.id, p_nome: e.nome, p_itens: e.itens });
  if (erro) return { ok: false, erro };
  revalidatePath("/cultos/modelos", "layout");
  return { ok: true, id: String(dado) };
}

export async function excluirModelo(_anterior: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const id = validarId(formData.get("id"));
  if (!id.ok) return { erro: "Modelo não encontrado." };
  const { erro } = await gravar("excluir_modelo_culto", { p_id: id.valor });
  if (erro) return { erro };
  revalidatePath("/cultos/modelos", "layout");
  return { info: "Modelo excluído." };
}

export type ItemMusicaParaSalvar = { musica_id: string; momento_id: string | null; tom: string; observacao: string };

export async function salvarMusicasDoCulto(e: { culto: string; versao: number; itens: ItemMusicaParaSalvar[] }): Promise<ResultadoDaFolha> {
  const culto = validarId(e.culto);
  if (!culto.ok) return { ok: false, erro: "Culto não encontrado." };
  const { erro } = await gravar("salvar_musicas_culto", { p_ocorrencia: culto.valor, p_versao: e.versao, p_itens: e.itens });
  if (erro) return { ok: false, erro };
  atualizarCulto(culto.valor);
  revalidatePath("/musicas", "layout");
  return { ok: true };
}

export async function salvarMusica(_anterior: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const ler = (nome: string) => String(formData.get(nome) ?? "").trim();
  const valores = { titulo: ler("titulo"), autor: ler("autor"), tom: ler("tom"), link: ler("link") };
  const id = ler("id") ? validarId(ler("id")) : null;
  if (id && !id.ok) return { erro: "Música não encontrada.", valores };
  if (!valores.titulo || valores.titulo.length > LIMITES_MUSICA.titulo) return { erro: `Escreva o título (até ${LIMITES_MUSICA.titulo} caracteres).`, valores };
  if (!linkDeMusicaValido(valores.link)) return { erro: "O link precisa começar com https:// e não ter espaços.", valores };
  const { erro } = await gravar("salvar_musica", { p_id: id?.ok ? id.valor : null, p_titulo: valores.titulo, p_autor: valores.autor, p_tom: valores.tom, p_link: valores.link });
  if (erro) return { erro, valores };
  revalidatePath("/musicas", "layout");
  return { info: id ? "Música salva." : `“${valores.titulo}” entrou na biblioteca.`, valores: id ? valores : undefined };
}

export async function arquivarMusica(_anterior: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const id = validarId(formData.get("id"));
  if (!id.ok) return { erro: "Música não encontrada." };
  const { erro } = await gravar("arquivar_musica", { p_id: id.valor, p_arquivar: formData.get("arquivar") === "1" });
  if (erro) return { erro };
  revalidatePath("/musicas", "layout");
  return {};
}

export async function avisarEquipe(_anterior: EstadoForm, formData: FormData): Promise<EstadoForm> {
  const culto = validarId(formData.get("culto"));
  if (!culto.ok) return { erro: "Culto não encontrado." };
  const { erro, dado } = await gravar("avisar_equipe_culto", { p_ocorrencia: culto.valor });
  if (erro) return { erro };
  revalidatePath(`/cultos/${culto.valor}`);
  const total = Number(dado);
  if (total === 0) return { erro: "Ninguém recebeu: não há outra pessoa servindo neste culto com as notificações ligadas. Publique as escalas e tente de novo." };
  return { info: total === 1 ? "1 pessoa foi notificada." : `${total} pessoas foram notificadas.` };
}
