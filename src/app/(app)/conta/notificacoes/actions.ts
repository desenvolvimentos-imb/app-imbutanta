"use server";
// Ações da tela "Preferências de notificações". A pessoa é sempre a da sessão (o banco decide); aqui se valida a entrada e se devolve mensagem em português,
// sem termo técnico. Cada ação grava só o que a pessoa mudou (o banco guarda a mudança, não o padrão).
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { criarClienteServidor } from "@/lib/supabase/server";
import { MSG_FALHA, traduzirErroNotificacoes } from "@/lib/notificacoes/mensagens-erro";
import type { PreferenciasDeNotificacoes } from "@/lib/notificacoes/consultas";
import { enviadorDoAmbiente } from "@/lib/notificacoes/enviador";
import { enviarParaAparelhos, montarNotificacao } from "@/lib/notificacoes/enviar";
import { CANAIS, CATEGORIAS, ESCOLHAS_DE_NOTIFICACAO } from "@/lib/notificacoes/tipos";

const Preferencia = z.object({ categoria: z.enum(CATEGORIAS), canal: z.enum(CANAIS), ligado: z.boolean() });
const Escolha = z.object({ categoria: z.enum(CATEGORIAS), escolha: z.enum(ESCOLHAS_DE_NOTIFICACAO) });
const Lembrete = z.enum(["vespera", "tres_dias", "ambos"]);

export type ResultadoPreferencias = { ok: true; preferencias: PreferenciasDeNotificacoes } | { ok: false; erro: string };
export type ResultadoSimples = { ok: true } | { ok: false; erro: string };

export async function salvarPreferencia(categoria: string, canal: string, ligado: boolean): Promise<ResultadoPreferencias> {
  const pedido = Preferencia.safeParse({ categoria, canal, ligado });
  if (!pedido.success) return { ok: false, erro: MSG_FALHA };
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("salvar_preferencia_notificacao", { p_categoria: pedido.data.categoria, p_canal: pedido.data.canal, p_ligado: pedido.data.ligado });
  if (error) return { ok: false, erro: traduzirErroNotificacoes(error.message) };
  revalidatePath("/conta/notificacoes");
  return { ok: true, preferencias: data as unknown as PreferenciasDeNotificacoes };
}

/**
 * Uma escolha por categoria (três opções) traduzida nos dois canais do banco. "Não me notificar" desliga só o app (o aparelho nunca vale sem o app);
 * "Só dentro do app" liga o app e desliga o aparelho; a terceira liga os dois. A última resposta do banco já traz o estado final.
 */
export async function salvarEscolhaDeCategoria(categoria: string, escolha: string): Promise<ResultadoPreferencias> {
  const pedido = Escolha.safeParse({ categoria, escolha });
  if (!pedido.success) return { ok: false, erro: MSG_FALHA };
  const passos: [string, boolean][] =
    pedido.data.escolha === "nenhuma" ? [["app", false]] : [["app", true], ["aparelho", pedido.data.escolha === "app_e_celular"]];
  let ultima: ResultadoPreferencias = { ok: false, erro: MSG_FALHA };
  for (const [canal, ligado] of passos) {
    ultima = await salvarPreferencia(pedido.data.categoria, canal, ligado);
    if (!ultima.ok) return ultima;
  }
  return ultima;
}

export async function salvarLembreteEscala(valor: string): Promise<ResultadoSimples> {
  const pedido = Lembrete.safeParse(valor);
  if (!pedido.success) return { ok: false, erro: MSG_FALHA };
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("salvar_lembrete_escala", { p_valor: pedido.data });
  if (error) return { ok: false, erro: traduzirErroNotificacoes(error.message) };
  revalidatePath("/conta/notificacoes");
  return { ok: true };
}

/** "Agora não" (volta em 30 dias) ou "Não quero" (encerra o convite da tela inicial). */
export async function dispensarConvite(recusar: boolean): Promise<ResultadoSimples> {
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("dispensar_convite_notificacoes", { p_recusar: recusar === true });
  if (error) return { ok: false, erro: traduzirErroNotificacoes(error.message) };
  revalidatePath("/inicio");
  return { ok: true };
}

