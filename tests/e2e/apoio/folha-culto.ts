import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

export const senhaFolha = "FolhaTeste1234";
export const emailFolha = (pessoa: number) => `folha-${pessoa}@teste.local`;
export const idFolha = (numero: number) => `03100000-0000-0000-0000-${String(numero).padStart(12, "0")}`;

export function sqlFolhaLocal(sql: string) {
  const projeto = process.env.FOLHA_PROJETO_LOCAL ?? "app-imbutanta";
  return execFileSync("docker", [
    "exec", "-i", `supabase_db_${projeto}`, "psql", "-X", "-qAt", "-U", "postgres", "-v", "ON_ERROR_STOP=1",
  ], { input: sql, encoding: "utf8" }).trim();
}

const removerMassa = `
  delete from public.eventos where id::text like '03100000-%';
  delete from public.escalas where id::text like '03100000-%';
  delete from public.funcoes_ministerio where id::text like '03100000-%';
  update public.ministerios set ativo = false, desativado_em = now() where id::text like '03100000-%';
  delete from auth.users where id::text like '03100000-%';
  delete from public.saidas_ministerio where ministerio_id::text like '03100000-%';
  delete from public.ministerios where id::text like '03100000-%';
`;

export function prepararMatrizFolha() {
  const fixture = readFileSync("supabase/tests/fixtures/folha_culto.inc", "utf8");
  sqlFolhaLocal(`begin; ${removerMassa} ${fixture} commit;`);
}

export function limparMatrizFolha() {
  sqlFolhaLocal(`begin; ${removerMassa} commit;`);
}

export function prepararFolhasE2e() {
  prepararMatrizFolha();
  sqlFolhaLocal(`
    begin;
    insert into public.escalas (id, ministerio_id, evento, data, horario, situacao, culto_ocorrencia_id)
    select format('03100000-0000-0000-0000-%s', lpad((n + 90)::text, 12, '0'))::uuid,
           ministerio_id, 'Escala fictícia extra ' || n, data, horario, 'publicada', culto_ocorrencia_id
    from public.escalas cross join generate_series(1, 2) n where id = '${idFolha(61)}';

    insert into public.ordens_culto (ocorrencia_id, situacao, versao, publicada_em)
    values ('${idFolha(51)}', 'publicada', 1, now()), ('${idFolha(52)}', 'em_edicao', 1, null),
           ('${idFolha(53)}', 'publicada', 1, now());

    insert into public.momentos_culto (ocorrencia_id, posicao, titulo, observacao)
    select ocorrencia_id, n, 'Momento fictício ' || n, 'Leitura: João 3:16'
    from public.ordens_culto
    cross join lateral generate_series(1, case when ocorrencia_id = '${idFolha(52)}' then 25 else 10 end) n
    where ocorrencia_id in ('${idFolha(51)}', '${idFolha(52)}', '${idFolha(53)}');
    insert into public.ordens_culto (ocorrencia_id, versao)
    values ('${idFolha(54)}', 1);

    insert into public.momentos_culto (ocorrencia_id, posicao, titulo)
    select '${idFolha(54)}', n, 'Momento anterior ' || n
    from generate_series(1, 8) n;
    commit;
  `);
  return { tipico: idFolha(51), longo: idFolha(52), restrito: idFolha(53), limpar: limparMatrizFolha };
}
