-- 030 / T010: RPCs do estado pessoal da Bíblia (biblia_ler_estado, biblia_aplicar_operacoes, biblia_limpar_meus_dados): porta de consentimento e trava do B-02,
-- grants, validação do lote e do catálogo, conflito/idempotência, geração, paginação, limpeza e isolamento entre pessoas.
-- Só dados fictícios (versão e livro inventados); nenhum texto bíblico. Escrito sem rodar o banco; execução pendente (npm run test:db).
begin;
create extension if not exists pgtap with schema extensions;
select plan(93);

\ir fixtures/relatorios_massa.inc

-- Auxiliares --------------------------------------------------------------------------------------------------------------------------------------

-- Executa como anon (o fixture cobre os atores autenticados). Devolve 'ok:<valor>', 'negado_banco' (42501) ou a mensagem.
create function pg_temp.anon(p_sql text) returns text language plpgsql as $$
declare
  v text;
begin
  reset role;
  perform set_config('request.jwt.claims', '{"role": "anon"}', true);
  set local role anon;
  begin
    execute p_sql into v;
    v := 'ok:' || coalesce(v, '');
  exception when others then
    v := case when sqlstate = '42501' then 'negado_banco' else sqlerrm end;
  end;
  reset role;
  return v;
end $$;

-- Como `exec`, mas o token traz `amr` (entrada recente). p_ts null = token sem carimbo de entrada.
create function pg_temp.exec_amr(p_ator text, p_ts bigint, p_sql text) returns text language plpgsql as $$
declare
  v text;
begin
  reset role;
  perform set_config('request.jwt.claims', json_build_object('sub', pg_temp.ator(p_ator), 'role', 'authenticated',
    'amr', case when p_ts is null then '[]'::json else json_build_array(json_build_object('method', 'password', 'timestamp', p_ts)) end)::text, true);
  set local role authenticated;
  begin
    execute p_sql into v;
    v := 'ok:' || coalesce(v, '');
  exception when others then
    v := case when sqlstate = '42501' then 'negado_banco' else sqlerrm end;
  end;
  reset role;
  return v;
end $$;

