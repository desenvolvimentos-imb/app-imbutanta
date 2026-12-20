-- Feature 030 (B-02): a trava do banco `biblia_coleta_liberada()` passa a `true`, par de `PERSISTENCIA_PESSOAL_LIBERADA` em src/lib/biblia/configuracao.ts.
-- Condições para persistir já cumpridas: consentimento específico decidido por Arthur; aviso e aceite implementados; decisão persistida (T065); bloqueio no banco
-- (T066) e retirada/apagar (T067). O que continua obrigatório é o ACEITE ATIVO da pessoa para a versão atual do aviso: sem ele `biblia_exigir_coleta()` recusa
-- (`coleta_nao_liberada`) e nenhuma linha é criada. Não depende de corpus nem de licença de texto (as tabelas pessoais guardam identificadores, não texto bíblico).
create or replace function public.biblia_coleta_liberada()
returns boolean
language sql
stable
set search_path = ''
as $$ select true $$;
