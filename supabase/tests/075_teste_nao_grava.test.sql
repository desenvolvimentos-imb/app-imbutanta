-- 006 (T051): o TESTE de regras só lê. As leituras que ele usa (retrato do mês e conjunto de regras) não
-- criam nem alteram escalas, vagas, gerações, limitações, exceções, restrições nem versões.
begin;
create extension if not exists pgtap with schema extensions;
select plan(10);

insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data, aud, role)
values ('00000000-0000-0000-0000-000000007501', 'u1.75@exemplo.com', now(), '{"nome":"Pessoa 1"}'::jsonb, 'authenticated', 'authenticated');
update public.perfis set situacao = 'aprovado' where id = '00000000-0000-0000-0000-000000007501';
update public.ministerios set ativo = false, desativado_em = now() where id = '22222222-2222-2222-2222-222222222201';
insert into public.ministerios (id, nome, descricao) values ('00000000-0000-0000-0000-00000075000a', 'Louvor', '');
insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel) values
  ('00000000-0000-0000-0000-00000075000a', '00000000-0000-0000-0000-000000007501', 'lider');

-- Uma edição aberta, para o teste ter o que comparar
select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000007501", "role": "authenticated"}', true);
set local role authenticated;
select public.criar_edicao('00000000-0000-0000-0000-00000075000a');
reset role;

create temp table antes as
select (select count(*) from public.escalas) as escalas,
       (select count(*) from public.vagas_escala) as vagas,
       (select count(*) from public.geracoes_escala) as geracoes,
       (select count(*) from public.limitacoes_geracao) as limitacoes,
       (select count(*) from public.excecoes_do_lider) as excecoes,
       (select count(*) from public.restricoes_mes) as restricoes,
       (select count(*) from public.versoes_regras) as versoes,
       (select count(*) from public.regras_ministerio) as regras,
       (select coalesce(sum(revisao), 0) from public.regras_ministerio) as revisoes;
grant select on antes to authenticated;

select set_config('request.jwt.claims', '{"sub": "00000000-0000-0000-0000-000000007501", "role": "authenticated"}', true);
set local role authenticated;
-- O que o teste lê (duas vezes, como se testasse duas vezes seguidas)
select public.ler_dados_louvor('00000000-0000-0000-0000-00000075000a', '2027-03-01'::date);
select public.ler_conjunto_regras('00000000-0000-0000-0000-00000075000a');
select public.ler_dados_louvor('00000000-0000-0000-0000-00000075000a', '2027-03-01'::date);
select public.ler_conjunto_regras('00000000-0000-0000-0000-00000075000a');
select public.listar_regras('00000000-0000-0000-0000-00000075000a');
reset role;

select is((select count(*) from public.escalas), (select escalas from antes), 'nenhuma escala criada ou apagada');
select is((select count(*) from public.vagas_escala), (select vagas from antes), 'nenhuma vaga criada ou apagada');
select is((select count(*) from public.geracoes_escala), (select geracoes from antes), 'nenhuma geração registrada');
select is((select count(*) from public.limitacoes_geracao), (select limitacoes from antes), 'as limitações da última geração não mudam');
select is((select count(*) from public.excecoes_do_lider), (select excecoes from antes), 'nenhuma exceção do líder criada');
select is((select count(*) from public.restricoes_mes), (select restricoes from antes), 'nenhuma restrição do mês criada');
select is((select count(*) from public.versoes_regras), (select versoes from antes), 'nenhuma versão criada');
select is((select count(*) from public.regras_ministerio), (select regras from antes), 'nenhuma regra criada ou apagada');
select is((select coalesce(sum(revisao), 0) from public.regras_ministerio), (select revisoes from antes), 'nenhuma regra foi alterada (as revisões não mudam)');
select ok((select (public.ler_dados_louvor('00000000-0000-0000-0000-00000075000a', '2027-03-01'::date) -> 'versao_regras' ->> 'numero')::int = 1
           from (select 1) x), 'o retrato traz a versão vigente (1), sobre a qual o teste compara');

select * from finish();
rollback;