-- Geração atual da própria pessoa (lida com a permissão dela: política de leitura própria).
create function pg_temp.g() returns uuid language sql as $$ select geracao from public.biblia_estado_pessoal where pessoa_id = auth.uid() $$;
-- Uuid fictício de operação.
create function pg_temp.u(n integer) returns text language sql immutable as $$ select '00000000-0000-0000-0000-00000e' || lpad(n::text, 6, '0') $$;
-- Instante ISO UTC deslocado em relação a agora.
create function pg_temp.iso(p_desloc interval) returns text language sql stable as $$ select to_char((now() + p_desloc) at time zone 'utc', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') $$;

create function pg_temp.om(p_n integer, p_momento text, p_seq integer, p_cap integer, p_vers integer, p_marcada boolean,
                           p_livro text default 'livro-a', p_versao text default 'versao-ficticia') returns jsonb language sql as $$
  select jsonb_build_object('id', pg_temp.u(p_n), 'tipo', 'definir_marcacao', 'momento', p_momento, 'sequencia', p_seq,
                            'versao', p_versao, 'livro', p_livro, 'capitulo', p_cap, 'versiculo', p_vers, 'marcada', p_marcada) $$;
create function pg_temp.opos(p_n integer, p_momento text, p_seq integer, p_cap integer,
                             p_livro text default 'livro-a', p_versao text default 'versao-ficticia') returns jsonb language sql as $$
  select jsonb_build_object('id', pg_temp.u(p_n), 'tipo', 'definir_posicao', 'momento', p_momento, 'sequencia', p_seq,
                            'versao', p_versao, 'livro', p_livro, 'capitulo', p_cap) $$;
create function pg_temp.opref(p_n integer, p_momento text, p_seq integer, p_versao text default 'versao-ficticia') returns jsonb language sql as $$
  select jsonb_build_object('id', pg_temp.u(p_n), 'tipo', 'definir_preferencia', 'momento', p_momento, 'sequencia', p_seq, 'versao', p_versao) $$;

-- Aplica o lote como o ator e devolve 'ok:aplicada,repetida,...' (resultados em ordem) ou o erro.
create function pg_temp.ap(p_ops jsonb) returns text language sql as $$
  select string_agg(r.value ->> 'resultado', ',' order by r.n)
    from jsonb_array_elements(public.biblia_aplicar_operacoes(pg_temp.g(), p_ops) -> 'resultados') with ordinality r (value, n) $$;
create function pg_temp.ap_como(p_ator text, p_ops jsonb) returns text language sql as $$
  select pg_temp.exec(p_ator, format('select pg_temp.ap(%L::jsonb)', p_ops::text)) $$;
-- Aplica com uma geração dada (para simular fila velha / geração alheia).
create function pg_temp.ap_gen(p_ator text, p_gen uuid, p_ops jsonb) returns text language sql as $$
  select pg_temp.exec(p_ator, format('select public.biblia_aplicar_operacoes(%L, %L::jsonb)::text', p_gen, p_ops::text)) $$;

-- Massa: catálogo fictício (uma versão publicada, uma de rascunho) e decisões de consentimento. Tudo como dono do banco; some no rollback.
insert into public.biblia_catalogos (versao, revisao, nome, edicao, variante, licenca, fonte, verificado_em, atribuicao, estrutura, publicada) values
  ('versao-ficticia', 'r1', 'Versão fictícia', 'Edição fictícia', 'Variante fictícia', 'Licença fictícia', 'Fonte fictícia', '2026-12-01', 'Atribuição fictícia',
   '{"esquema": 1, "livros": [{"livro": "livro-a", "capitulos": [{"capitulo": 1, "numeros": [1, 2, 3]}, {"capitulo": 2, "numeros": [1, 2]}]}]}'::jsonb, true),
  ('versao-rascunho', 'r1', 'Rascunho fictício', 'Edição fictícia', 'Variante fictícia', 'Licença fictícia', 'Fonte fictícia', '2026-12-01', 'Atribuição fictícia',
   '{"esquema": 1, "livros": [{"livro": "livro-a", "capitulos": [{"capitulo": 1, "numeros": [1]}]}]}'::jsonb, false);
insert into public.biblia_consentimentos (perfil_id, decisao, versao_do_aviso) values
  (pg_temp.ator('PX'), 'aceito', 1), (pg_temp.ator('ADM'), 'aceito', 1), (pg_temp.ator('LZ'), 'aceito', 1),
  (pg_temp.ator('LX'), 'recusado', 1), (pg_temp.ator('ENT'), 'retirado', 1), (pg_temp.ator('PZ'), 'aceito', 2);
create temp table _guarda (k text primary key, v uuid);

-- Estrutura, grants e forma ------------------------------------------------------------------------------------------------------------------------
select is(public.biblia_coleta_liberada(), true, 'a trava do B-02 vem ABERTA (decisão de Arthur); o que protege é o aceite específico');
-- Fecha a trava SÓ nesta transação para continuar provando o mecanismo de porta fechada (o rollback restaura a função da migração).
create or replace function public.biblia_coleta_liberada() returns boolean language sql stable set search_path = '' as $$ select false $$;
select ok(has_function_privilege('authenticated', 'public.biblia_ler_estado(uuid,bigint,jsonb)', 'execute')
      and has_function_privilege('authenticated', 'public.biblia_aplicar_operacoes(uuid,jsonb)', 'execute')
      and has_function_privilege('authenticated', 'public.biblia_limpar_meus_dados()', 'execute'), 'authenticated executa as três RPCs');
select ok(not has_function_privilege('anon', 'public.biblia_ler_estado(uuid,bigint,jsonb)', 'execute')
      and not has_function_privilege('anon', 'public.biblia_aplicar_operacoes(uuid,jsonb)', 'execute')
      and not has_function_privilege('anon', 'public.biblia_limpar_meus_dados()', 'execute'), 'anon não executa nenhuma das três');
select ok(not has_function_privilege('service_role', 'public.biblia_ler_estado(uuid,bigint,jsonb)', 'execute')
      and not has_function_privilege('service_role', 'public.biblia_aplicar_operacoes(uuid,jsonb)', 'execute')
      and not has_function_privilege('service_role', 'public.biblia_limpar_meus_dados()', 'execute'), 'service_role não executa nenhuma das três');
select ok(not has_function_privilege('authenticated', 'public.biblia_coleta_liberada()', 'execute')
      and not has_function_privilege('authenticated', 'public.biblia_exigir_coleta()', 'execute')
      and not has_function_privilege('authenticated', 'public.biblia_versao_atual_do_aviso()', 'execute')
      and not has_function_privilege('anon', 'public.biblia_exigir_coleta()', 'execute'), 'auxiliares internos não são chamáveis pela API');
select is((select count(*) from pg_proc p where p.pronamespace = 'public'::regnamespace
            and p.proname in ('biblia_ler_estado', 'biblia_aplicar_operacoes', 'biblia_limpar_meus_dados', 'biblia_exigir_coleta')
            and p.prosecdef is distinct from (p.proname <> 'biblia_exigir_coleta')), 0::bigint, 'as três RPCs são SECURITY DEFINER (o auxiliar de porta não é)');
select is((select count(*) from pg_proc p where p.pronamespace = 'public'::regnamespace
            and p.proname in ('biblia_ler_estado', 'biblia_aplicar_operacoes', 'biblia_limpar_meus_dados', 'biblia_exigir_coleta',
                              'biblia_coleta_liberada', 'biblia_versao_atual_do_aviso', 'biblia_instante_iso')
            and not exists (select 1 from unnest(p.proconfig) c where c like 'search_path=%' and c not like '%public%')), 0::bigint,
  'todas têm search_path fixo e sem public (nomes qualificados)');
select is((select count(*) from pg_proc p, unnest(p.proargnames) a where p.pronamespace = 'public'::regnamespace
            and p.proname in ('biblia_ler_estado', 'biblia_aplicar_operacoes', 'biblia_limpar_meus_dados') and a ~* 'pessoa|perfil|titular|usuario|user'),
  0::bigint, 'nenhuma RPC recebe id de pessoa');

-- Porta fechada (trava do B-02) ---------------------------------------------------------------------------------------------------------------------
select is(pg_temp.exec('PX', 'select public.biblia_ler_estado(null, 0, null)::text'), 'coleta_nao_liberada', 'com a trava fechada, ler estado é recusado mesmo com aceite ativo');
select is(pg_temp.exec('PX', $$select public.biblia_aplicar_operacoes(gen_random_uuid(), '[]'::jsonb)::text$$), 'coleta_nao_liberada',
  'com a trava fechada, aplicar é recusado mesmo com aceite ativo');
select is((select count(*) from public.biblia_estado_pessoal), 0::bigint, 'nenhuma linha foi criada com a trava fechada');
select is(pg_temp.anon('select public.biblia_ler_estado(null, 0, null)::text'), 'negado_banco', 'anônimo: ler estado negado no banco');
select is(pg_temp.anon($$select public.biblia_aplicar_operacoes(gen_random_uuid(), '[]'::jsonb)::text$$), 'negado_banco', 'anônimo: aplicar negado no banco');
select is(pg_temp.anon('select public.biblia_limpar_meus_dados()::text'), 'negado_banco', 'anônimo: limpar negado no banco');

-- Reabre a trava dentro desta transação (como na migração) e exercita o consentimento.
create or replace function public.biblia_coleta_liberada() returns boolean language sql stable set search_path = '' as $$ select true $$;

select is(pg_temp.exec('LX', 'select public.biblia_ler_estado(null, 0, null)::text'), 'coleta_nao_liberada', 'recusou: ler estado recusado');
select is(pg_temp.exec('REB', $$select public.biblia_aplicar_operacoes(gen_random_uuid(), '[]'::jsonb)::text$$), 'coleta_nao_liberada', 'sem decisão: aplicar recusado');
select is(pg_temp.exec('ENT', 'select public.biblia_ler_estado(null, 0, null)::text'), 'coleta_nao_liberada', 'retirou o consentimento: ler estado recusado');
select is(pg_temp.exec('PZ', 'select public.biblia_ler_estado(null, 0, null)::text'), 'coleta_nao_liberada', 'aceite de OUTRA versão do aviso não vale');
select is((select count(*) from public.biblia_estado_pessoal), 0::bigint, 'nenhuma linha criada para quem não tem aceite ativo');

-- Leitura inicial ------------------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.exec('PX', $$select (public.biblia_ler_estado(null, 0, null) - 'geracao' - 'hora_servidor')::text$$),
  'ok:{"estado": null, "marcacoes": [], "reiniciar": false, "revisao_ate": 0, "proximo_cursor": null}', 'primeira leitura autorizada: controle e nada mais');
