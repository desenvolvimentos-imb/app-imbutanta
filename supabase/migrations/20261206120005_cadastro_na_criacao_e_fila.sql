-- Cadastro com sexo, telefone e confirmação de idade (specs/013-cadastro-completo-perfil, História 1).
-- Ligações: research.md D2 (gravação no gatilho de criação, nunca impede a conta) e D8 (fila só com cadastro completo).
--
-- 1) `gravar_dados_do_cadastro` lê os metadados do cadastro (`sexo`, `telefone`, `telefone_pais`, `maioridade`) e grava em
--    `dados_pessoais` SÓ o que for válido. Metadados são controlados por quem se cadastra, então tudo é conferido de novo aqui
--    (o app já validou, mas o acesso direto à API não). Qualquer falha vira só um aviso: a conta SEMPRE nasce (como em
--    `criar_pedidos_do_cadastro`); fica incompleta e fora da fila até a pessoa completar.
-- 2) `sincronizar_perfil_auth` é a mesma da 002 (pedir_entrada) com uma chamada nova no `insert`. Alterar metadados depois
--    NÃO muda `dados_pessoais` (só o insert conta).
-- 3) A fila de pedidos de entrada (`listar_pedidos_pendentes`, também usada na contagem) só lista conta PENDENTE com cadastro
--    completo. (A política `perfis_ler_fila_lider` citada no plano já não existe desde a 002: a fila de líderes é por função.)

create function public.gravar_dados_do_cadastro(p_perfil uuid, p_meta jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_sexo     public.sexo_pessoa;
  v_tel      text;
  v_pais     text;
  v_maior    timestamptz;
  v_motivo   text;
begin
  if p_meta is null or jsonb_typeof(p_meta) <> 'object' then
    return;
  end if;

  if p_meta ->> 'sexo' in ('masculino', 'feminino') then
    v_sexo := (p_meta ->> 'sexo')::public.sexo_pessoa;
  end if;

  v_tel := btrim(p_meta ->> 'telefone');
  v_pais := upper(btrim(p_meta ->> 'telefone_pais'));
  if v_tel is not null and v_pais is not null then
    v_motivo := public.validar_telefone(v_tel);
    if v_motivo is null and not exists (
         select 1 from public.paises_telefone pt
          where pt.iso = v_pais and substr(v_tel, 2) like pt.ddi || '%') then
      v_motivo := 'pais';
    end if;
  else
    v_motivo := 'vazio';
  end if;
  if v_motivo is not null then
    v_tel := null;
    v_pais := null;
  end if;

  if p_meta ->> 'maioridade' in ('true', 't', '1') then
    v_maior := now();
  end if;

  if v_sexo is null and v_tel is null and v_maior is null then
    return;
  end if;

  insert into public.dados_pessoais (perfil_id, sexo, telefone_e164, telefone_pais, maioridade_confirmada_em)
  values (p_perfil, v_sexo, v_tel, v_pais, v_maior);
exception when others then
  raise warning 'gravar_dados_do_cadastro falhou para %: %', p_perfil, sqlerrm;
end;
$$;

revoke execute on function public.gravar_dados_do_cadastro(uuid, jsonb) from public, anon, authenticated;

create or replace function public.sincronizar_perfil_auth()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_email      text := lower(new.email);
  v_verificado boolean := new.email_confirmed_at is not null;
  v_acabou_de_verificar boolean;
begin
  if tg_op = 'INSERT' then
    insert into public.perfis (id, nome, email, email_verificado)
    values (new.id, public.nome_dos_metadados(new.raw_user_meta_data, v_email), v_email, v_verificado);
    v_acabou_de_verificar := v_verificado;
    perform public.gravar_dados_do_cadastro(new.id, new.raw_user_meta_data);
    perform public.criar_pedidos_do_cadastro(new.id, new.raw_user_meta_data);
  else
    update public.perfis
       set email = v_email, email_verificado = v_verificado
     where id = new.id;
    v_acabou_de_verificar := v_verificado and old.email_confirmed_at is null;
  end if;

  -- Administrador inicial: só vale com email VERIFICADO, para que um terceiro não vire
  -- administrador criando uma conta com o email do dono do projeto.
  if v_acabou_de_verificar
     and exists (select 1 from public.administradores_iniciais where email = v_email) then
    update public.perfis
       set situacao = 'aprovado', papel = 'administrador'
     where id = new.id;
  end if;

  return new;
end;
$$;

-- Fila de pedidos de entrada: a conta pendente só entra com o cadastro completo (sexo, telefone e confirmação de idade).
create or replace function public.listar_pedidos_pendentes()
returns table (
  pedido_id uuid,
  ministerio_id uuid,
  ministerio_nome text,
  perfil_id uuid,
  nome text,
  criado_em timestamptz,
  conta_pendente boolean
)
language plpgsql
stable
security definer
set search_path = public
as $$
#variable_conflict use_column
declare
  v_admin boolean := coalesce(auth.uid() is not null and public.papel_aprovado_atual() = 'administrador', false);
begin
  if auth.uid() is null then
    return;
  end if;

  return query
    select pe.id, m.id, m.nome, p.id, p.nome, pe.criado_em, (p.situacao = 'pendente')
      from public.pedidos_entrada_ministerio pe
      join public.ministerios m on m.id = pe.ministerio_id and m.ativo
      join public.perfis p on p.id = pe.perfil_id
     where pe.situacao = 'pendente'
       and pe.perfil_id <> auth.uid()
       and (p.situacao = 'aprovado' or (p.situacao = 'pendente' and p.email_verificado and p.cadastro_completo))
       and (
         v_admin
         or exists (
           select 1
             from public.participacoes_ministerio pm
             join public.perfis lider on lider.id = pm.perfil_id and lider.situacao = 'aprovado'
            where pm.ministerio_id = pe.ministerio_id
              and pm.perfil_id = auth.uid()
              and pm.papel = 'lider'
         )
       )
     order by pe.criado_em;
end;
$$;
