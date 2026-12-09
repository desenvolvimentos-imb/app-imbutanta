-- Quiz com imagens (feature 016): publicar. `validar_quiz_para_publicar` é REDEFINIDA (a 005 não é editada) com dois campos novos:
-- `imagem` (da pergunta, logo depois do enunciado) e `imagem:M` (da alternativa M, logo depois do texto dela): descrição em branco.
-- Quiz sem imagem: resultado IGUAL ao de antes. `publicar_quiz` não muda: ela só repassa pergunta e campo.
create or replace function public.validar_quiz_para_publicar(p_quiz uuid)
returns table (pergunta integer, campo text)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  r record;
  a record;
  v_n integer := 0;
  v_total integer;
  v_vistas text[];
  v_norma text;
begin
  select count(*) into v_total from public.perguntas_quiz where quiz_id = p_quiz;
  if v_total = 0 then
    return query select 0, 'quiz'::text;
    return;
  end if;
  for r in select p.id, p.enunciado, g.alternativa_id
             from public.perguntas_quiz p left join public.gabaritos_quiz g on g.pergunta_id = p.id
            where p.quiz_id = p_quiz order by p.posicao loop
    v_n := v_n + 1;
    if btrim(r.enunciado) = '' then
      return query select v_n, 'enunciado'::text;
      return;
    end if;
    -- Imagem da pergunta (feature 016): a descrição é obrigatória. O banco já a exige ao gravar; aqui é a segunda camada.
    if exists (select 1 from public.imagens_quiz i
                where i.quiz_id = p_quiz and i.pergunta_id = r.id and i.alternativa_id is null and btrim(i.descricao) = '') then
      return query select v_n, 'imagem'::text;
      return;
    end if;
    if (select count(*) from public.alternativas_quiz where pergunta_id = r.id) < 2 then
      return query select v_n, 'alternativas'::text;
      return;
    end if;
    v_vistas := '{}';
    for a in select x.id, x.texto, x.posicao from public.alternativas_quiz x where x.pergunta_id = r.id order by x.posicao loop
      if btrim(a.texto) = '' then
        return query select v_n, 'alternativa:' || a.posicao;
        return;
      end if;
      if exists (select 1 from public.imagens_quiz i
                  where i.quiz_id = p_quiz and i.alternativa_id = a.id and btrim(i.descricao) = '') then
        return query select v_n, 'imagem:' || a.posicao;
        return;
      end if;
      v_norma := public.normalizar_nome_ministerio(a.texto);
      if v_norma = any (v_vistas) then
        return query select v_n, 'repetida:' || a.posicao;
        return;
      end if;
      v_vistas := v_vistas || v_norma;
    end loop;
    if r.alternativa_id is null then
      return query select v_n, 'correta'::text;
      return;
    end if;
  end loop;
end $$;

revoke execute on function public.validar_quiz_para_publicar(uuid) from public, anon, authenticated;