select is((select count(*) from public.biblia_estado_pessoal where pessoa_id = pg_temp.ator('PX')), 1::bigint, 'a linha pessoal nasce na primeira leitura autorizada');
select is(pg_temp.exec('PX', 'select (public.biblia_ler_estado(pg_temp.g(), 0, null) ->> $$geracao$$) = pg_temp.g()::text'), 'ok:true', 'a geração devolvida é a gravada e estável');
select is(pg_temp.exec('PX', 'select (public.biblia_ler_estado(gen_random_uuid(), 0, null) ->> $$reiniciar$$)'), 'ok:true', 'geração divergente: reiniciar = true');
select is(pg_temp.exec('PX', 'select (public.biblia_ler_estado(gen_random_uuid(), 0, null) -> $$marcacoes$$) is null'), 'ok:true', 'reiniciar não devolve dados');
select is(pg_temp.exec('PX', 'select (public.biblia_ler_estado(null, 5, null) ->> $$reiniciar$$)'), 'ok:true', 'sem geração conhecida mas com revisão: reiniciar');

-- Aplicar: caminho feliz, replay e conflito ------------------------------------------------------------------------------------------------------
select is(pg_temp.ap_como('PX', jsonb_build_array(pg_temp.om(1, '2026-06-10T12:00:00Z', 1, 1, 1, true), pg_temp.opos(2, '2026-06-10T12:00:01Z', 2, 2),
                                                     pg_temp.opref(3, '2026-06-10T12:00:02Z', 3))),
  'ok:aplicada,aplicada,aplicada', 'lote válido aplica marcação, posição e preferência');
