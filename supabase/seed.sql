-- DADOS DE TESTE: APENAS AMBIENTE LOCAL (`npx supabase db reset`).
-- Nunca rodar em desenvolvimento online ou produção: as senhas abaixo são públicas.
--
-- Todas as contas usam a senha:  Senha1234
--
--   admin@teste.local      administrador (nasce assim pelo mecanismo de administrador inicial);
--                          também lidera o ministério "Recepção"
--   lider@teste.local      membro que lidera o ministério "Louvor" (liderança é por ministério)
--   membro@teste.local     membro aprovado, participante do "Louvor"
--   pendente@teste.local   aguardando aprovação (email verificado) com pedido pendente para o "Louvor"
--   recusado@teste.local   cadastro recusado
--
-- Ministérios de teste: "Louvor" e "Recepção" (ativos) e "Teatro" (desativado, com histórico).
-- Louvor fictício da funcionalidade 005: Pessoa 01 a 14 (louvor01@teste.local ... louvor14@teste.local).
-- Avisos fictícios da funcionalidade 007 (no fim do arquivo): um geral publicado e fixado, um geral
-- publicado comum, um do Louvor publicado, um rascunho do Louvor e um arquivado da Recepção.
-- Avisos fictícios da funcionalidade 008 (no fim do arquivo): públicos (com e sem imagem) e os que a
-- página pública NÃO deve mostrar (não marcado, rascunho, arquivado e de ministério).

-- O administrador entra pelo mesmo caminho do dono do projeto em produção:
-- email na lista de iniciais + email confirmado.
insert into public.administradores_iniciais (email) values ('admin@teste.local');

-- Cria um usuário no Auth já com identidade de email/senha (como o Supabase faria).
create function pg_temp.criar_usuario(p_id uuid, p_email text, p_nome text)
returns void
language plpgsql
as $$
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, recovery_token, email_change_token_new, email_change
  ) values (
    '00000000-0000-0000-0000-000000000000', p_id, 'authenticated', 'authenticated',
    p_email, extensions.crypt('Senha1234', extensions.gen_salt('bf')), now(),
    '{"provider": "email", "providers": ["email"]}',
    jsonb_build_object('nome', p_nome, 'email_verified', true),
    now(), now(), '', '', '', ''
  );

  insert into auth.identities (
    id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at
  ) values (
    gen_random_uuid(), p_id, p_id::text,
    jsonb_build_object('sub', p_id::text, 'email', p_email, 'email_verified', true),
    'email', now(), now(), now()
  );
end;
$$;

select pg_temp.criar_usuario('11111111-1111-1111-1111-111111111101', 'admin@teste.local',    'Ana Administradora');
select pg_temp.criar_usuario('11111111-1111-1111-1111-111111111102', 'lider@teste.local',    'Lucas Líder');
select pg_temp.criar_usuario('11111111-1111-1111-1111-111111111103', 'membro@teste.local',   'Marta Membro');
select pg_temp.criar_usuario('11111111-1111-1111-1111-111111111104', 'pendente@teste.local', 'Paulo Pendente');
select pg_temp.criar_usuario('11111111-1111-1111-1111-111111111105', 'recusado@teste.local', 'Rita Recusada');

-- O gatilho já criou os perfis (pendentes); ajustamos os demais.
update public.perfis set situacao = 'aprovado', papel = 'membro'
 where id = '11111111-1111-1111-1111-111111111102';
update public.perfis set situacao = 'aprovado', papel = 'membro'
 where id = '11111111-1111-1111-1111-111111111103';
update public.perfis set situacao = 'recusado'
 where id = '11111111-1111-1111-1111-111111111105';

-- Duas contas aprovadas SEM sexo e telefone (para ver "Complete seu cadastro" com "Agora não") e o
-- Paulo Pendente também sem dados (cadastro incompleto bloqueante). Números só fictícios.
select pg_temp.criar_usuario('11111111-1111-1111-1111-111111111106', 'incompleto1@teste.local', 'Iara Incompleta');
select pg_temp.criar_usuario('11111111-1111-1111-1111-111111111107', 'incompleto2@teste.local', 'Ivo Incompleto');
update public.perfis set situacao = 'aprovado', papel = 'membro'
 where id in ('11111111-1111-1111-1111-111111111106', '11111111-1111-1111-1111-111111111107');

-- Sexo e telefone (fictícios) das contas de teste completas: Ana, Lucas e Marta.
insert into public.dados_pessoais (perfil_id, sexo, telefone_e164, telefone_pais, maioridade_confirmada_em) values
  ('11111111-1111-1111-1111-111111111101', 'feminino',  '+5511956730101', 'BR', now()),
  ('11111111-1111-1111-1111-111111111102', 'masculino', '+5511956730102', 'BR', now()),
  ('11111111-1111-1111-1111-111111111103', 'feminino',  '+5511956730103', 'BR', now());

-- Ministérios de teste (specs/002-ministerios-participantes). "Teatro" está desativado para
-- validar que o histórico é preservado.
insert into public.ministerios (id, nome, descricao, ativo, desativado_em) values
  ('22222222-2222-2222-2222-222222222201', 'Louvor',   'Música e adoração nos cultos.', true,  null),
  ('22222222-2222-2222-2222-222222222202', 'Recepção', 'Acolhe as pessoas na chegada.', true,  null),
  ('22222222-2222-2222-2222-222222222203', 'Teatro',   'Ministério encerrado (histórico).', false, now());

