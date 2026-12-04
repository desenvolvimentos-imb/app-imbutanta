-- Quiz (feature 011): o RESUMO para quem gerencia, sem identificar ninguém (RF-032, decisões D8 e D14). Considera a última tentativa de
-- cada pessoa na versão ATUAL do quiz. Com menos de 3 pessoas devolve só `{"suficiente": false}`: nenhuma quantidade e nenhuma média
-- (a chave nem existe), para que ninguém seja identificado por dedução. Com 3 ou mais: `pessoas` e `media_percentual`
-- (round(100 * soma dos acertos / soma dos totais)). Sem datas, sem ids, sem listas. NÃO é `stable` de propósito: `exigir_gestor_estudo`
-- trava a linha do estudo, e função `stable` roda em transação só de leitura pela API (erro 25006).
create or replace function public.resumo_quiz(p_estudo uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_estudo public.estudos := public.exigir_gestor_estudo(p_estudo);
  v_quiz public.quizzes;
  v_pessoas integer;
  v_media integer;
begin
  select * into v_quiz from public.quizzes where estudo_id = v_estudo.id;
  if not found then
    return jsonb_build_object('suficiente', false);
  end if;
  select count(*), round(100.0 * sum(u.acertos) / nullif(sum(u.total), 0))::integer
    into v_pessoas, v_media
    from (select distinct on (t.pessoa_id) t.acertos, t.total
            from public.tentativas_quiz t
           where t.quiz_id = v_quiz.id and t.versao = v_quiz.versao
           order by t.pessoa_id, t.criado_em desc, t.id desc) u;
  if v_pessoas < 3 then
    return jsonb_build_object('suficiente', false);
  end if;
  return jsonb_build_object('suficiente', true, 'pessoas', v_pessoas, 'media_percentual', v_media);
end $$;

revoke execute on function public.resumo_quiz(uuid) from public, anon;
grant execute on function public.resumo_quiz(uuid) to authenticated;
