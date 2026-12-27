-- Feature 034: tipos novos de notificação. Migração própria porque um valor novo de enum só pode ser usado depois de confirmado.
alter type public.tipo_notificacao add value if not exists 'folha_pronta';
alter type public.tipo_notificacao add value if not exists 'folha_mudou';