-- 035: o Louvor cuida das músicas (a função é uma configuração; o nome não a dá).
update public.ministerios set cuida_das_musicas = true where id = '22222222-2222-2222-2222-222222222201';

insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel) values
  ('22222222-2222-2222-2222-222222222201', '11111111-1111-1111-1111-111111111102', 'lider'),
  ('22222222-2222-2222-2222-222222222201', '11111111-1111-1111-1111-111111111103', 'participante'),
  ('22222222-2222-2222-2222-222222222202', '11111111-1111-1111-1111-111111111101', 'lider'),
  ('22222222-2222-2222-2222-222222222203', '11111111-1111-1111-1111-111111111102', 'lider'),
  ('22222222-2222-2222-2222-222222222203', '11111111-1111-1111-1111-111111111103', 'participante');

-- A pessoa pendente pediu o Louvor no cadastro: o líder do Louvor pode aceitar e ativar a conta.
insert into public.pedidos_entrada_ministerio (ministerio_id, perfil_id, origem_cadastro) values
  ('22222222-2222-2222-2222-222222222201', '11111111-1111-1111-1111-111111111104', true);

-- ===== Escalas (specs/003-escalas-ministerios) =====
-- Ana (líder da Recepção) CONFIRMOU a escala da Recepção no mesmo dia da escala publicada do Louvor.
-- Para ver a notificação "participante já escalado em outro ministério neste mesmo dia", adicione a Ana como
-- participante do Louvor (pela tela do ministério) e escale-a numa vaga do Louvor desse dia.
-- (Ela não é participante do Louvor no seed para não alterar os testes das funcionalidades 001 e 002.)

insert into public.funcoes_ministerio (id, ministerio_id, nome) values
  ('33333333-3333-3333-3333-333333333301', '22222222-2222-2222-2222-222222222201', 'Vocal'),
  ('33333333-3333-3333-3333-333333333302', '22222222-2222-2222-2222-222222222201', 'Violão'),
  ('33333333-3333-3333-3333-333333333303', '22222222-2222-2222-2222-222222222201', 'Bateria'),
  ('33333333-3333-3333-3333-333333333304', '22222222-2222-2222-2222-222222222202', 'Recepção');

-- Marta é apta em Vocal (principal) e Violão (secundária); Lucas em Bateria (principal).
insert into public.aptidoes (funcao_id, perfil_id, tipo) values
  ('33333333-3333-3333-3333-333333333301', '11111111-1111-1111-1111-111111111103', 'principal'),
  ('33333333-3333-3333-3333-333333333302', '11111111-1111-1111-1111-111111111103', 'secundaria'),
  ('33333333-3333-3333-3333-333333333303', '11111111-1111-1111-1111-111111111102', 'principal');

-- Louvor: uma escala PUBLICADA daqui a 7 dias (vagas preenchidas e uma em aberto) e um rascunho
-- daqui a 14. Recepção: escala publicada no MESMO dia da do Louvor, com a Ana confirmada.
insert into public.escalas (id, ministerio_id, evento, data, horario, observacao, situacao) values
  ('44444444-4444-4444-4444-444444444401', '22222222-2222-2222-2222-222222222201', 'Culto de domingo', current_date + 7, '09:00', 'Ensaio às 08h.', 'publicada'),
  ('44444444-4444-4444-4444-444444444402', '22222222-2222-2222-2222-222222222201', 'Culto de celebração', current_date + 14, '19:00', '', 'rascunho'),
  ('44444444-4444-4444-4444-444444444403', '22222222-2222-2222-2222-222222222202', 'Recepção do culto', current_date + 7, '08:30', '', 'publicada');

insert into public.vagas_escala (id, escala_id, funcao_id, rotulo, perfil_id, ordem) values
  ('55555555-5555-5555-5555-555555555501', '44444444-4444-4444-4444-444444444401', '33333333-3333-3333-3333-333333333301', 'Vocal 1', '11111111-1111-1111-1111-111111111103', 1),
  ('55555555-5555-5555-5555-555555555502', '44444444-4444-4444-4444-444444444401', '33333333-3333-3333-3333-333333333302', '', '11111111-1111-1111-1111-111111111103', 2),
  ('55555555-5555-5555-5555-555555555503', '44444444-4444-4444-4444-444444444401', '33333333-3333-3333-3333-333333333303', '', '11111111-1111-1111-1111-111111111102', 3),
  ('55555555-5555-5555-5555-555555555504', '44444444-4444-4444-4444-444444444401', '33333333-3333-3333-3333-333333333301', 'Vocal 2', null, 4),
  ('55555555-5555-5555-5555-555555555505', '44444444-4444-4444-4444-444444444402', '33333333-3333-3333-3333-333333333301', '', null, 1),
  ('55555555-5555-5555-5555-555555555506', '44444444-4444-4444-4444-444444444403', '33333333-3333-3333-3333-333333333304', '', '11111111-1111-1111-1111-111111111101', 1);

