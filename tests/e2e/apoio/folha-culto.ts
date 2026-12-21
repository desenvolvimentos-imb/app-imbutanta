import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { criarCatalogo, type EstruturaVersao } from "../../../src/lib/biblia/catalogo";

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
  const fixture = readFileSync(new URL("../../../supabase/tests/fixtures/folha_culto.inc", import.meta.url), "utf8");
  sqlFolhaLocal(`begin; ${removerMassa} ${fixture} commit;`);
}

export function limparMatrizFolha() {
  sqlFolhaLocal(`begin; ${removerMassa} commit;`);
}

const versaoFicticia: EstruturaVersao = {
  versao: "folha-ficticia",
  livros: [{ livro: "joao", capitulos: [{ capitulo: 3, numeros: [16] }] }],
};

export function catalogoFolhaTeste(estado: "publicado" | "vazio") {
  return criarCatalogo(estado === "publicado" ? [versaoFicticia] : []);
}

export function prepararFolhasE2e(estado: "publicado" | "vazio") {
  prepararMatrizFolha();
  const publicadas: { versao: string; revisao: string }[] = JSON.parse(sqlFolhaLocal(`
    select coalesce(jsonb_agg(jsonb_build_object('versao', versao, 'revisao', revisao)), '[]')
    from public.biblia_catalogos where publicada and versao <> 'folha-ficticia';
  `));
  try {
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

    update public.biblia_catalogos set publicada = false where publicada and versao <> 'folha-ficticia';
    insert into public.biblia_catalogos (versao, revisao, nome, edicao, variante, licenca, fonte, verificado_em, atribuicao, estrutura, publicada)
    values ('folha-ficticia', '1', 'Versão fictícia', 'Teste', 'Sintética', 'Fixture', 'Fixture', current_date, 'Fixture',
            '${JSON.stringify({ esquema: 1, livros: versaoFicticia.livros })}', ${estado === "publicado"})
    on conflict (versao, revisao) do update set publicada = excluded.publicada;
    commit;
    `);
  } catch (erro) {
    limparMatrizFolha();
    throw erro;
  }
  return {
    tipico: idFolha(51), longo: idFolha(52), restrito: idFolha(53),
    catalogo: catalogoFolhaTeste(estado),
    limpar() {
      limparMatrizFolha();
      // A revisão publicada é imutável. Despublicar antes de remover só a revisão fictícia.
      const revisoes = JSON.stringify(publicadas).replaceAll("'", "''");
      sqlFolhaLocal(`
        begin;
        update public.biblia_catalogos set publicada = false where versao = 'folha-ficticia';
        delete from public.biblia_catalogos where versao = 'folha-ficticia';
        update public.biblia_catalogos c set publicada = true
        from jsonb_to_recordset('${revisoes}'::jsonb) as anterior(versao text, revisao text)
        where c.versao = anterior.versao and c.revisao = anterior.revisao;
        commit;
      `);
    },
  };
}
