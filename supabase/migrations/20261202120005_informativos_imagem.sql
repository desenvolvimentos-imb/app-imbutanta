-- Informativos: imagem (salvar/substituir e remover). A imagem é JPEG, já reduzida pelo navegador; o banco
-- confere a descrição, os tamanhos e a assinatura (rede de proteção contra chamada direta).
-- Contrato: specs/007-informativos-igreja-ministerios/contracts/banco-rpc.md.

create function public.salvar_imagem_informativo(
  p_id uuid, p_descricao text, p_leitura bytea, p_miniatura bytea)
returns public.informativos
language plpgsql
security definer
set search_path = public
as $$
declare
  v_atual public.informativos := public.exigir_gestor_informativo(p_id);
  v_descricao text := btrim(coalesce(p_descricao, ''));
  v_resultado public.informativos;
begin
  -- Descrição curta para quem usa leitor de tela: obrigatória (RF-010).
  if char_length(v_descricao) not between 1 and 200 then
    raise exception 'descricao_obrigatoria';
  end if;
  -- JPEG (assinatura FF D8 FF) e tamanhos máximos: 500 KB para leitura, 60 KB para a miniatura (CS-005).
  if p_leitura is null or p_miniatura is null
     or octet_length(p_leitura) > 512000 or octet_length(p_miniatura) > 61440
     or substring(p_leitura from 1 for 3) <> '\xffd8ff'::bytea
     or substring(p_miniatura from 1 for 3) <> '\xffd8ff'::bytea then
    raise exception 'imagem_invalida';
  end if;

  insert into public.imagens_informativo (informativo_id, leitura, miniatura)
  values (v_atual.id, p_leitura, p_miniatura)
  on conflict (informativo_id) do update set leitura = excluded.leitura, miniatura = excluded.miniatura;

  -- Tudo na mesma transação: a nova versão muda o endereço da imagem (cache); trocar a imagem de um
  -- informativo já publicado conta como edição.
  update public.informativos
     set imagem_alt = v_descricao,
         imagem_versao = clock_timestamp(),
         editado_em = case when publicado_em is not null then public.agora_sp() else editado_em end
   where id = v_atual.id
   returning * into v_resultado;
  return v_resultado;
end;
$$;

-- Apaga a imagem e a descrição. Sem imagem: não faz nada (e não conta como edição).
create function public.remover_imagem_informativo(p_id uuid)
returns public.informativos
language plpgsql
security definer
set search_path = public
as $$
declare
  v_atual public.informativos := public.exigir_gestor_informativo(p_id);
  v_resultado public.informativos;
begin
  if v_atual.imagem_versao is null then
    return v_atual;
  end if;
  delete from public.imagens_informativo where informativo_id = v_atual.id;
  update public.informativos
     set imagem_alt = null,
         imagem_versao = null,
         editado_em = case when publicado_em is not null then public.agora_sp() else editado_em end
   where id = v_atual.id
   returning * into v_resultado;
  return v_resultado;
end;
$$;

revoke execute on function public.salvar_imagem_informativo(uuid, text, bytea, bytea) from public, anon;
revoke execute on function public.remover_imagem_informativo(uuid) from public, anon;
grant execute on function public.salvar_imagem_informativo(uuid, text, bytea, bytea) to authenticated;
grant execute on function public.remover_imagem_informativo(uuid) to authenticated;
