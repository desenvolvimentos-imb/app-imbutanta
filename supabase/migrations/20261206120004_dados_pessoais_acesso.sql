-- Cadastro completo e perfil: quem lê e quem grava sexo e telefone (specs/013-cadastro-completo-perfil, ADR 0021).
-- Contrato: specs/013-cadastro-completo-perfil/contracts/banco-rpc.md e matriz-permissoes.md
--
-- Erros levantados (a mensagem é o código; o app traduz para português):
--   sem_permissao, nome_invalido, sexo_invalido, telefone_invalido (detail = motivo), maioridade_obrigatoria.
-- Toda função é `security definer` (a tabela é fechada) e age sobre `auth.uid()`.

-- Regra ÚNICA de leitura, avaliada a cada chamada (sem cache: sair do ministério ou deixar de liderar vale na hora).
-- Verdadeiro quando: é a própria pessoa; ou quem chama é administrador aprovado e o alvo está aprovado; ou o alvo está aprovado e participa de
-- um ministério ATIVO que quem chama lidera (participação de líder, com a conta aprovada). Interna: sem execute para ninguém.
create function public.pode_ver_dados_de(p_alvo uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select case
    when auth.uid() is null or p_alvo is null then false
    when auth.uid() = p_alvo then true
    else exists (select 1 from public.perfis alvo where alvo.id = p_alvo and alvo.situacao = 'aprovado')
         and (
           coalesce(public.papel_aprovado_atual() = 'administrador', false)
           or exists (
             select 1
               from public.participacoes_ministerio alvo_pm
               join public.participacoes_ministerio lider_pm
                 on lider_pm.ministerio_id = alvo_pm.ministerio_id
                and lider_pm.perfil_id = auth.uid()
                and lider_pm.papel = 'lider'
               join public.ministerios m on m.id = alvo_pm.ministerio_id and m.ativo
               join public.perfis lider on lider.id = lider_pm.perfil_id and lider.situacao = 'aprovado'
              where alvo_pm.perfil_id = p_alvo
           )
         )
  end;
$$;

revoke execute on function public.pode_ver_dados_de(uuid) from public, anon, authenticated;

-- Os dados da PRÓPRIA pessoa (inclusive conta pendente ou sem acesso, para ela poder corrigir). Sem sessão: nulo.
create function public.ver_meus_dados()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select case when auth.uid() is null then null
    else jsonb_build_object(
      'sexo', d.sexo,
      'telefone_e164', d.telefone_e164,
      'telefone_pais', d.telefone_pais,
      'maioridade_confirmada', d.maioridade_confirmada_em is not null)
  end
  from (select auth.uid() as id) u
  left join public.dados_pessoais d on d.perfil_id = u.id;
$$;

revoke execute on function public.ver_meus_dados() from public, anon;
grant execute on function public.ver_meus_dados() to authenticated;

-- Grava nome, sexo, telefone e (se pendente) a confirmação de idade, SEMPRE da própria pessoa, numa só transação: qualquer erro desfaz tudo.
create function public.salvar_meus_dados(
  p_nome text,
  p_sexo public.sexo_pessoa,
  p_telefone text,
  p_pais text,
  p_maioridade boolean
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_nome     text := btrim(coalesce(p_nome, ''));
  v_situacao public.situacao_conta;
  v_maior    timestamptz;
  v_motivo   text;
begin
  if auth.uid() is null then
    raise exception 'sem_permissao';
  end if;

  select situacao into v_situacao from public.perfis where id = auth.uid();
  if not found then
    raise exception 'sem_permissao';
  end if;

  if char_length(v_nome) not between 2 and 100 then
    raise exception 'nome_invalido';
  end if;
  if p_sexo is null then
    raise exception 'sexo_invalido';
  end if;
  -- O telefone é obrigatório; para remover todos os dados, a pessoa usa a exclusão da conta.
  if p_telefone is null or btrim(p_telefone) = '' then
    raise exception 'telefone_invalido' using detail = 'vazio';
  end if;
  v_motivo := public.validar_telefone(p_telefone);
  if v_motivo is null and not exists (
       select 1 from public.paises_telefone pt
        where pt.iso = p_pais and substr(p_telefone, 2) like pt.ddi || '%') then
    v_motivo := 'pais';
  end if;
  if v_motivo is not null then
    raise exception 'telefone_invalido' using detail = v_motivo;
  end if;

  -- Confirmação de idade: só é exigida de conta pendente que ainda não confirmou; a data só é gravada na primeira vez.
  select maioridade_confirmada_em into v_maior from public.dados_pessoais where perfil_id = auth.uid();
  if v_maior is null and v_situacao = 'pendente' and not coalesce(p_maioridade, false) then
    raise exception 'maioridade_obrigatoria';
  end if;
  if v_maior is null and coalesce(p_maioridade, false) then
    v_maior := now();
  end if;

  update public.perfis set nome = v_nome where id = auth.uid();

  insert into public.dados_pessoais (perfil_id, sexo, telefone_e164, telefone_pais, maioridade_confirmada_em)
  values (auth.uid(), p_sexo, p_telefone, p_pais, v_maior)
  on conflict (perfil_id) do update
    set sexo = excluded.sexo,
        telefone_e164 = excluded.telefone_e164,
        telefone_pais = excluded.telefone_pais,
        maioridade_confirmada_em = excluded.maioridade_confirmada_em;
end;
$$;

revoke execute on function public.salvar_meus_dados(text, public.sexo_pessoa, text, text, boolean) from public, anon;
grant execute on function public.salvar_meus_dados(text, public.sexo_pessoa, text, text, boolean) to authenticated;

-- Contatos dos participantes APROVADOS de um ministério, só para quem o gere (líder dele ou administrador), e só os que `pode_ver_dados_de` libera.
-- Quem não gere, ministério inexistente ou sem sessão: zero linhas (sem revelar nada).
create function public.listar_contatos_ministerio(p_ministerio uuid)
returns table (perfil_id uuid, sexo public.sexo_pessoa, telefone_e164 text, telefone_pais text)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not public.eh_gestor_de(p_ministerio) then
    return;
  end if;
  return query
    select pm.perfil_id, d.sexo, d.telefone_e164, d.telefone_pais
      from public.participacoes_ministerio pm
      join public.perfis p on p.id = pm.perfil_id and p.situacao = 'aprovado'
      left join public.dados_pessoais d on d.perfil_id = pm.perfil_id
     where pm.ministerio_id = p_ministerio
       and public.pode_ver_dados_de(pm.perfil_id);
end;
$$;

revoke execute on function public.listar_contatos_ministerio(uuid) from public, anon;
grant execute on function public.listar_contatos_ministerio(uuid) to authenticated;

-- Contatos de todas as pessoas APROVADAS, só para o administrador (cartão da pessoa em Usuários).
create function public.listar_contatos_aprovados()
returns table (perfil_id uuid, sexo public.sexo_pessoa, telefone_e164 text, telefone_pais text)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not coalesce(public.papel_aprovado_atual() = 'administrador', false) then
    return;
  end if;
  return query
    select p.id, d.sexo, d.telefone_e164, d.telefone_pais
      from public.perfis p
      left join public.dados_pessoais d on d.perfil_id = p.id
     where p.situacao = 'aprovado'
       and public.pode_ver_dados_de(p.id);
end;
$$;

revoke execute on function public.listar_contatos_aprovados() from public, anon;
grant execute on function public.listar_contatos_aprovados() to authenticated;
