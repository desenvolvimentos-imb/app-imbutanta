// Medição pontual (fora da CI) do histórico de atividades (029, SC-006 e SC-011): tempo da primeira página de `historico_listar` com 50 000 registros e custo de
// uma ação com gatilho. Tudo roda numa transação que é DESFEITA no fim (nada fica no banco). Exige o Supabase local no ar.
// Uso: npx tsx scripts/auditoria/medir-historico.ts
import { execSync } from "node:child_process";

const container = execSync("docker ps --format '{{.Names}}'", { encoding: "utf8" }).split("\n").find((n) => n.startsWith("supabase_db")) ?? "";
if (!container) throw new Error("Supabase local fora do ar.");

const sql = `
begin;
insert into historico_atividades (criado_em, autor_tipo, area, acao, tipo_item, item_id, nome_item, nome_busca, mudancas)
select now() - (g || ' minutes')::interval, 'sistema', (array['estudos','escalas','avisos','agenda'])[1+g%4], (array['criou','alterou','excluiu'])[1+g%3], 'estudo', g::text, 'Item '||g, 'item '||g, '[]'::jsonb
from generate_series(1,50000) g;
analyze historico_atividades;
select set_config('request.jwt.claims', (select json_build_object('sub', id, 'role','authenticated')::text from perfis where papel='administrador' and situacao='aprovado' limit 1), true);
set local role authenticated;
\\timing on
select count(*) from historico_listar('{}'::jsonb, null, null, 30);
select count(*) from historico_listar('{"area":"estudos","acao":"criou"}'::jsonb, null, null, 30);
select count(*) from historico_listar('{"texto":"item 4999"}'::jsonb, null, null, 30);
select count(*) from historico_listar('{"de":"2026-12-01","ate":"2026-12-31"}'::jsonb, null, null, 30);
rollback;
`;
console.log(execSync(`docker exec -i ${container} psql -U postgres`, { input: sql, encoding: "utf8" }).split("\n").filter((l) => /Time:|ROLLBACK/.test(l)).join("\n"));