// Aparelhos ----------------------------------------------------------------------------------------------------------------------------------------
const Endereco = z.string().url().startsWith("https://").max(2000);
const Ativacao = z.object({ endpoint: Endereco, p256dh: z.string().min(1).max(500), auth: z.string().min(1).max(500), nome: z.string().trim().min(1).max(60) });

/** Guarda o aparelho depois de a pessoa autorizar no navegador. O banco confere o limite de cinco e a posse do endereço. */
export async function ativarAparelho(endpoint: string, p256dh: string, auth: string, nome: string): Promise<ResultadoSimples> {
  const pedido = Ativacao.safeParse({ endpoint, p256dh, auth, nome });
  if (!pedido.success) return { ok: false, erro: traduzirErroNotificacoes("aparelho_invalido") };
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("ativar_aparelho_notificacao", { p_endpoint: pedido.data.endpoint, p_p256dh: pedido.data.p256dh, p_auth: pedido.data.auth, p_nome: pedido.data.nome });
  if (error) return { ok: false, erro: traduzirErroNotificacoes(error.message) };
  revalidatePath("/conta/notificacoes");
  return { ok: true };
}

export async function removerAparelho(id: string): Promise<ResultadoSimples> {
  const pedido = z.string().uuid().safeParse(id);
  if (!pedido.success) return { ok: false, erro: MSG_FALHA };
  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("remover_aparelho_notificacao", { p_id: pedido.data });
  if (error) return { ok: false, erro: traduzirErroNotificacoes(error.message) };
  revalidatePath("/conta/notificacoes");
  return { ok: true };
}

/** Confere este aparelho com a permissão do navegador (uma vez por carga do app). Devolve o estado que o servidor conhece. */
export async function sincronizarAparelho(endpoint: string | null, permissao: string): Promise<"ativo" | "desativado" | "inexistente"> {
  const pedido = z.object({ endpoint: Endereco, permissao: z.enum(["granted", "denied", "default"]) }).safeParse({ endpoint, permissao });
  if (!pedido.success) return "inexistente";
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("sincronizar_aparelho_notificacao", { p_endpoint: pedido.data.endpoint, p_permissao: pedido.data.permissao });
  if (error) return "inexistente";
  return data === "ativo" || data === "desativado" ? data : "inexistente";
}

/** Notificação de teste para o aparelho em que a pessoa está. O banco confere que o aparelho é dela e limita a um por minuto; NÃO cria notificação. */
export async function enviarTeste(endpoint: string): Promise<ResultadoSimples> {
  const pedido = Endereco.safeParse(endpoint);
  if (!pedido.success) return { ok: false, erro: traduzirErroNotificacoes("aparelho_nao_encontrado") };
  const enviador = enviadorDoAmbiente();
  if (!enviador) {
    console.error("[notificações] envio de teste sem chaves configuradas");
    return { ok: false, erro: MSG_FALHA };
  }
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("reservar_teste_notificacao", { p_endpoint: pedido.data });
  if (error) return { ok: false, erro: traduzirErroNotificacoes(error.message) };
  const dados = data as { endpoint: string; chave_p256dh: string; chave_auth: string };
  const resultado = await enviarParaAparelhos([{ id: "teste", endpoint: dados.endpoint, chave_p256dh: dados.chave_p256dh, chave_auth: dados.chave_auth }], montarNotificacao("teste", null), enviador);
  if (resultado.enviados === 0) {
    if (resultado.remover.length > 0) {
      // O serviço de entrega diz que o aparelho não existe mais: sai da lista (RF-039).
      await supabase.rpc("remover_aparelho_pelo_endpoint", { p_endpoint: dados.endpoint });
      revalidatePath("/conta/notificacoes");
      return { ok: false, erro: "Este aparelho não recebe mais notificações. Ative de novo." };
    }
    return { ok: false, erro: MSG_FALHA };
  }
  return { ok: true };
}
