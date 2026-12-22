-- Feature 031 (O culto como centro): tipo novo de notificação. Migração própria porque um valor novo de enum só pode ser usado depois de confirmado.
alter type public.tipo_notificacao add value if not exists 'culto_cancelado';
