// T037 (020, convergência): o resumo de 12 meses responde em até 2 s com a base local (SC de desempenho). Sessões reais, dados fictícios.
import { execSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";
import { expect, it } from "vitest";
import { montarMatrizEstudos } from "../e2e/ajuda/estudos";
import { SENHA } from "../e2e/ajuda/informativos";

it("relatorio_resumo de 12 meses e a visão geral respondem em até 2 s", async () => {
  const s = execSync("npx supabase status -o env", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const pega = (n: string) => s.match(new RegExp(`^${n}="?([^"\\n]+)"?$`, "m"))?.[1] ?? "";
  const m = await montarMatrizEstudos();
  const cli = createClient(pega("API_URL"), pega("ANON_KEY"), { auth: { persistSession: false, autoRefreshToken: false } });
  await cli.auth.signInWithPassword({ email: m.atores.ADM.email, password: SENHA });
  const args = { p_de: "2026-01-01", p_ate: "2026-12-31" };
  for (const chamada of [() => cli.rpc("relatorio_resumo", { p_ministerio: m.ministerios.X.id, ...args }), () => cli.rpc("relatorio_visao_geral", args)]) {
    const t = Date.now();
    const { error } = await chamada();
    expect(error).toBeNull();
    expect(Date.now() - t).toBeLessThan(2000);
  }
});
