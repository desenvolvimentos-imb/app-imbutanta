-- Feature 024 (Agenda da igreja): valores novos dos enums de avisos da 015. Ficam numa migração PRÓPRIA e ANTERIOR às demais porque um valor novo de enum só
-- pode ser USADO depois de a transação que o criou ser confirmada (as funções de avisos da agenda são da migração 20261214120006).
alter type public.categoria_aviso add value if not exists 'agenda';
alter type public.tipo_aviso add value if not exists 'evento_novo';
alter type public.tipo_aviso add value if not exists 'evento_alterado';
alter type public.tipo_aviso add value if not exists 'evento_cancelado';
alter type public.tipo_aviso add value if not exists 'lembrete_evento_vespera';
