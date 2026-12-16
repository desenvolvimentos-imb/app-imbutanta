-- Feature 029: ações do histórico que NÃO gravam em nenhuma tabela coberta: entrar no app e baixar a planilha dos relatórios.
-- (Baixar "Meus dados" já fica registrado pela tabela `downloads_meus_dados`; baixar a planilha do histórico, por `historico_exportar`.)

-- Entrada no app (RF-005). A categoria do aparelho vem do servidor da aplicação (que descarta o texto do navegador); aqui só se aceita a categoria.
create function public.historico_registrar_entrada(p_aparelho text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null or not exists (select 1 from public.perfis p where p.id = auth.uid()) then
    raise exception 'sem_permissao';
  end if;
  if p_aparelho is null or p_aparelho not in ('celular', 'computador', 'desconhecido') then
    raise exception 'filtro_invalido';
  end if;
  perform public.historico_gravar('contas', 'entrou', 'entrada', null, null, null, null, '[]'::jsonb, null, p_aparelho);
end;
$$;

-- Baixar a planilha dos relatórios (020): mesma porta de acesso do relatório (administrador ou líder válido do ministério); o app chama ANTES de montar o arquivo.
create function public.historico_registrar_download_relatorio(p_ministerio uuid, p_de date, p_ate date)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public.exigir_acesso_relatorio(p_ministerio);
  perform public.validar_periodo_relatorio(p_de, p_ate);
  perform public.historico_gravar(
    'relatorios', 'baixou', 'planilha_relatorio', p_ministerio::text, null, p_ministerio, null,
    jsonb_build_array(jsonb_build_object('campo', 'periodo', 'depois', to_char(p_de, 'DD/MM/YYYY') || ' a ' || to_char(p_ate, 'DD/MM/YYYY'))), null);
end;
$$;

revoke execute on function public.historico_registrar_entrada(text) from public, anon, authenticated, service_role;
revoke execute on function public.historico_registrar_download_relatorio(uuid, date, date) from public, anon, authenticated, service_role;
grant execute on function public.historico_registrar_entrada(text) to authenticated;
grant execute on function public.historico_registrar_download_relatorio(uuid, date, date) to authenticated;
