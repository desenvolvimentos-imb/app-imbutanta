// 013 / T044 (RF-015): telefone inválido NUNCA é gravado, mesmo falando direto com a API (sem passar pelas telas):
// pelo cadastro (signUp com metadados) e pela função salvar_meus_dados, com sessão real, contra o Supabase local.
import { execSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

const opcoes = { auth: { persistSession: false, autoRefreshToken: false } };
const SENHA = "Senha1234";

function configLocal() {
  const saida = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const pega = (nome: string) => saida.match(new RegExp(`^${nome}="?([^"\\n]+)"?$`, "m"))?.[1] ?? "";
  return { url: pega("API_URL"), anon: pega("ANON_KEY"), service: pega("SERVICE_ROLE_KEY") };
}

const INVALIDOS = [
  ["fixo", "+551133334444"],
  ["com letras", "+55119567abcd"],
  ["DDD inexistente", "+5520956732628"],
  ["todo repetido", "+5511999999999"],
  ["sem o 9", "+5511856732628"],
] as const;

describe("telefone inválido não é gravado (acesso direto à API)", () => {
  const cfg = configLocal();
  const admin = createClient(cfg.url, cfg.service, opcoes);
  const sufixo = Date.now();

  async function situacaoDoCadastro(id: string) {
    const { data: linha } = await admin.from("perfis").select("cadastro_completo").eq("id", id).single();
    return linha;
  }

  for (const [nome, numero] of INVALIDOS) {
    it(`cadastro direto com telefone ${nome}: a conta nasce, mas incompleta`, async () => {
      const anon = createClient(cfg.url, cfg.anon, opcoes);
      const email = `tel.${nome.replace(/\W/g, "")}.${sufixo}@teste.local`;
      const { data, error } = await anon.auth.signUp({
        email, password: SENHA,
        options: { data: { nome: "Pessoa Telefone Ruim", sexo: "feminino", telefone: numero, telefone_pais: "BR", maioridade: true } },
      });
      expect(error).toBeNull();
      const perfil = await situacaoDoCadastro(data.user!.id);
      expect(perfil?.cadastro_completo).toBe(false);
    });

    it(`salvar_meus_dados com telefone ${nome}: recusa e não grava`, async () => {
      const email = `salvar.${nome.replace(/\W/g, "")}.${sufixo}@teste.local`;
      const criado = await admin.auth.admin.createUser({ email, password: SENHA, email_confirm: true, user_metadata: { nome: "Pessoa Salvar Direto" } });
      expect(criado.error).toBeNull();
      await admin.from("perfis").update({ situacao: "aprovado", papel: "membro" }).eq("id", criado.data.user!.id);

      const cliente = createClient(cfg.url, cfg.anon, opcoes);
      const login = await cliente.auth.signInWithPassword({ email, password: SENHA });
      expect(login.error).toBeNull();

      const r = await cliente.rpc("salvar_meus_dados", {
        p_nome: "Nome Novo Que Nao Vale", p_sexo: "feminino", p_telefone: numero, p_pais: "BR", p_maioridade: false,
      });
      expect(r.error?.message).toBe("telefone_invalido");
      const meus = await cliente.rpc("ver_meus_dados");
      expect(meus.data?.telefone_e164 ?? null).toBeNull();
      const { data: perfil } = await admin.from("perfis").select("nome, cadastro_completo").eq("id", criado.data.user!.id).single();
      expect(perfil?.nome).toBe("Pessoa Salvar Direto");
      expect(perfil?.cadastro_completo).toBe(false);
    });
  }
});