select is((select (revisao, versao_padrao, posicao_livro, posicao_capitulo)::text from public.biblia_estado_pessoal where pessoa_id = pg_temp.ator('PX')),
  '(1,versao-ficticia,livro-a,2)', 'uma revisão por lote; estado gravado');
select is((select (marcada, revisao, operacao_id)::text from public.biblia_marcacoes where pessoa_id = pg_temp.ator('PX')),
  '(t,1,' || pg_temp.u(1) || ')', 'a marcação recebeu a revisão do lote');
select is(pg_temp.ap_como('PX', jsonb_build_array(pg_temp.om(1, '2026-06-10T12:00:00Z', 1, 1, 1, true), pg_temp.opos(2, '2026-06-10T12:00:01Z', 2, 2),
                                                     pg_temp.opref(3, '2026-06-10T12:00:02Z', 3))),
  'ok:repetida,repetida,repetida', 'reenviar o mesmo lote é idempotente (repetida)');
select is((select revisao from public.biblia_estado_pessoal where pessoa_id = pg_temp.ator('PX')), 1::bigint, 'repetida não anda a revisão');
select is(pg_temp.ap_como('PX', jsonb_build_array(pg_temp.om(4, '2026-06-10T11:00:00Z', 9, 1, 1, false))), 'ok:superada', 'operação mais antiga do mesmo alvo é superada');
select is(pg_temp.ap_como('PX', jsonb_build_array(pg_temp.om(5, '2026-06-10T13:00:00Z', 1, 1, 1, false))), 'ok:aplicada', 'operação mais nova vence e grava o tombstone');
select is((select (marcada, revisao)::text from public.biblia_marcacoes where pessoa_id = pg_temp.ator('PX')), '(f,2)', 'desmarcação retida (marcada=false) com a nova revisão');
select is(pg_temp.ap_como('PX', jsonb_build_array(pg_temp.om(1, '2026-06-10T12:00:00Z', 1, 1, 1, true))), 'ok:superada', 'replay da marcação antiga não ressuscita o tombstone');
select is(pg_temp.ap_como('PX', jsonb_build_array(pg_temp.om(6, '2026-06-10T13:00:00Z', 1, 1, 1, true))), 'ok:aplicada', 'empate de momento/sequência: maior id vence');
select is(pg_temp.ap_como('PX', jsonb_build_array(pg_temp.om(2, '2026-06-10T13:00:00Z', 1, 1, 1, false))), 'ok:superada', 'empate de momento/sequência: menor id perde');
select is(pg_temp.ap_como('PX', jsonb_build_array(pg_temp.om(6, '2026-06-10T13:00:00Z', 1, 1, 1, false))), 'lote_invalido', 'mesmo id para outra intenção é recusado');
select is(pg_temp.ap_como('PX', jsonb_build_array(pg_temp.om(7, '2026-06-10T10:00:00Z', 1, 1, 2, false))), 'ok:aplicada', 'desmarcar o nunca marcado grava tombstone');
select is(pg_temp.ap_como('PX', jsonb_build_array(pg_temp.om(8, '2026-06-10T09:00:00Z', 1, 1, 2, true))), 'ok:superada', 'marcação mais antiga que o tombstone não vence');
select is(pg_temp.ap_como('PX', jsonb_build_array(pg_temp.opos(9, '2026-06-10T11:00:00Z', 1, 1), pg_temp.opref(10, '2026-06-10T14:00:00Z', 1))),
  'ok:superada,aplicada', 'posição e preferência têm relógios independentes');

