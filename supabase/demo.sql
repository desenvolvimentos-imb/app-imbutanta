-- DADOS DE DEMONSTRAÇÃO: APENAS AMBIENTE LOCAL, para testar à mão cada parte do app depois de `npx supabase db reset`.
-- Complementa o seed (mesmas contas, senha Senha1234) com pendências em todas as áreas. Só pessoas fictícias.
-- Uso:  docker exec -i supabase_db_app-imbutanta psql -U postgres < supabase/demo.sql
-- (o nome do contêiner é o do projeto local do Supabase)
--
-- O que passa a existir:
--   membro@teste.local   escala publicada sem resposta; pedido de troca esperando a resposta dela; consulta aberta sem resposta
--   lider@teste.local    pedido de troca esperando a decisão do líder; pedidos de entrada no Louvor
--   admin@teste.local    pedidos de entrada (Louvor e Recepção) e contas novas para aprovar
--   demo01..demo03@teste.local  contas novas (email confirmado) aguardando aprovação

create function pg_temp.criar_usuario(p_id uuid, p_email text, p_nome text) returns void language plpgsql as $$
begin
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data,
    raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change)
  values ('00000000-0000-0000-0000-000000000000', p_id, 'authenticated', 'authenticated', p_email,
    extensions.crypt('Senha1234', extensions.gen_salt('bf')), now(), '{"provider": "email", "providers": ["email"]}',
    jsonb_build_object('nome', p_nome, 'email_verified', true), now(), now(), '', '', '', '');
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), p_id, p_id::text,
    jsonb_build_object('sub', p_id::text, 'email', p_email, 'email_verified', true), 'email', now(), now(), now());
end $$;

-- Contas novas aguardando aprovação (duas pedem ministério; uma não pede nenhum).
select pg_temp.criar_usuario('11111111-1111-1111-1111-111111111301', 'demo01@teste.local', 'Camila Candidata');
select pg_temp.criar_usuario('11111111-1111-1111-1111-111111111302', 'demo02@teste.local', 'Davi Disponível');
select pg_temp.criar_usuario('11111111-1111-1111-1111-111111111303', 'demo03@teste.local', 'Elisa Esperando');
insert into public.pedidos_entrada_ministerio (ministerio_id, perfil_id, origem_cadastro) values
  ('22222222-2222-2222-2222-222222222201', '11111111-1111-1111-1111-111111111301', true),
  ('22222222-2222-2222-2222-222222222202', '11111111-1111-1111-1111-111111111302', true);

-- Escala publicada do Louvor com Marta e Lucas, sem resposta de Marta; outra com duas pessoas para a troca decidida pelo líder.
insert into public.escalas (id, ministerio_id, evento, data, horario, observacao, situacao) values
  ('44444444-4444-4444-4444-444444444411', '22222222-2222-2222-2222-222222222201', 'Culto de Natal (demonstração)', current_date + 21, '19:00', 'Chegar às 18h.', 'publicada'),
  ('44444444-4444-4444-4444-444444444412', '22222222-2222-2222-2222-222222222201', 'Culto de Ano Novo (demonstração)', current_date + 28, '19:00', '', 'publicada');
insert into public.vagas_escala (id, escala_id, funcao_id, rotulo, perfil_id, ordem) values
  ('55555555-5555-5555-5555-555555555511', '44444444-4444-4444-4444-444444444411', '33333333-3333-3333-3333-333333333301', 'Vocal 1', '11111111-1111-1111-1111-111111111103', 1),
  ('55555555-5555-5555-5555-555555555512', '44444444-4444-4444-4444-444444444411', '33333333-3333-3333-3333-333333333303', '', '11111111-1111-1111-1111-111111111102', 2),
  ('55555555-5555-5555-5555-555555555513', '44444444-4444-4444-4444-444444444412', '33333333-3333-3333-3333-333333333301', 'Vocal 1', '11111111-1111-1111-1111-111111111201', 1),
  ('55555555-5555-5555-5555-555555555514', '44444444-4444-4444-4444-444444444412', '33333333-3333-3333-3333-333333333308', '', '11111111-1111-1111-1111-111111111202', 2);

-- Lucas pede troca na escala de Natal indicando Marta (espera a resposta dela); Pessoa 01 e 02 trocam e esperam o líder.
insert into public.pedidos_troca (vaga_id, escala_id, solicitante_id, indicada_id, situacao) values
  ('55555555-5555-5555-5555-555555555512', '44444444-4444-4444-4444-444444444411', '11111111-1111-1111-1111-111111111102', '11111111-1111-1111-1111-111111111103', 'aguardando_indicada'),
  ('55555555-5555-5555-5555-555555555513', '44444444-4444-4444-4444-444444444412', '11111111-1111-1111-1111-111111111201', '11111111-1111-1111-1111-111111111202', 'aguardando_lider');

-- Consulta de disponibilidade aberta, sem nenhuma resposta (aparece como pendência para todos do Louvor).
insert into public.consultas_disponibilidade (id, ministerio_id, titulo, mensagem, prazo, criada_por) values
  ('66666666-6666-6666-6666-666666666611', '22222222-2222-2222-2222-222222222201', 'Escala de janeiro (demonstração)',
   'Marque os domingos em que você pode servir.', current_date + 14, '11111111-1111-1111-1111-111111111102');
insert into public.datas_consulta (consulta_id, ministerio_id, data, rotulo) values
  ('66666666-6666-6666-6666-666666666611', '22222222-2222-2222-2222-222222222201', current_date + 45, ''),
  ('66666666-6666-6666-6666-666666666611', '22222222-2222-2222-2222-222222222201', current_date + 52, 'Santa Ceia'),
  ('66666666-6666-6666-6666-666666666611', '22222222-2222-2222-2222-222222222201', current_date + 59, ''),
  ('66666666-6666-6666-6666-666666666611', '22222222-2222-2222-2222-222222222201', current_date + 66, '');
