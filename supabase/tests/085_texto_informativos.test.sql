-- T032: a RESTRIÇÃO DO BANCO sobre o texto (feature 007): recusa marcas de HTML e links com esquema
-- executável (javascript:, data:, vbscript:); aceita texto comum, inclusive "a < b" e "1 <3".
-- Roda como dono do banco: é a última barreira, valendo mesmo para quem grava direto.
begin;
create extension if not exists pgtap with schema extensions;
select plan(35);

create function pg_temp.ins(p_texto text) returns text language sql immutable as $$
  select format('insert into public.informativos (titulo, texto) values (''Teste de texto'', %L)', p_texto)
$$;

-- Recusados -------------------------------------------------------------------------------------------------
select throws_ok(pg_temp.ins('<script>alert(1)</script>'), '23514', null, 'recusa <script>');
select throws_ok(pg_temp.ins('Texto <b>negrito</b>'), '23514', null, 'recusa <b> (qualquer marca de HTML)');
select throws_ok(pg_temp.ins('Antes <!-- comentário --> depois'), '23514', null, 'recusa comentário HTML');
select throws_ok(pg_temp.ins('<img src=x onerror=alert(1)>'), '23514', null, 'recusa <img onerror>');
select throws_ok(pg_temp.ins('[clique](javascript:alert(1))'), '23514', null, 'recusa link javascript:');
select throws_ok(pg_temp.ins('[clique](data:text/html;base64,AAAA)'), '23514', null, 'recusa link data:');
select throws_ok(pg_temp.ins('[clique](vbscript:msgbox(1))'), '23514', null, 'recusa link vbscript:');
select throws_ok(pg_temp.ins('[clique]( JavaScript:alert(1))'), '23514', null, 'recusa javascript: com maiúsculas e espaço');

-- Aceitos ------------------------------------------------------------------------------------------------------
select lives_ok(pg_temp.ins('Se a < b então c.'), 'aceita "a < b"');
select lives_ok(pg_temp.ins('Eu 1 <3 vocês'), 'aceita "1 <3"');
select lives_ok(pg_temp.ins('**negrito** e texto'), 'aceita **negrito**');
select lives_ok(pg_temp.ins(E'- um\n- dois\n- três'), 'aceita lista');
select lives_ok(pg_temp.ins('[site](https://exemplo.com/a?b=1)'), 'aceita link https://');
select lives_ok(pg_temp.ins('[site](http://exemplo.com)'), 'aceita link http://');
select lives_ok(pg_temp.ins('[escreva](mailto:contato@exemplo.com)'), 'aceita link mailto:');

-- Limites: 1 a 10.000 caracteres ------------------------------------------------------------------------------------
select lives_ok(pg_temp.ins('a'), 'aceita 1 caractere');
select lives_ok(pg_temp.ins(repeat('a', 10000)), 'aceita 10.000 caracteres');
select throws_ok(pg_temp.ins(repeat('a', 10001)), '23514', null, 'recusa 10.001 caracteres');
select throws_ok(pg_temp.ins(''), '23514', null, 'recusa texto vazio');
select throws_ok(pg_temp.ins('   '), '23514', null, 'recusa texto só com espaços');

-- A mesma regra vale para a função que valida o texto antes de gravar -------------------------------------------------
select is(public.texto_informativo_valido('<script>x</script>'), false, 'texto_informativo_valido: recusa <script>');
select is(public.texto_informativo_valido('Se a < b então c.'), true, 'texto_informativo_valido: aceita "a < b"');

-- Só formatação vazia vale como texto vazio (RF-008, Casos Limite) ------------------------------------------------------
select throws_ok(pg_temp.ins('**  **'), '23514', null, 'recusa "**  **"');
select throws_ok(pg_temp.ins('****'), '23514', null, 'recusa "****"');
select throws_ok(pg_temp.ins('-'), '23514', null, 'recusa "-" sozinho');
select throws_ok(pg_temp.ins(E'- \n- '), '23514', null, 'recusa lista sem itens');
select throws_ok(pg_temp.ins(E'1. \n2.'), '23514', null, 'recusa lista numerada sem itens');
select throws_ok(pg_temp.ins('[](http://exemplo.com)'), '23514', null, 'recusa link sem texto');
select lives_ok(pg_temp.ins('**olá**'), 'continua aceitando negrito com conteúdo');
select lives_ok(pg_temp.ins('- item'), 'continua aceitando item de lista com conteúdo');
select lives_ok(pg_temp.ins('---'), 'continua aceitando "---" (não é marca de lista)');
select is(public.texto_informativo_valido('**  **'), false, 'texto_informativo_valido: recusa "**  **"');
select is(public.texto_informativo_valido(E'- \n- '), false, 'texto_informativo_valido: recusa lista sem itens');
select is(public.texto_informativo_valido('[site](https://exemplo.com)'), true, 'texto_informativo_valido: aceita link com texto');
select is(public.texto_informativo_valido('1. primeiro'), true, 'texto_informativo_valido: aceita lista numerada com item');

select * from finish();
rollback;
