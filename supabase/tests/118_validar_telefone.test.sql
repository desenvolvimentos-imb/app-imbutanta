-- T009 (feature 013): `validar_telefone`. Devolve nulo se válido e o MOTIVO se não. Brasil (regras completas), celular de exemplo de cada país
-- (gerado da biblioteca, `fixtures/telefones_exemplos.inc`) e fixos conhecidos que precisam ser recusados onde o país distingue. Só números fictícios.
begin;
create extension if not exists pgtap with schema extensions;
select plan(30);

\ir fixtures/telefones_exemplos.inc

-- Brasil ---------------------------------------------------------------------------------------------------------------------------------
select is(public.validar_telefone('+5511956732628'), null, 'BR: (11) 95673-2628 é válido');
select is(public.validar_telefone('+5521987654321'), null, 'BR: DDD 21 válido');
select is(public.validar_telefone('+551195673262'), 'tamanho', 'BR: faltou um dígito → tamanho');
select is(public.validar_telefone('+55119567326280'), 'tamanho', 'BR: sobrou um dígito → tamanho');
select is(public.validar_telefone('+5500956732628'), 'ddd', 'BR: DDD 00 → ddd');
select is(public.validar_telefone('+5520956732628'), 'ddd', 'BR: DDD 20 → ddd');
select is(public.validar_telefone('+551134567890'), 'fixo', 'BR: (11) 3456-7890, telefone fixo → fixo');
select is(public.validar_telefone('+5511845673262'), 'fixo', 'BR: 11 dígitos sem o 9 na frente → fixo');
select is(public.validar_telefone('+5511999999999'), 'repetido', 'BR: (11) 99999-9999, dígitos repetidos → repetido');
select is(public.validar_telefone('+5511111111111'), 'repetido', 'BR: tudo igual → repetido');

-- Formato e país ----------------------------------------------------------------------------------------------------------------------------
select is(public.validar_telefone('11956732628'), 'formato', 'sem o + → formato');
select is(public.validar_telefone('+55abc'), 'formato', 'letras → formato');
select is(public.validar_telefone('+123'), 'formato', 'curto demais → formato');
select is(public.validar_telefone('+9991234567890'), 'pais', 'código de país que não existe → pais');
select is(public.validar_telefone(null), 'formato', 'nulo → formato (a função de gravação trata o vazio antes)');

-- Outros países -----------------------------------------------------------------------------------------------------------------------------
select is(public.validar_telefone('+351912345678'), null, 'PT: celular válido');
select is(public.validar_telefone('+351211234567'), 'fixo', 'PT: fixo de Lisboa → fixo (Portugal distingue)');
select is(public.validar_telefone('+34912345678'), 'fixo', 'ES: fixo → fixo');
select is(public.validar_telefone('+442079460958'), 'fixo', 'GB: fixo de Londres (número de exemplo) → fixo');
select is(public.validar_telefone('+35191234'), 'numero', 'PT: tamanho impossível → numero');
select is(public.validar_telefone('+14155550100'), null, 'US: o país não distingue celular de fixo, número válido é aceito');

-- Celular de exemplo de CADA país ------------------------------------------------------------------------------------------------------------
select cmp_ok((select count(*) from exemplos_celular), '>=', 200::bigint, 'há exemplos de pelo menos 200 países');
select is((select string_agg(iso || ':' || public.validar_telefone(e164), ', ' order by iso)
             from exemplos_celular where public.validar_telefone(e164) is not null),
          null, 'o celular de exemplo de TODOS os países é aceito (equivalência entre a biblioteca e o banco)');
select is((select count(*) from exemplos_celular where distingue), (select count(*) from public.paises_telefone where padrao_celular is not null),
          'os países que distinguem celular de fixo no exemplo são os mesmos da tabela');

-- Telefone_pais precisa existir e conferir com o código do número ---------------------------------------------------------------------------
select is((select count(*) from public.paises_telefone), (select count(distinct iso) from public.paises_telefone), 'um registro por país');
select cmp_ok((select count(*) from public.paises_telefone), '>=', 200::bigint, 'a tabela de países tem mais de 200 países');
select is((select ddi from public.paises_telefone where iso = 'BR'), '55', 'o código do Brasil é 55');
select ok((select count(*) from public.paises_telefone where ddi = '1') > 1, 'o código 1 é compartilhado por mais de um país (por isso o ddi não é único)');

-- Permissões -------------------------------------------------------------------------------------------------------------------------------
select ok(has_function_privilege('authenticated', 'public.validar_telefone(text)', 'execute') and not has_function_privilege('anon', 'public.validar_telefone(text)', 'execute'),
          'validar_telefone: authenticated sim, anon não');
select ok(not has_function_privilege('authenticated', 'public.pode_ver_dados_de(uuid)', 'execute'), 'pode_ver_dados_de é interna (sem execute)');

select * from finish();
rollback;
