-- Feature 031: estrutura do culto. O culto é a própria ocorrência da agenda do tipo "culto" (specs/031-culto-como-centro, research.md D1 a D4).

-- Equipes que servem nos cultos e o ministério responsável por organizá-los. Nenhum vem marcado. Só `configurar_culto` (administrador) altera.
alter table public.ministerios add column serve_no_culto boolean not null default false;
alter table public.ministerios add column organiza_culto boolean not null default false;
create unique index ministerios_um_organiza_culto on public.ministerios (organiza_culto) where organiza_culto;

-- Escala ligada a um culto. Excluir o culto nunca apaga a escala (`set null`). Uma escala não cancelada por ministério e culto.
alter table public.escalas add column ocorrencia_id uuid references public.ocorrencias_evento (id) on delete set null;
create unique index escalas_uma_por_culto on public.escalas (ministerio_id, ocorrencia_id) where ocorrencia_id is not null and situacao <> 'cancelada';
create index escalas_ocorrencia_idx on public.escalas (ocorrencia_id) where ocorrencia_id is not null;

-- Data de consulta ligada a um culto. `de_culto` continua verdadeiro mesmo que o culto seja excluído, para a data não virar "avulsa" e colidir com outra.
alter table public.datas_consulta add column ocorrencia_id uuid references public.ocorrencias_evento (id) on delete set null;
alter table public.datas_consulta add column de_culto boolean not null default false;
drop index public.datas_consulta_ministerio_data_unico;
create unique index datas_consulta_ministerio_data_unico on public.datas_consulta (ministerio_id, data) where not de_culto;
create unique index datas_consulta_ministerio_culto_unico on public.datas_consulta (ministerio_id, ocorrencia_id) where ocorrencia_id is not null;
create index datas_consulta_ocorrencia_idx on public.datas_consulta (ocorrencia_id) where ocorrencia_id is not null;

-- Observações para a equipe. Sem autoria (FR-028). Fechada: só se lê e grava por função.
create table public.detalhes_culto (
  ocorrencia_id uuid primary key references public.ocorrencias_evento (id) on delete cascade,
  observacoes   text not null check (char_length(observacoes) between 1 and 1000),
  atualizado_em timestamptz not null default now()
);

-- Equipes que NÃO servem num culto específico.
create table public.equipes_fora_do_culto (
  ocorrencia_id uuid not null references public.ocorrencias_evento (id) on delete cascade,
  ministerio_id uuid not null references public.ministerios (id) on delete cascade,
  primary key (ocorrencia_id, ministerio_id)
);

alter table public.detalhes_culto enable row level security;
alter table public.equipes_fora_do_culto enable row level security;
revoke all on public.detalhes_culto from anon, authenticated;
revoke all on public.equipes_fora_do_culto from anon, authenticated;

-- Histórico de atividades (029). O texto das observações não vai para o histórico: só "alterou".
select public.historico_cobrir('detalhes_culto', '{"area":"agenda","tipo":"culto","id":"ocorrencia_id","ocultas":["observacoes"],"ignorar":["atualizado_em"],
  "via":{"tabela":"ocorrencias_evento","fk":"ocorrencia_id","pk":"id","nome":"Culto de {data}"}}');
select public.historico_cobrir('equipes_fora_do_culto', '{"area":"agenda","tipo":"culto","id":["ocorrencia_id","ministerio_id"],"ministerio":"ministerio_id",
  "via":{"tabela":"ocorrencias_evento","fk":"ocorrencia_id","pk":"id","nome":"Culto de {data}"}}');

-- Escalas que já existem: ligadas quando há EXATAMENTE um culto (não cancelado) na mesma data e horário e o ministério não tem outra escala para ele (FR-019).
-- O "lote" do histórico evita um registro por escala ligada.
select set_config('historico.lote', 'migracao', true);
with cultos as (
  select o.data, o.hora_inicio, (array_agg(o.id))[1] as id
    from public.ocorrencias_evento o
    join public.eventos e on e.id = o.evento_id and e.tipo = 'culto'
   where not o.cancelada and o.hora_inicio is not null
   group by o.data, o.hora_inicio
  having count(*) = 1
), candidatas as (
  select es.id as escala_id, c.id as ocorrencia_id, count(*) over (partition by es.ministerio_id, c.id) as quantas
    from public.escalas es
    join cultos c on c.data = es.data and c.hora_inicio = es.horario
   where es.situacao <> 'cancelada'
)
update public.escalas es set ocorrencia_id = c.ocorrencia_id
  from candidatas c
 where c.escala_id = es.id and c.quantas = 1;
select set_config('historico.lote', '', true);