-- Lucas já confirmou; Marta ainda não respondeu (pendente); Ana confirmou a Recepção.
insert into public.respostas_escala (escala_id, perfil_id, resposta, motivo) values
  ('44444444-4444-4444-4444-444444444401', '11111111-1111-1111-1111-111111111102', 'confirmado', ''),
  ('44444444-4444-4444-4444-444444444403', '11111111-1111-1111-1111-111111111101', 'confirmado', '');

-- ===== Disponibilidade (specs/004-disponibilidade-participantes) =====
-- Louvor: consulta ABERTA "Escala de dezembro" com 4 datas (a primeira coincide com a escala publicada
-- de exemplo, para validar a notificação ao escalar, e traz o rótulo "Culto especial") e prazo daqui a
-- alguns dias. Marta respondeu parte (a segunda resposta foi preenchida pelo líder), Lucas ainda não
-- respondeu nada. Mais uma consulta FECHADA, no histórico.
insert into public.consultas_disponibilidade (id, ministerio_id, titulo, mensagem, prazo, fechada, criada_por) values
  ('66666666-6666-6666-6666-666666666601', '22222222-2222-2222-2222-222222222201', 'Escala de dezembro',
   'Marquem as datas em que podem servir.', current_date + 5, false, '11111111-1111-1111-1111-111111111102'),
  ('66666666-6666-6666-6666-666666666602', '22222222-2222-2222-2222-222222222201', 'Escala de novembro',
   '', null, true, '11111111-1111-1111-1111-111111111102');
insert into public.datas_consulta (id, consulta_id, ministerio_id, data, rotulo) values
  ('77777777-7777-7777-7777-777777777701', '66666666-6666-6666-6666-666666666601', '22222222-2222-2222-2222-222222222201', current_date + 7, 'Culto especial'),
  ('77777777-7777-7777-7777-777777777702', '66666666-6666-6666-6666-666666666601', '22222222-2222-2222-2222-222222222201', current_date + 14, ''),
  ('77777777-7777-7777-7777-777777777703', '66666666-6666-6666-6666-666666666601', '22222222-2222-2222-2222-222222222201', current_date + 21, ''),
  ('77777777-7777-7777-7777-777777777704', '66666666-6666-6666-6666-666666666601', '22222222-2222-2222-2222-222222222201', current_date + 28, ''),
  ('77777777-7777-7777-7777-777777777705', '66666666-6666-6666-6666-666666666602', '22222222-2222-2222-2222-222222222201', current_date - 20, ''),
  ('77777777-7777-7777-7777-777777777706', '66666666-6666-6666-6666-666666666602', '22222222-2222-2222-2222-222222222201', current_date - 13, '');
insert into public.respostas_disponibilidade (data_id, perfil_id, resposta, preenchida_por) values
  ('77777777-7777-7777-7777-777777777701', '11111111-1111-1111-1111-111111111103', 'indisponivel', null),
  ('77777777-7777-7777-7777-777777777702', '11111111-1111-1111-1111-111111111103', 'disponivel', '11111111-1111-1111-1111-111111111102'),
  ('77777777-7777-7777-7777-777777777705', '11111111-1111-1111-1111-111111111103', 'disponivel', null),
  ('77777777-7777-7777-7777-777777777705', '11111111-1111-1111-1111-111111111102', 'disponivel', null),
  ('77777777-7777-7777-7777-777777777706', '11111111-1111-1111-1111-111111111102', 'indisponivel', null);
insert into public.observacoes_disponibilidade (consulta_id, perfil_id, texto) values
  ('66666666-6666-6666-6666-666666666601', '11111111-1111-1111-1111-111111111103', 'Posso estar nesse dia se for preciso, mas prefiro não.');

-- ===== Geração automática de escalas do Louvor (specs/005-geracao-escalas-louvor) =====
-- LOUVOR FICTÍCIO para testes e demonstração (repositório público: NENHUM dado real aqui).
-- Pessoa 01 a Pessoa 14, contas louvor01@teste.local a louvor14@teste.local (senha Senha1234, só local).
-- As regras do Louvor já foram cadastradas pelo gatilho da migração (o ministério se chama "Louvor").
--
--   Pessoa 01 (F)  Ministro de Louvor e Vocal          Pessoa 08 (F)  Teclado e Vocal (secundária)
--   Pessoa 02 (F)  Vocal e Ministro (secundária)       Pessoa 09 (M)  Bateria
--   Pessoa 03 (F)  Vocal                               Pessoa 10 (M)  Baixo (não respondeu a consulta)
--   Pessoa 04 (M)  Ministro, Vocal e Guitarra          Pessoa 11 (M)  Guitarra e Violão
--                  (exceção de acúmulo: Ministro + Guitarra)
--   Pessoa 05 (M)  Vocal e Violão                      Pessoa 12 (F)  Áudio   } "Família Exemplo"
--   Pessoa 06 (F)  só Vocal 3                          Pessoa 13 (M)  Áudio e Baixo (secundária); só é
--   Pessoa 07 (M)  Teclado                                            escalado com a Pessoa 12
--   Pessoa 14 (F)  Vocal (não respondeu a consulta)
-- Lucas (Bateria, líder) e Marta (Vocal e Violão) também fazem parte do Louvor; ambos têm sexo informado.

