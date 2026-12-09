// Apoio dos testes das trilhas (019): cria e publica trilhas pelas MESMAS funções do app, entrando como a pessoa indicada. Só dados fictícios.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { configLocal, clienteAdmin } from "./admin";
import { SENHA } from "./email";

export async function clienteDa(email: string): Promise<SupabaseClient> {
  const { url, anon } = configLocal();
  const c = createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
  const { error } = await c.auth.signInWithPassword({ email, password: SENHA });
  if (error) throw error;
  return c;
}

export async function limparTrilhas() {
  const admin = clienteAdmin();
  await admin.from("trilhas").delete().not("id", "is", null);
}

export async function criarTrilha(c: SupabaseClient, o: { nome: string; ministerio?: string | null; estudos: string[]; publicar?: boolean; observacao?: string }) {
  const { data, error } = await c.rpc("salvar_trilha", {
    p_id: null,
    p_ministerio: o.ministerio ?? null,
    p_nome: o.nome,
    p_descricao: "Trilha fictícia de teste",
    p_passos: o.estudos.map((estudo) => ({ estudo, observacao: o.observacao ?? null })),
    p_versao: null,
  });
  if (error) throw error;
  const { id, versao } = data as { id: string; versao: number };
  if (o.publicar !== false) {
    const r = await c.rpc("publicar_trilha", { p_id: id, p_versao: versao });
    if (r.error) throw r.error;
  }
  return id;
}
