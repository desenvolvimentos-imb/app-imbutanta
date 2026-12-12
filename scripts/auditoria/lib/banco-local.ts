// Acesso ao Postgres do Supabase LOCAL para os instrumentos da auditoria (feature 009).
//
// Trava de segurança (a mesma ideia de `scripts/louvor/destino-local.ts`, reaproveitada): antes de
// qualquer comando, o endereço do Supabase em `.env.local` precisa ser 127.0.0.1 ou localhost; e o
// comando só roda DENTRO do contêiner local do banco (`docker exec`), que por definição é local. Nada
// aqui fala com desenvolvimento online nem com produção.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { validarDestinoLocal } from "../../louvor/destino-local";
import type { Massa } from "./perfil";

export const RAIZ = path.resolve(__dirname, "..", "..", "..");

/** Endereço do Supabase em `.env.local`, recusado se não for o local. */
export function urlDoSupabaseLocal(): string {
  const texto = readFileSync(path.join(RAIZ, ".env.local"), "utf8");
  const bruto = texto.match(/^NEXT_PUBLIC_SUPABASE_URL=(.*)$/m)?.[1]?.trim().replace(/^["']|["']$/g, "");
  return validarDestinoLocal(bruto);
}

function nomeDoContainer(): string {
  const toml = readFileSync(path.join(RAIZ, "supabase", "config.toml"), "utf8");
  const projeto = toml.match(/^project_id\s*=\s*"([^"]+)"/m)?.[1];
  if (!projeto) throw new Error("project_id não encontrado em supabase/config.toml");
  return `supabase_db_${projeto}`;
}

export type SaidaDoPsql = { saida: string; alertas: string };

/**
 * Roda SQL como superusuário no banco local. A saída vem sem formatação (`-At`, uma linha por registro,
 * campos separados por `|`). Para o plano de consulta com papel `authenticated`, o próprio SQL faz
 * `set local role` dentro de uma transação.
 */
export function psqlLocal(sql: string): SaidaDoPsql {
  urlDoSupabaseLocal(); // trava: só o Supabase LOCAL
  const r = spawnSync(
    "docker",
    ["exec", "-i", nomeDoContainer(), "psql", "-U", "postgres", "-d", "postgres", "-X", "-q", "-At", "-v", "ON_ERROR_STOP=1"],
    { input: sql, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
  );
  if (r.status !== 0) throw new Error(`psql falhou (código ${r.status}):\n${r.stderr || r.stdout}`);
  return { saida: r.stdout, alertas: r.stderr };
}

/** Tamanho da massa de dados do banco local (vai para o perfil de medição). */
export function lerMassa(): Massa {
  const { saida } = psqlLocal(
    "select (select count(*) from public.perfis), (select count(*) from public.ministerios), (select count(*) from public.escalas), (select count(*) from public.informativos);",
  );
  const [pessoas, ministerios, escalas, informativos] = saida.trim().split("|").map(Number);
  return { pessoas, ministerios, escalas, informativos };
}