select pg_temp.criar_usuario(('11111111-1111-1111-1111-1111111112' || lpad(n::text, 2, '0'))::uuid,
                             'louvor' || lpad(n::text, 2, '0') || '@teste.local',
                             'Pessoa ' || lpad(n::text, 2, '0'))
  from generate_series(1, 14) as n;

update public.perfis set situacao = 'aprovado', papel = 'membro'
 where id::text like '11111111-1111-1111-1111-1111111112%';

insert into public.participacoes_ministerio (ministerio_id, perfil_id, papel)
select '22222222-2222-2222-2222-222222222201', ('11111111-1111-1111-1111-1111111112' || lpad(n::text, 2, '0'))::uuid, 'participante'
  from generate_series(1, 14) as n;

-- Funções do modelo do Louvor que faltavam (Vocal, Violão e Bateria já existem) e o Cajon, que o
-- gerador ignora por não fazer parte do modelo de escala.
insert into public.funcoes_ministerio (id, ministerio_id, nome) values
  ('33333333-3333-3333-3333-333333333305', '22222222-2222-2222-2222-222222222201', 'Áudio'),
  ('33333333-3333-3333-3333-333333333306', '22222222-2222-2222-2222-222222222201', 'Ministro de Louvor'),
  ('33333333-3333-3333-3333-333333333307', '22222222-2222-2222-2222-222222222201', 'Vocal 3'),
  ('33333333-3333-3333-3333-333333333308', '22222222-2222-2222-2222-222222222201', 'Teclado'),
  ('33333333-3333-3333-3333-333333333309', '22222222-2222-2222-2222-222222222201', 'Baixo'),
  ('33333333-3333-3333-3333-333333333310', '22222222-2222-2222-2222-222222222201', 'Guitarra'),
  ('33333333-3333-3333-3333-333333333311', '22222222-2222-2222-2222-222222222201', 'Cajon');

-- Aptidões: (pessoa, função, tipo). Funções: 01 Vocal, 02 Violão, 03 Bateria, 05 Áudio,
-- 06 Ministro de Louvor, 07 Vocal 3, 08 Teclado, 09 Baixo, 10 Guitarra.
insert into public.aptidoes (funcao_id, perfil_id, tipo)
select ('33333333-3333-3333-3333-3333333333' || a.funcao)::uuid,
       ('11111111-1111-1111-1111-1111111112' || a.pessoa)::uuid, a.tipo::public.tipo_aptidao
  from (values
    ('01', '06', 'principal'), ('01', '01', 'principal'),
    ('02', '01', 'principal'), ('02', '06', 'secundaria'),
    ('03', '01', 'principal'),
    ('04', '06', 'principal'), ('04', '01', 'principal'), ('04', '10', 'principal'),
    ('05', '01', 'principal'), ('05', '02', 'principal'),
    ('06', '07', 'principal'),
    ('07', '08', 'principal'),
    ('08', '08', 'principal'), ('08', '01', 'secundaria'),
    ('09', '03', 'principal'),
    ('10', '09', 'principal'),
    ('11', '10', 'principal'), ('11', '02', 'principal'),
    ('12', '05', 'principal'),
    ('13', '05', 'principal'), ('13', '09', 'secundaria'),
    ('14', '01', 'principal')
  ) as a(pessoa, funcao, tipo);

-- A pessoa informa o próprio sexo e telefone (Pessoa 01 a 14; números fictícios).
insert into public.dados_pessoais (perfil_id, sexo, telefone_e164, telefone_pais, maioridade_confirmada_em)
select ('11111111-1111-1111-1111-1111111112' || s.pessoa)::uuid, s.sexo::public.sexo_pessoa,
       '+5511956731' || lpad(s.pessoa, 3, '0'), 'BR', now()
  from (values
    ('01', 'feminino'), ('02', 'feminino'), ('03', 'feminino'), ('04', 'masculino'), ('05', 'masculino'),
    ('06', 'feminino'), ('07', 'masculino'), ('08', 'feminino'), ('09', 'masculino'), ('10', 'masculino'),
    ('11', 'masculino'), ('12', 'feminino'), ('13', 'masculino'), ('14', 'feminino')
  ) as s(pessoa, sexo);

-- Família Exemplo (Pessoa 12 e 13), dependência (a 13 só é escalada com a 12) e a exceção de acúmulo
-- da Pessoa 04 (Ministro de Louvor + Guitarra, usando só um instrumento por culto).
insert into public.grupos_familiares (id, ministerio_id, nome) values
  ('88888888-8888-8888-8888-888888888801', '22222222-2222-2222-2222-222222222201', 'Família Exemplo');
insert into public.integrantes_grupo (grupo_id, ministerio_id, perfil_id) values
  ('88888888-8888-8888-8888-888888888801', '22222222-2222-2222-2222-222222222201', '11111111-1111-1111-1111-111111111212'),
  ('88888888-8888-8888-8888-888888888801', '22222222-2222-2222-2222-222222222201', '11111111-1111-1111-1111-111111111213');