-- Lotes inválidos: erro e nenhuma escrita parcial ----------------------------------------------------------------------------------------------------
create function pg_temp.estado_px() returns text language sql as $$
  select (e.revisao, (select count(*) from public.biblia_marcacoes m where m.pessoa_id = e.pessoa_id))::text from public.biblia_estado_pessoal e where e.pessoa_id = pg_temp.ator('PX') $$;
select is(pg_temp.ap_como('PX', '[]'::jsonb), 'lote_invalido', 'lote vazio');
select is(pg_temp.ap_como('PX', (select jsonb_agg(pg_temp.om(100 + n, '2026-06-10T12:00:00Z', n, 1, 3, true)) from generate_series(1, 101) n)), 'lote_invalido', 'mais de 100 operações');
select is(pg_temp.ap_como('PX', jsonb_build_array(jsonb_build_object('lixo', repeat('a', 70000)))), 'lote_invalido', 'mais de 64 KiB');
select is(pg_temp.ap_como('PX', jsonb_build_array(pg_temp.om(11, '2026-06-10T12:00:00Z', 1, 1, 3, true) || '{"pessoa_id": "00000000-0000-0000-0000-000000000001"}'::jsonb)),
  'lote_invalido', 'campo extra (id de outra pessoa) é recusado');
select is(pg_temp.ap_como('PX', jsonb_build_array(pg_temp.om(12, '2026-06-10T12:00:00Z', 1, 1, 3, true) || '{"texto": "qualquer"}'::jsonb)),
  'lote_invalido', 'campo de texto é recusado');
select is(pg_temp.ap_como('PX', jsonb_build_array(pg_temp.om(13, '2026-06-10T12:00:00Z', 1, 1, 3, true) || '{"tipo": "alternar"}'::jsonb)), 'lote_invalido', 'tipo desconhecido');
select is(pg_temp.ap_como('PX', jsonb_build_array(pg_temp.om(14, '2026-06-10T12:00:00Z', 1, 1, 3, true), pg_temp.om(14, '2026-06-10T12:00:00Z', 1, 1, 3, true))),
  'lote_invalido', 'id repetido no lote');
