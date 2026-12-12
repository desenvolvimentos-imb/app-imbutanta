// Carrega a massa fictícia de medição no Supabase LOCAL (feature 009) e imprime o tamanho dela, que
// entra no perfil de medição.
//
// Uso: npx tsx scripts/auditoria/massa-ficticia.ts
//
// Trava: antes de qualquer comando, o endereço do Supabase em `.env.local` precisa ser local
// (127.0.0.1 ou localhost), e o SQL roda dentro do contêiner local do banco. Idempotente: se a massa já
// está carregada, não faz nada. Para recarregar do zero: `npx supabase db reset`.
import { readFileSync } from "node:fs";
import path from "node:path";
import { lerMassa, psqlLocal, urlDoSupabaseLocal } from "./lib/banco-local";

function principal(): void {
  const destino = urlDoSupabaseLocal(); // recusa tudo que não for o Supabase local
  console.error(`Destino: ${destino} (local)`);

  const sql = readFileSync(path.join(__dirname, "massa-ficticia.sql"), "utf8");
  const { alertas } = psqlLocal(sql);
  for (const linha of alertas.split("\n")) if (linha.includes("NOTICE")) console.error(linha.replace(/^.*NOTICE:\s*/, ""));

  const massa = lerMassa();
  console.log(JSON.stringify(massa));
  console.error(`Tamanho da massa: ${massa.pessoas} pessoas, ${massa.ministerios} ministérios, ${massa.escalas} escalas, ${massa.informativos} informativos.`);
}

principal();