insert into public.dependencias_pessoas (ministerio_id, dependente_id, requerida_id) values
  ('22222222-2222-2222-2222-222222222201', '11111111-1111-1111-1111-111111111213', '11111111-1111-1111-1111-111111111212');
insert into public.excecoes_acumulo (ministerio_id, perfil_id, funcao_a, funcao_b) values
  ('22222222-2222-2222-2222-222222222201', '11111111-1111-1111-1111-111111111204',
   least('33333333-3333-3333-3333-333333333306'::uuid, '33333333-3333-3333-3333-333333333310'::uuid),
   greatest('33333333-3333-3333-3333-333333333306'::uuid, '33333333-3333-3333-3333-333333333310'::uuid));

-- Consulta do PRÓXIMO MÊS com os 4 primeiros domingos (datas sempre futuras, todas no mesmo mês),
-- para demonstrar a geração. Respostas variadas: D = disponível, I = indisponível; as Pessoas 10 e
-- 14 não responderam. Na 2ª data ninguém apto ao Baixo está disponível (a Pessoa 13 é secundária e
-- indisponível), então a vaga de Baixo vira limitação.
insert into public.consultas_disponibilidade (id, ministerio_id, titulo, mensagem, prazo, fechada, criada_por) values
  ('66666666-6666-6666-6666-666666666603', '22222222-2222-2222-2222-222222222201', 'Escala do próximo mês (exemplo)',
   'Dados fictícios para demonstrar a geração automática.', null, false, '11111111-1111-1111-1111-111111111102');
insert into public.datas_consulta (id, consulta_id, ministerio_id, data, rotulo)
select ('77777777-7777-7777-7777-7777777777A' || (n + 1))::uuid, '66666666-6666-6666-6666-666666666603',
       '22222222-2222-2222-2222-222222222201',
       primeiro + ((7 - extract(dow from primeiro)::int) % 7) + n * 7, ''
  from (select (date_trunc('month', current_date) + interval '1 month')::date as primeiro) m,
       generate_series(0, 3) as n
-- Dependendo do dia, uma destas datas cai numa data da consulta de dezembro (única por ministério e data): então fica de fora.
on conflict (ministerio_id, data) where not de_culto do nothing;
insert into public.respostas_disponibilidade (data_id, perfil_id, resposta)
select d.id, p.perfil, case substr(p.padrao, d.n::int, 1) when 'D' then 'disponivel'::public.resposta_disponibilidade
                                                          else 'indisponivel'::public.resposta_disponibilidade end
  from (values
    ('11111111-1111-1111-1111-111111111102'::uuid, 'DDID'),
    ('11111111-1111-1111-1111-111111111103'::uuid, 'IDDD'),
    ('11111111-1111-1111-1111-111111111201'::uuid, 'DDDD'),
    ('11111111-1111-1111-1111-111111111202'::uuid, 'DDID'),
    ('11111111-1111-1111-1111-111111111203'::uuid, 'DIDD'),
    ('11111111-1111-1111-1111-111111111204'::uuid, 'DDDI'),
    ('11111111-1111-1111-1111-111111111205'::uuid, 'IDDD'),
    ('11111111-1111-1111-1111-111111111206'::uuid, 'DDDD'),
    ('11111111-1111-1111-1111-111111111207'::uuid, 'DDID'),
    ('11111111-1111-1111-1111-111111111208'::uuid, 'DDDD'),
    ('11111111-1111-1111-1111-111111111209'::uuid, 'DIDD'),
    ('11111111-1111-1111-1111-111111111211'::uuid, 'DDDI'),
    ('11111111-1111-1111-1111-111111111212'::uuid, 'DDDD'),
    ('11111111-1111-1111-1111-111111111213'::uuid, 'DIDD')
  ) as p(perfil, padrao)
  join (select id, row_number() over (order by data) as n
          from public.datas_consulta where consulta_id = '66666666-6666-6666-6666-666666666603') d on true;

-- ===== Avisos (specs/007-avisos-igreja-ministerios) =====
-- Conteúdo FICTÍCIO (repositório público, ADR 0010). Datas relativas a agora, para o "Novo" (≤ 7 dias) e
-- a ordem da lista fazerem sentido em qualquer dia. O ministério é achado pelo nome.
insert into public.avisos (id, ministerio_id, titulo, texto, situacao, fixado, publicado_em, criado_por)
select v.id::uuid,
       (select m.id from public.ministerios m where m.nome = v.ministerio),
       v.titulo, v.texto, v.situacao::public.situacao_aviso, v.fixado,
       case when v.situacao = 'rascunho' then null else now() - v.ha end,
       '11111111-1111-1111-1111-111111111101'
  from (values
    ('88888888-8888-8888-8888-888888888801', null,
     'Culto de domingo às 19h',
     E'Venha **participar** do culto de domingo, às 19h.\n\nTraga um amigo e fique para o café depois:\n\n- Café da tarde no salão\n- Atividade para as crianças\n\nMais informações em https://exemplo.org/culto.',
     'publicado', true, interval '2 days'),
    ('88888888-8888-8888-8888-888888888802', null,
     'Campanha do agasalho',
     E'Estamos recebendo **agasalhos** em bom estado na secretaria até o fim do mês.',
     'publicado', false, interval '9 days'),
    ('88888888-8888-8888-8888-888888888803', 'Louvor',
     'Ensaio extra do Louvor',
     E'Teremos um ensaio extra na quinta-feira, às 20h.\n\n1. Chegar com 15 minutos de antecedência\n2. Trazer a partitura impressa',
     'publicado', false, interval '1 day'),
    ('88888888-8888-8888-8888-888888888804', 'Louvor',
     'Repertório do próximo mês (rascunho)',
     E'Rascunho: ainda vamos definir o repertório do próximo mês.',
     'rascunho', false, interval '0 days'),
    ('88888888-8888-8888-8888-888888888805', 'Recepção',
     'Escala de boas-vindas do mês passado',
     E'Obrigado a todos que serviram na recepção no mês passado.',
     'arquivado', false, interval '40 days')
  ) as v (id, ministerio, titulo, texto, situacao, fixado, ha);