select is(pg_temp.ap_como('PX', jsonb_build_array(pg_temp.om(15, '2026-12-10 12:00:00', 1, 1, 3, true))), 'lote_invalido', 'instante sem formato UTC ISO');
select is(pg_temp.ap_como('PX', jsonb_build_array(pg_temp.om(16, '2026-06-10T12:00:00Z', -1, 1, 3, true))), 'lote_invalido', 'sequência negativa');
select is(pg_temp.ap_como('PX', jsonb_build_array(pg_temp.om(17, '2026-13-40T12:00:00Z', 1, 1, 3, true))), 'lote_invalido', 'data impossível');
select is(pg_temp.ap_como('PX', jsonb_build_array(pg_temp.om(18, pg_temp.iso(interval '10 minutes'), 1, 1, 3, true))), 'relogio_invalido', 'instante além de 5 minutos no futuro');
select is(pg_temp.ap_como('PX', jsonb_build_array(pg_temp.om(19, pg_temp.iso(interval '4 minutes'), 1, 1, 3, true))), 'ok:aplicada', 'até 5 minutos de adiantamento é aceito');
select is(pg_temp.ap_como('PX', jsonb_build_array(pg_temp.om(20, '2026-06-10T12:00:00Z', 1, 9, 1, true))), 'referencia_invalida', 'capítulo inexistente no catálogo');
select is(pg_temp.ap_como('PX', jsonb_build_array(pg_temp.om(21, '2026-06-10T12:00:00Z', 1, 2, 3, true))), 'referencia_invalida', 'versículo inexistente no catálogo');
select is(pg_temp.ap_como('PX', jsonb_build_array(pg_temp.om(22, '2026-06-10T12:00:00Z', 1, 1, 1, true, 'livro-z'))), 'referencia_invalida', 'livro inexistente no catálogo');
select is(pg_temp.ap_como('PX', jsonb_build_array(pg_temp.opos(23, '2026-06-10T12:00:00Z', 1, 7))), 'referencia_invalida', 'posição em capítulo inexistente');
select is(pg_temp.ap_como('PX', jsonb_build_array(pg_temp.om(24, '2026-06-10T12:00:00Z', 1, 1, 1, true, 'livro-a', 'versao-rascunho'))), 'versao_indisponivel', 'versão não publicada');
select is(pg_temp.ap_como('PX', jsonb_build_array(pg_temp.opref(25, '2026-06-10T12:00:00Z', 1, 'versao-inexistente'))), 'versao_indisponivel', 'preferência por versão inexistente');
select is(pg_temp.ap_como('PX', jsonb_build_array(pg_temp.om(26, '2026-06-11T12:00:00Z', 1, 2, 1, true), pg_temp.om(27, '2026-06-11T12:00:00Z', 1, 9, 9, true))),
  'referencia_invalida', 'lote com uma operação inválida falha inteiro');
select is(pg_temp.estado_px(), '(6,3)', 'nada do lote inválido foi gravado (revisão e contagem só refletem os lotes válidos)');
select is(pg_temp.ap_gen('PX', gen_random_uuid(), jsonb_build_array(pg_temp.om(28, '2026-06-10T12:00:00Z', 1, 1, 3, true))), 'geracao_obsoleta', 'geração desconhecida é rejeitada');
select is(pg_temp.ap_gen('PX', null, jsonb_build_array(pg_temp.om(29, '2026-06-10T12:00:00Z', 1, 1, 3, true))), 'geracao_obsoleta', 'geração nula é rejeitada');

-- Isolamento entre pessoas ---------------------------------------------------------------------------------------------------------------------------
select is(pg_temp.exec('ADM', 'select (public.biblia_ler_estado(null, 0, null) -> $$marcacoes$$)::text'), 'ok:[]', 'administrador, lendo, vê só o próprio estado (vazio)');
insert into _guarda select 'px', geracao from public.biblia_estado_pessoal where pessoa_id = pg_temp.ator('PX');
select is(pg_temp.ap_gen('ADM', (select v from _guarda where k = 'px'), jsonb_build_array(pg_temp.om(30, '2026-06-10T12:00:00Z', 1, 1, 3, true))),
  'geracao_obsoleta', 'a geração de outra pessoa não grava nada para quem a usa');
select is(pg_temp.ap_como('ADM', jsonb_build_array(pg_temp.om(31, '2026-06-10T12:00:00Z', 1, 2, 2, true))), 'ok:aplicada', 'administrador grava a própria marcação');
select is((select count(*) from public.biblia_marcacoes where pessoa_id = pg_temp.ator('PX') and capitulo = 2), 0::bigint, 'a gravação do administrador não tocou nos dados de PX');

