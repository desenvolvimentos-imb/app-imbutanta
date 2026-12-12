// 015: os padrões de preferência de notificações têm UMA verdade no banco (`preferencia_efetiva`) e um espelho em TypeScript (`PADRAO_DE_PREFERENCIA`).
// Este teste os compara para todas as categorias e canais: quem mudar um e esquecer o outro faz o teste falhar.
import { execSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { CANAIS, CATEGORIAS, PADRAO_DE_PREFERENCIA } from "@/lib/notificacoes/tipos";

const opcoes = { auth: { persistSession: false, autoRefreshToken: false } };

function configLocal() {
  const saida = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const pega = (nome: string) => saida.match(new RegExp(`^${nome}="?([^"\\n]+)"?$`, "m"))?.[1] ?? "";
  return { url: pega("API_URL"), servico: pega("SERVICE_ROLE_KEY") };
}

describe("padrões de preferência de notificações", () => {
  const cfg = configLocal();
  const admin = createClient(cfg.url, cfg.servico, opcoes);
  let pessoa = "";

  beforeAll(async () => {
    const { data, error } = await admin.auth.admin.createUser({
      email: `padroes.${Date.now()}@teste.local`,
      password: "Senha1234",
      email_confirm: true,
      user_metadata: { nome: "Pessoa Padrões", sexo: "masculino", telefone: "+5511956730003", telefone_pais: "BR", maioridade: true },
    });
    if (error) throw error;
    pessoa = data.user.id;
  });

  afterAll(async () => {
    if (pessoa) await admin.auth.admin.deleteUser(pessoa);
  });

  for (const categoria of CATEGORIAS) {
    for (const canal of CANAIS) {
      it(`${categoria} / ${canal}: o banco e o TypeScript concordam`, async () => {
        const { data, error } = await admin.rpc("preferencia_efetiva", { p_perfil: pessoa, p_categoria: categoria, p_canal: canal });
        expect(error).toBeNull();
        expect(data).toBe(PADRAO_DE_PREFERENCIA[categoria][canal]);
      });
    }
  }
});
