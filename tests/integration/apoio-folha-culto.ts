import { execFileSync } from "node:child_process";
import { createClient } from "@supabase/supabase-js";
import { emailFolha, senhaFolha } from "../e2e/apoio/folha-culto";

let config: { url: string; anon: string } | undefined;

function configLocal() {
  if (config) return config;
  const pasta = process.env.FOLHA_PASTA_SUPABASE;
  const args = ["supabase", "status", "-o", "env", ...(pasta ? ["--workdir", pasta] : [])];
  const vars = execFileSync("npx", args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  const ler = (nome: string) => vars.match(new RegExp(`^${nome}="?([^"\\n]+)"?$`, "m"))?.[1] ?? "";
  const url = ler("API_URL");
  if (new URL(url).hostname !== "127.0.0.1") throw new Error("A matriz da Folha exige o Supabase local");
  config = { url, anon: ler("ANON_KEY") };
  return config;
}

export function clienteFolha() {
  const { url, anon } = configLocal();
  return createClient(url, anon, { auth: { persistSession: false, autoRefreshToken: false } });
}

export async function entrarNaFolha(pessoa: number, cliente = clienteFolha()) {
  if (pessoa === 0) return cliente;
  const { error } = await cliente.auth.signInWithPassword({ email: emailFolha(pessoa), password: senhaFolha });
  if (error) throw error;
  return cliente;
}