-- ===== Avisos PÚBLICOS (specs/008-pagina-publica-avisos) =====
-- Também FICTÍCIOS. Para ver a página pública (/avisos-publicos) e, ao mesmo tempo, o que ela NÃO mostra:
--   aparecem: "Culto de Páscoa" (público, fixado, com imagem) e "Mutirão de limpeza" (público, sem imagem);
--   não aparecem: um geral publicado SEM a marcação "público", um rascunho marcado público, um arquivado marcado
--   público e um do Louvor (de ministério nunca é público).
insert into public.avisos (id, ministerio_id, titulo, texto, situacao, fixado, publico, publicado_em, criado_por,
                                  imagem_alt, imagem_versao)
select v.id::uuid,
       (select m.id from public.ministerios m where m.nome = v.ministerio),
       v.titulo, v.texto, v.situacao::public.situacao_aviso, v.fixado, v.publico,
       case when v.situacao = 'rascunho' then null else now() - v.ha end,
       '11111111-1111-1111-1111-111111111101',
       v.imagem_alt,
       case when v.imagem_alt is not null then now() - v.ha end
  from (values
    ('88888888-8888-8888-8888-888888888811', null,
     'Culto de Páscoa',
     E'Você está convidado para o **culto de Páscoa**, no domingo, às 10h.\n\nHaverá música, mensagem e um café especial depois do culto.',
     'publicado', true, true, interval '3 days', 'Cartaz fictício do culto de Páscoa'),
    ('88888888-8888-8888-8888-888888888812', null,
     'Mutirão de limpeza',
     E'No sábado, às 9h, faremos um mutirão de limpeza do salão. Traga luvas e vontade de ajudar.',
     'publicado', false, true, interval '6 days', null),
    ('88888888-8888-8888-8888-888888888813', null,
     'Notificacao só para membros',
     E'Este notificacao é interno: a reunião de membros será na quarta-feira.',
     'publicado', false, false, interval '4 days', null),
    ('88888888-8888-8888-8888-888888888814', null,
     'Retiro de jovens (rascunho)',
     E'Rascunho marcado como público: só aparece depois de publicado.',
     'rascunho', false, true, interval '0 days', null),
    ('88888888-8888-8888-8888-888888888815', null,
     'Feira de livros do ano passado',
     E'Foi um sucesso. Obrigado a todos.',
     'arquivado', false, true, interval '300 days', null),
    ('88888888-8888-8888-8888-888888888816', 'Louvor',
     'Ensaio aberto do Louvor',
     E'De ministério nunca é público, mesmo com a marcação ligada.',
     'publicado', false, false, interval '2 days', null)
  ) as v (id, ministerio, titulo, texto, situacao, fixado, publico, ha, imagem_alt);

-- Imagem (JPEG mínimo, fictício) do "Culto de Páscoa".
insert into public.imagens_aviso (aviso_id, leitura, miniatura)
values ('88888888-8888-8888-8888-888888888811',
        '\xffd8ffe000104a46494600010100000100010000ffd9', '\xffd8ffe000104a46494600010100000100010000ffd9');

-- ===== Estudos (specs/010-estudos-texto-video-fotos) =====
-- Conteúdo FICTÍCIO (repositório público, ADR 0010). Datas relativas a agora. O ministério é achado pelo nome.
-- Cinco estudos: geral só com texto (título, itálico, lista e link), geral com capa e fotos, de ministério com vídeo
-- (identificador fictício, sem pré-visualização), um rascunho e um arquivado. Imagens: JPEG mínimo, fictício.
insert into public.estudos (id, ministerio_id, titulo, resumo, situacao, publicado_em, criado_por)
select v.id::uuid,
       (select m.id from public.ministerios m where m.nome = v.ministerio),
       v.titulo, v.resumo, v.situacao::public.situacao_estudo,
       case when v.situacao = 'rascunho' then null else now() - v.ha end,
       '11111111-1111-1111-1111-111111111101'
  from (values
    ('99999999-9999-9999-9999-999999999901', null,
     'Introdução aos Salmos', 'Um passeio pelos cinco livros dos Salmos e pelo jeito de orar com eles.',
     'publicado', interval '2 days'),
    ('99999999-9999-9999-9999-999999999902', null,
     'Fotos da nossa história', 'Registros fictícios de momentos da igreja, com a descrição de cada foto.',
     'publicado', interval '10 days'),
    ('99999999-9999-9999-9999-999999999903', 'Louvor',
     'Adoração no dia a dia', 'Como manter a adoração viva fora do culto, com um vídeo de apoio.',
     'publicado', interval '1 day'),
    ('99999999-9999-9999-9999-999999999904', 'Louvor',
     'Rascunho: estudo sobre repertório', 'Rascunho ainda sem publicação.',
     'rascunho', interval '0 days'),
    ('99999999-9999-9999-9999-999999999905', null,
     'Estudo do ano passado', 'Um estudo antigo, guardado na seção de arquivados.',
     'arquivado', interval '60 days')
  ) as v (id, ministerio, titulo, resumo, situacao, ha);

