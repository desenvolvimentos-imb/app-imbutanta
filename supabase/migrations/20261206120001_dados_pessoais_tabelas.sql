-- Cadastro completo e perfil (specs/013-cadastro-completo-perfil): tabela FECHADA de sexo e telefone e o marcador `cadastro_completo`.
-- Detalhes e o porquê: docs/decisions/0021-dados-pessoais-tabela-fechada.md e specs/013-cadastro-completo-perfil/data-model.md
--
-- `dados_pessoais` NÃO tem nenhuma permissão para anon e authenticated e nenhuma política: só funções `security definer` (migração …0004) leem e
-- escrevem. `perfis` não serve de casa para estes dados: tem `grant select` para quem está logado e uma política que deixa líderes lerem contas
-- pendentes (a fila), o que vazaria sexo e telefone de quem ainda nem foi aprovado.

-- O tipo `sexo_pessoa` já existe (migração do Louvor): 'masculino' e 'feminino'.

create table public.dados_pessoais (
  perfil_id                uuid primary key references public.perfis (id) on delete cascade,
  sexo                     public.sexo_pessoa,
  telefone_e164            text,
  telefone_pais            text,
  maioridade_confirmada_em timestamptz,
  atualizado_em            timestamptz not null default now(),
  -- O telefone e o país vêm juntos (nulos juntos ou preenchidos juntos). A validação completa por país fica no gatilho (…0003): um `check`
  -- não pode consultar outra tabela.
  constraint dados_pessoais_telefone_com_pais check ((telefone_e164 is null) = (telefone_pais is null)),
  constraint dados_pessoais_telefone_formato check (telefone_e164 is null or telefone_e164 ~ '^\+[1-9][0-9]{6,14}$'),
  constraint dados_pessoais_pais_formato check (telefone_pais is null or telefone_pais ~ '^[A-Z]{2}$')
);

comment on table public.dados_pessoais is
  'Sexo, telefone (WhatsApp) e confirmação de idade da pessoa. Tabela fechada: só funções lêem e escrevem (ADR 0021). Sem índice único de telefone: famílias podem repetir o número.';
comment on column public.dados_pessoais.telefone_e164 is 'Telefone padronizado com código do país, ex.: +5511956732628.';
comment on column public.dados_pessoais.maioridade_confirmada_em is
  'Quando a pessoa declarou ter 18 anos ou mais, ou autorização de um responsável. Nulo nas contas anteriores à funcionalidade 013.';

alter table public.dados_pessoais enable row level security;
revoke all on public.dados_pessoais from anon, authenticated;

-- Marcador não sensível, lido junto de `perfis` em toda requisição (zero chamada extra). Mantido SÓ por gatilhos.
alter table public.perfis add column cadastro_completo boolean not null default false;
comment on column public.perfis.cadastro_completo is
  'Tem sexo e telefone (e, enquanto a conta está pendente, a confirmação de idade). Mantido por gatilhos; não escrever direto.';

-- O nome passa a mudar só por `salvar_meus_dados`, que valida e grava nome, sexo e telefone numa transação (ADR 0021).
revoke update (nome) on public.perfis from authenticated;

-- Recalcula o marcador de uma pessoa. Interna: sem execute para ninguém.
create function public.recalcular_cadastro_completo(p_perfil uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.perfis p
     set cadastro_completo = coalesce((
           select d.sexo is not null
              and d.telefone_e164 is not null
              and (p.situacao <> 'pendente' or d.maioridade_confirmada_em is not null)
             from public.dados_pessoais d
            where d.perfil_id = p.id), false)
   where p.id = p_perfil;
end;
$$;

revoke execute on function public.recalcular_cadastro_completo(uuid) from public, anon, authenticated;

create function public.gatilho_dados_pessoais_recalcular()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.recalcular_cadastro_completo(new.perfil_id);
  return new;
end;
$$;

create function public.gatilho_perfis_situacao_recalcular()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.recalcular_cadastro_completo(new.id);
  return new;
end;
$$;

revoke execute on function public.gatilho_dados_pessoais_recalcular() from public, anon, authenticated;
revoke execute on function public.gatilho_perfis_situacao_recalcular() from public, anon, authenticated;

create trigger trg_dados_pessoais_recalcular
after insert or update on public.dados_pessoais
for each row execute function public.gatilho_dados_pessoais_recalcular();

-- A situação entra no cálculo (a confirmação de idade só é exigida enquanto pendente).
create trigger trg_perfis_situacao_recalcular
after update of situacao on public.perfis
for each row when (old.situacao is distinct from new.situacao)
execute function public.gatilho_perfis_situacao_recalcular();

-- Mantém `atualizado_em` em dia.
create function public.gatilho_dados_pessoais_atualizado()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.atualizado_em := now();
  return new;
end;
$$;

revoke execute on function public.gatilho_dados_pessoais_atualizado() from public, anon, authenticated;

create trigger trg_dados_pessoais_atualizado
before update on public.dados_pessoais
for each row execute function public.gatilho_dados_pessoais_atualizado();