-- Paginação e cursor (LZ: massa direta, 502 marcações na revisão 1 e uma na revisão 2) --------------------------------------------------------------
insert into public.biblia_estado_pessoal (pessoa_id, revisao) values (pg_temp.ator('LZ'), 2);
insert into public.biblia_marcacoes (pessoa_id, versao, livro, capitulo, versiculo, marcada, momento, sequencia, operacao_id, revisao)
select pg_temp.ator('LZ'), 'versao-ficticia', 'livro-a', n, 1, true, '2026-12-10 12:00+00', n, ('00000000-0000-0000-0000-' || lpad((900000 + n)::text, 12, '0'))::uuid,
       case when n <= 502 then 1 else 2 end
  from generate_series(1, 503) n;
select is(pg_temp.exec('LZ', $$select jsonb_array_length(public.biblia_ler_estado(pg_temp.g(), 0, null) -> 'marcacoes')::text$$), 'ok:500', 'a primeira página traz 500 marcações');
select is(pg_temp.exec('LZ', $$select (public.biblia_ler_estado(pg_temp.g(), 0, null) -> 'proximo_cursor') is not null$$), 'ok:true', 'e devolve o próximo cursor');
select is(pg_temp.exec('LZ', $$select jsonb_array_length(public.biblia_ler_estado(pg_temp.g(), 0, public.biblia_ler_estado(pg_temp.g(), 0, null) -> 'proximo_cursor') -> 'marcacoes')::text$$),
  'ok:3', 'a segunda página traz o resto (sem repetir nem perder nenhuma)');
select is(pg_temp.exec('LZ', $$select (public.biblia_ler_estado(pg_temp.g(), 0, public.biblia_ler_estado(pg_temp.g(), 0, null) -> 'proximo_cursor') -> 'proximo_cursor') = 'null'::jsonb$$),
  'ok:true', 'sem próxima página, o cursor termina');
select is(pg_temp.exec('LZ', $$select jsonb_array_length(public.biblia_ler_estado(pg_temp.g(), 1, null) -> 'marcacoes')::text$$), 'ok:1', 'incremental: só o que passou da revisão consumida (revisão 1)');
select is(pg_temp.exec('LZ', $$select (public.biblia_ler_estado(pg_temp.g(), 2, null) -> 'marcacoes')::text$$), 'ok:[]', 'em dia: sem marcações');
select is(pg_temp.exec('LZ', $$select (public.biblia_ler_estado(pg_temp.g(), 1, null) -> 'marcacoes' -> 0 ->> 'capitulo')$$), 'ok:503', 'desde a revisão 1 vem a da revisão 2');
select is(pg_temp.exec('LZ', $$select public.biblia_ler_estado(pg_temp.g(), 3, null)::text$$), 'cursor_invalido', 'p_desde acima da revisão do servidor');
select is(pg_temp.exec('LZ', $$select public.biblia_ler_estado(pg_temp.g(), -1, null)::text$$), 'cursor_invalido', 'p_desde negativo');
select is(pg_temp.exec('LZ', $$select public.biblia_ler_estado(pg_temp.g(), 0, '{"x": 1}'::jsonb)::text$$), 'cursor_invalido', 'cursor com chaves fora do formato');
select is(pg_temp.exec('LZ', $$select public.biblia_ler_estado(pg_temp.g(), 0, '"texto"'::jsonb)::text$$), 'cursor_invalido', 'cursor que não é objeto');
select is(pg_temp.exec('LZ', $$select public.biblia_ler_estado(pg_temp.g(), 0,
    (public.biblia_ler_estado(pg_temp.g(), 0, null) -> 'proximo_cursor') || jsonb_build_object('geracao', gen_random_uuid()))::text$$),
  'cursor_invalido', 'cursor de outra geração');
select is(pg_temp.exec('LZ', $$select public.biblia_ler_estado(pg_temp.g(), 0,
    (public.biblia_ler_estado(pg_temp.g(), 0, null) -> 'proximo_cursor') || jsonb_build_object('versao', 'Versao; drop table x'))::text$$),
  'cursor_invalido', 'cursor com valor que não é identificador');

