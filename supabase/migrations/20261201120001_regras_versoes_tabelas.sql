-- Regras editáveis do Louvor (specs/006-regras-editaveis-louvor): versões das regras, tabelas.
-- Cada regra passa a pertencer a uma VERSÃO. Versão publicada tem número e é imutável; a versão em
-- edição não tem número (no máximo uma por ministério); a vigente é a publicada de maior número.
-- As regras atuais de cada ministério viram a versão 1, sem nenhum dado de pessoa (repositório público,
-- ADR 0004). Detalhes e o porquê de cada campo: specs/006-regras-editaveis-louvor/data-model.md.
-- Nenhuma tabela aceita acesso direto: tudo passa por funções (migrações seguintes).

-- Uma versão do conjunto de regras de um ministério.
create table public.versoes_regras (
  id             uuid primary key default gen_random_uuid(),
  ministerio_id  uuid not null references public.ministerios (id) on delete restrict,
  -- Nulo = versão em edição. Publicada: 1, 2, 3...
  numero         integer,
  -- Número da vigente quando a edição nasceu (ou foi restaurada/importada): serve para avisar, na hora
  -- de publicar, que "a base mudou".
  base_numero    integer,
  criada_em      timestamptz not null default now(),
  criada_por     uuid references public.perfis (id) on delete set null,
  publicada_em   timestamptz,
  publicada_por  uuid references public.perfis (id) on delete set null,
  nota           text,
  -- Sobe a cada escrita nas regras da versão; a publicação confirma que validou esta revisão.
  revisao        integer not null default 1,
  unique (ministerio_id, numero),
  -- Alvo da chave estrangeira composta das regras (a regra só entra em versão do mesmo ministério).
  unique (id, ministerio_id),
  check ((numero is null) = (publicada_em is null)),
  check (numero is null or numero >= 1),
  check (nota is null or char_length(nota) <= 300)
);
-- No máximo UMA versão em edição por ministério, garantido pelo banco mesmo em corrida.
create unique index versoes_regras_uma_edicao on public.versoes_regras (ministerio_id) where numero is null;

alter table public.versoes_regras enable row level security;
revoke all on public.versoes_regras from anon, authenticated;

-- As regras passam a pertencer a uma versão.
alter table public.regras_ministerio add column versao_id uuid;
alter table public.regras_ministerio add column observacao text check (observacao is null or char_length(observacao) <= 500);
-- Regra essencial: a geração não funciona sem ela, então o banco não deixa desativá-la.
alter table public.regras_ministerio add column essencial boolean not null default false;
-- Contador da regra: a tela manda o que viu; se mudou, a função recusa (edição simultânea).
alter table public.regras_ministerio add column revisao integer not null default 1;

-- Versão 1 de cada ministério que já tem regras: a versão nasce SEM número, as regras são ligadas a ela,
-- e só então ela recebe o número 1 (o gatilho de imutabilidade, criado adiante, não pode bloquear isto).
do $$
declare
  m record;
  v uuid;
begin
  for m in select distinct ministerio_id from public.regras_ministerio loop
    insert into public.versoes_regras (ministerio_id) values (m.ministerio_id) returning id into v;
    update public.regras_ministerio set versao_id = v where ministerio_id = m.ministerio_id;
    update public.versoes_regras set numero = 1, publicada_em = now(), nota = 'Regras iniciais' where id = v;
  end loop;
end;
$$;

alter table public.regras_ministerio alter column versao_id set not null;
alter table public.regras_ministerio drop constraint regras_ministerio_ministerio_id_codigo_key;
-- O mesmo código existe em várias versões; dentro de uma versão é único.
alter table public.regras_ministerio add constraint regras_ministerio_versao_codigo_key unique (versao_id, codigo);
-- Versão só do mesmo ministério (chave composta). Descartar a edição apaga as regras dela.
alter table public.regras_ministerio add constraint regras_ministerio_versao_fkey
  foreign key (versao_id, ministerio_id) references public.versoes_regras (id, ministerio_id) on delete cascade;
alter table public.regras_ministerio add constraint regras_ministerio_codigo_formato check (codigo ~ '^[a-z][a-z0-9_]{1,59}$');

update public.regras_ministerio set essencial = true
 where codigo in ('elegibilidade', 'composicao_vocal', 'uma_funcao_por_culto', 'dependencia_pessoas', 'ordem_de_conflito');
alter table public.regras_ministerio add constraint regras_ministerio_essencial_ativa check (not essencial or ativa);

-- Versão publicada é IMUTÁVEL: nenhuma regra dela pode ser inserida, alterada nem apagada. Criado depois do
-- backfill acima. Ao descartar uma edição, a versão (sem número) já não é encontrada pelo gatilho da
-- cascata, então apagar as regras dela continua permitido.
create function public.regras_versao_publicada_imutavel()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  v_numero integer;
begin
  select numero into v_numero from public.versoes_regras
   where id = case when tg_op = 'INSERT' then new.versao_id else old.versao_id end;
  if v_numero is not null then
    raise exception 'versao_publicada';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end;
$$;

create trigger regras_versao_publicada_imutavel
  before insert or update or delete on public.regras_ministerio
  for each row execute function public.regras_versao_publicada_imutavel();

-- A geração guarda a versão das regras usada. A geração que já existe usou as regras da 005 = versão 1.
alter table public.geracoes_escala add column versao_regras_id uuid references public.versoes_regras (id) on delete restrict;
update public.geracoes_escala g
   set versao_regras_id = (select v.id from public.versoes_regras v where v.ministerio_id = g.ministerio_id and v.numero = 1);

-- A exceção do líder passa a citar o CÓDIGO de uma regra (o líder pode criar limites por função com
-- código próprio); a conferência de qual código vale fica em `registrar_excecao_lider`.
alter table public.excecoes_do_lider drop constraint excecoes_do_lider_regra_check;
alter table public.excecoes_do_lider add constraint excecoes_do_lider_regra_check check (regra ~ '^[a-z][a-z0-9_]{1,59}$');

comment on table public.versoes_regras is
  'Versões do conjunto de regras de um ministério. Publicada (com número) é imutável; sem número é a versão em edição (no máximo uma). Vigente = publicada de maior número.';