insert into public.blocos_estudo (id, estudo_id, posicao, tipo, texto, video_id, video_titulo)
values
  ('99999999-9999-9999-9999-9999999999a1', '99999999-9999-9999-9999-999999999901', 1, 'texto',
   E'## Por que os Salmos?\n\nOs Salmos são a *oração* do povo de Deus. Veja **três** razões:\n\n- Ensinam a orar com honestidade\n- Lembram as promessas de Deus\n- Dão palavras à alegria e à tristeza\n\nLeia mais em [um site de exemplo](https://exemplo.org/salmos).',
   null, null),
  ('99999999-9999-9999-9999-9999999999a2', '99999999-9999-9999-9999-999999999902', 1, 'texto',
   E'Algumas fotos fictícias da nossa história.', null, null),
  ('99999999-9999-9999-9999-9999999999a3', '99999999-9999-9999-9999-999999999902', 2, 'fotos', null, null, null),
  ('99999999-9999-9999-9999-9999999999a4', '99999999-9999-9999-9999-999999999903', 1, 'texto',
   E'Adoração não é só música. Assista ao vídeo e converse com o seu grupo.', null, null),
  ('99999999-9999-9999-9999-9999999999a5', '99999999-9999-9999-9999-999999999903', 2, 'video', null,
   'AAAAAAAAAAA', 'Vídeo fictício de apoio'),
  ('99999999-9999-9999-9999-9999999999a6', '99999999-9999-9999-9999-999999999904', 1, 'texto',
   E'Rascunho: ainda vamos definir o repertório.', null, null),
  ('99999999-9999-9999-9999-9999999999a7', '99999999-9999-9999-9999-999999999905', 1, 'texto',
   E'Um estudo antigo, mantido para consulta.', null, null);

-- Capa do "Fotos da nossa história" e duas fotos no bloco de fotos.
insert into public.imagens_estudo (id, estudo_id, bloco_id, papel, posicao, descricao, legenda, largura, altura, leitura, miniatura)
values
  ('99999999-9999-9999-9999-9999999999b1', '99999999-9999-9999-9999-999999999902', null, 'capa', 1,
   'Descrição fictícia da capa', null, 1, 1,
   '\xffd8ffe000104a46494600010100000100010000ffd9', '\xffd8ffe000104a46494600010100000100010000ffd9'),
  ('99999999-9999-9999-9999-9999999999b2', '99999999-9999-9999-9999-999999999902', '99999999-9999-9999-9999-9999999999a3', 'foto', 1,
   'Descrição fictícia da primeira foto', 'Legenda fictícia da primeira foto', 1, 1,
   '\xffd8ffe000104a46494600010100000100010000ffd9', null),
  ('99999999-9999-9999-9999-9999999999b3', '99999999-9999-9999-9999-999999999902', '99999999-9999-9999-9999-9999999999a3', 'foto', 2,
   'Descrição fictícia da segunda foto', null, 1, 1,
   '\xffd8ffe000104a46494600010100000100010000ffd9', null);

update public.estudos set capa_id = '99999999-9999-9999-9999-9999999999b1', capa_alt = 'Descrição fictícia da capa'
 where id = '99999999-9999-9999-9999-999999999902';

-- ===== Quiz dos estudos (specs/011-quiz-estudos) =====
-- Conteúdo FICTÍCIO. Um quiz PUBLICADO de 3 perguntas no estudo "Introdução aos Salmos" (geral, publicado), com gabarito e
-- explicação inventados. "Fotos da nossa história" fica de propósito SEM quiz (para ver a ausência do bloco).
insert into public.quizzes (id, estudo_id, situacao, versao, criado_por)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa01', '99999999-9999-9999-9999-999999999901', 'publicado',
        'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaf1', '11111111-1111-1111-1111-111111111101');

insert into public.perguntas_quiz (id, quiz_id, posicao, enunciado)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaa0101', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa01', 1, 'Quantos livros formam o livro dos Salmos?'),
       ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaa0102', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa01', 2, 'Os Salmos são, principalmente, o quê?'),
       ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaa0103', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaa01', 3, 'Qual atitude os Salmos ensinam a ter na oração?');