-- Limpar --------------------------------------------------------------------------------------------------------------------------------------------
insert into _guarda select 'px_antes', geracao from public.biblia_estado_pessoal where pessoa_id = pg_temp.ator('PX');
select is(pg_temp.exec('PX', 'select public.biblia_limpar_meus_dados()::text'), 'negado_banco', 'limpar sem entrada recente (token sem carimbo) é negado no banco');
select is(pg_temp.exec_amr('PX', extract(epoch from now() - interval '20 minutes')::bigint, 'select public.biblia_limpar_meus_dados()::text'), 'negado_banco',
  'limpar com entrada de 20 minutos atrás é negado');
select is((select count(*) from public.biblia_marcacoes where pessoa_id = pg_temp.ator('PX')), 3::bigint, 'a limpeza negada não apagou nada');
select is(pg_temp.exec_amr('PX', extract(epoch from now() - interval '2 minutes')::bigint, $$select (public.biblia_limpar_meus_dados() ->> 'revisao')$$), 'ok:0',
  'limpar com entrada recente funciona e zera a revisão');
select is((select (count(*) filter (where m.pessoa_id is not null), bool_and(e.versao_padrao is null and e.posicao_versao is null and e.revisao = 0
              and e.geracao is distinct from (select v from _guarda where k = 'px_antes')))::text
            from public.biblia_estado_pessoal e left join public.biblia_marcacoes m on m.pessoa_id = e.pessoa_id where e.pessoa_id = pg_temp.ator('PX')),
  '(0,t)', 'marcações e tombstones sumiram, posição/preferência zeradas, geração nova; a linha técnica ficou');
select is((select count(*) from public.biblia_marcacoes where pessoa_id = pg_temp.ator('ADM')), 1::bigint, 'a limpeza de PX não tocou nos dados de ADM');
select is(pg_temp.ap_gen('PX', (select v from _guarda where k = 'px_antes'), jsonb_build_array(pg_temp.om(40, '2026-06-10T12:00:00Z', 1, 1, 1, true))),
  'geracao_obsoleta', 'fila da geração anterior não ressuscita dados');
select is(pg_temp.exec('PX', format('select (public.biblia_ler_estado(%L, 0, null) ->> $$reiniciar$$)', (select v from _guarda where k = 'px_antes'))),
  'ok:true', 'o aparelho com geração velha é mandado reiniciar');
select is(pg_temp.exec_amr('PX', extract(epoch from now())::bigint, $$select (public.biblia_limpar_meus_dados() ->> 'revisao')$$), 'ok:0', 'um retry limpa de novo sem erro');
select is(pg_temp.ap_como('PX', jsonb_build_array(pg_temp.om(41, '2026-06-10T12:00:00Z', 1, 1, 1, true))), 'ok:aplicada', 'depois da limpeza, a nova geração aceita gravação');

-- Limpar vale mesmo sem consentimento ativo e não cria linha para quem nunca gravou.
insert into public.biblia_estado_pessoal (pessoa_id, revisao) values (pg_temp.ator('ENT'), 1);
insert into public.biblia_marcacoes (pessoa_id, versao, livro, capitulo, versiculo, marcada, momento, sequencia, operacao_id, revisao)
values (pg_temp.ator('ENT'), 'versao-ficticia', 'livro-a', 1, 1, true, '2026-12-10 12:00+00', 1, '00000000-0000-0000-0000-00000e900001', 1);
select is(pg_temp.exec_amr('ENT', extract(epoch from now())::bigint, 'select (public.biblia_limpar_meus_dados() ->> $$revisao$$)'), 'ok:0', 'quem retirou o consentimento ainda apaga os próprios dados');
select is((select count(*) from public.biblia_marcacoes where pessoa_id = pg_temp.ator('ENT')), 0::bigint, 'e as marcações dele sumiram');
select is(pg_temp.exec_amr('REB', extract(epoch from now())::bigint, 'select (public.biblia_limpar_meus_dados() ->> $$geracao$$) is null'), 'ok:true', 'sem linha, limpar não tem o que apagar');
select is((select count(*) from public.biblia_estado_pessoal where pessoa_id = pg_temp.ator('REB')), 0::bigint, 'e não cria linha');

select * from finish();
rollback;
