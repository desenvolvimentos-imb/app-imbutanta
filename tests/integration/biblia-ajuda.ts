// Ajuda dos testes de integração pessoais da Bíblia (030): pessoas FICTÍCIAS com sessão real e aceite dado pela própria API, como o app faz.
import { execSync } from "node:child_process";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

export const opcoes = { auth: { persistSession: false, autoRefreshToken: false } };
export const SENHA = "Senha1234";

export function configLocal() {
  const saida = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const pega = (nome: string) => saida.match(new RegExp(`^${nome}="?([^"\\n]+)"?$`, "m"))?.[1] ?? "";
  return { url: pega("API_URL"), anon: pega("ANON_KEY"), servico: pega("SERVICE_ROLE_KEY") };
}

export type PessoaDeTeste = { id: string; cliente: SupabaseClient };

export function oficina() {
  const cfg = configLocal();
  const admin = createClient(cfg.url, cfg.servico, opcoes);
  const criadas: string[] = [];
  const tag = `${Date.now()}${Math.floor(Math.random() * 1000)}`;

  /** Cria uma pessoa aprovada e, se `aceitar`, registra o aceite do aviso pela API. */
  async function pessoa(nome: string, aceitar = true): Promise<PessoaDeTeste> {
    const email = `bib.${nome.toLowerCase()}.${tag}@teste.local`;
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password: SENHA,
      email_confirm: true,
      user_metadata: { nome: `Pessoa ${nome} ${tag}`, sexo: "feminino", telefone: "+5511956730002", telefone_pais: "BR", maioridade: true },
    });
    if (error) throw error;
    criadas.push(data.user.id);
    await admin.from("perfis").update({ papel: "membro", situacao: "aprovado" }).eq("id", data.user.id);
    const cliente = createClient(cfg.url, cfg.anon, opcoes);
    const r = await cliente.auth.signInWithPassword({ email, password: SENHA });
    if (r.error) throw r.error;
    if (aceitar) {
      const d = await cliente.rpc("biblia_decidir_consentimento", { p_decisao: "aceito", p_versao: 1 });
      if (d.error) throw d.error;
    }
    return { id: data.user.id, cliente };
  }

  const limpar = async () => {
    for (const id of criadas) await admin.auth.admin.deleteUser(id);
  };
  return { admin, pessoa, limpar };
}

export const agora = (deslocMs = 0) => new Date(Date.now() + deslocMs).toISOString();
export const uuid = () => crypto.randomUUID();

/** Estado da pessoa pela RPC de leitura; a primeira leitura cria a geração. */
export async function lerEstado(p: PessoaDeTeste, geracao: string | null = null) {
  const r = await p.cliente.rpc("biblia_ler_estado", { p_geracao: geracao, p_desde: 0, p_cursor: null });
  if (r.error) throw r.error;
  return r.data as { geracao: string; estado: { versao_padrao?: string | null; posicao?: { versao: string; livro: string; capitulo: number } | null; marcacoes?: unknown } | null; marcacoes?: unknown[]; mudancas?: unknown[] };
}

export async function aplicar(p: PessoaDeTeste, geracao: string, operacoes: unknown[]) {
  const r = await p.cliente.rpc("biblia_aplicar_operacoes", { p_geracao: geracao, p_operacoes: operacoes });
  return { erro: r.error?.message ?? null, resultados: ((r.data as { resultados?: { resultado: string }[] } | null)?.resultados ?? []).map((x) => x.resultado) };
}

// A versão publicada (estrutura vem das migrações, sem o texto): o banco valida versão, livro, capítulo e versículo contra o catálogo.
export const VERSAO = "blivre-2018-tr";
export const opMarcacao = (marcada: boolean, momento: string, sequencia: number, versiculo = 16) => ({
  id: uuid(), tipo: "definir_marcacao", momento, sequencia, versao: VERSAO, livro: "joao", capitulo: 3, versiculo, marcada,
});
export const opPreferencia = (versao: string, momento: string, sequencia: number) => ({ id: uuid(), tipo: "definir_preferencia", momento, sequencia, versao });
export const opPosicao = (capitulo: number, momento: string, sequencia: number) => ({
  id: uuid(), tipo: "definir_posicao", momento, sequencia, versao: VERSAO, livro: "joao", capitulo,
});