insert into public.alternativas_quiz (id, pergunta_id, posicao, texto)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaa010101', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaa0101', 1, 'Três'),
       ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaa010102', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaa0101', 2, 'Cinco'),
       ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaa010103', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaa0101', 3, 'Sete'),
       ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaa010201', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaa0102', 1, 'Um livro de leis'),
       ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaa010202', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaa0102', 2, 'A oração do povo de Deus'),
       ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaa010301', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaa0103', 1, 'Honestidade'),
       ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaa010302', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaa0103', 2, 'Esconder os sentimentos'),
       ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaa010303', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaa0103', 3, 'Só pedir coisas');

insert into public.gabaritos_quiz (pergunta_id, alternativa_id, explicacao)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaa0101', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaa010102', 'Os Salmos se dividem em cinco livros.'),
       ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaa0102', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaa010202', 'São a oração do povo de Deus, de todos os tempos.'),
       ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaa0103', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaa010301', null);

-- ===== Notificações e aparelhos (specs/015-notificacoes-notificacoes) =====
-- As notificações de Marta, Lucas e Ana nascem sozinhos dos dados acima (escala publicada, consulta aberta, avisos e estudos publicados): os gatilhos rodam neste
-- seed. Aqui entram só dois aparelhos FICTÍCIOS de Marta, para os testes e a tela de aparelhos. Os endereços usam um domínio inexistente e as chaves são de mentira:
-- nenhuma notificação chega a lugar nenhum. (Não há pedido de troca no seed de propósito: os testes criam os seus, sem mudar o painel das contas de teste.)
insert into public.aparelhos_notificacao (perfil_id, nome, endpoint, chave_p256dh, chave_auth, ativado_em) values
  ('11111111-1111-1111-1111-111111111103', 'iPhone, Safari',      'https://push.teste.local/a', 'chave-publica-de-mentira-a', 'segredo-de-mentira-a', now() - interval '10 days'),
  ('11111111-1111-1111-1111-111111111103', 'Chrome no Windows',   'https://push.teste.local/b', 'chave-publica-de-mentira-b', 'segredo-de-mentira-b', now() - interval '2 days');

-- ===== Agenda da igreja (specs/024-agenda-da-igreja) =====
-- Eventos FICTÍCIOS, sempre relativos a hoje (Brasília) para a agenda nunca ficar vazia nem velha. Entram direto nas tabelas (como o seed faz com os demais):
-- as funções de escrita exigem uma pessoa logada. Autor: a conta administradora de teste.
insert into public.eventos (id, ministerio_id, titulo, tipo, local, descricao, so_lideranca, permite_reacoes, pede_presenca, repeticao, primeira_data, repete_ate, criado_por) values
  ('dddddddd-dddd-dddd-dddd-dddddddd0001', null, 'Culto de domingo', 'culto', 'Templo principal', 'Venha como está. Mais informações em https://exemplo.teste.local/culto',
     false, true, false, 'semanal', (now() at time zone 'America/Sao_Paulo')::date, ((now() at time zone 'America/Sao_Paulo')::date + 56), '11111111-1111-1111-1111-111111111101'),
  ('dddddddd-dddd-dddd-dddd-dddddddd0002', '22222222-2222-2222-2222-222222222201', 'Ensaio do Louvor', 'reuniao', 'Sala de música', null,
     false, true, true, 'nao_repete', (now() at time zone 'America/Sao_Paulo')::date + 2, null, '11111111-1111-1111-1111-111111111101'),
  ('dddddddd-dddd-dddd-dddd-dddddddd0003', null, 'Reunião da liderança', 'reuniao', 'Sala 2', 'Pauta só para a liderança.',
     true, false, false, 'nao_repete', (now() at time zone 'America/Sao_Paulo')::date + 3, null, '11111111-1111-1111-1111-111111111101'),
  ('dddddddd-dddd-dddd-dddd-dddddddd0004', '22222222-2222-2222-2222-222222222202', 'Treinamento da Recepção', 'estudo', 'Salão', null,
     false, true, false, 'nao_repete', (now() at time zone 'America/Sao_Paulo')::date + 5, null, '11111111-1111-1111-1111-111111111101'),
  ('dddddddd-dddd-dddd-dddd-dddddddd0005', null, 'Festa de confraternização', 'especial', 'Salão de festas', null,
     false, true, false, 'nao_repete', (now() at time zone 'America/Sao_Paulo')::date + 9, null, '11111111-1111-1111-1111-111111111101');

insert into public.ocorrencias_evento (evento_id, data, hora_inicio, hora_fim, dia_inteiro, cancelada)
select e.id, d,
       case e.id when 'dddddddd-dddd-dddd-dddd-dddddddd0005' then null else
         case e.id when 'dddddddd-dddd-dddd-dddd-dddddddd0001' then '19:00'::time else '18:30'::time end end,
       case e.id when 'dddddddd-dddd-dddd-dddd-dddddddd0005' then null else
         case e.id when 'dddddddd-dddd-dddd-dddd-dddddddd0001' then '21:00'::time else '20:00'::time end end,
       e.id = 'dddddddd-dddd-dddd-dddd-dddddddd0005',
       e.id = 'dddddddd-dddd-dddd-dddd-dddddddd0004'
  from public.eventos e
  cross join lateral public.datas_da_serie(e.primeira_data, e.repeticao, e.repete_ate) d
 where e.id::text like 'dddddddd-dddd-dddd-dddd-dddddddd000%';
