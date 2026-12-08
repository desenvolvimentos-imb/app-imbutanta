-- Validação de telefone no BANCO (specs/013-cadastro-completo-perfil, ADR 0022): vale também para o acesso direto à API.
-- Contrato: specs/013-cadastro-completo-perfil/contracts/telefone.md e banco-rpc.md.
--
-- `validar_telefone(p_e164)` devolve NULO se o número é válido e o MOTIVO se não:
--   formato, ddd, tamanho, fixo, repetido (Brasil) e pais, numero, fixo (outros países).
-- O app (servidor) dá mensagens mais finas (código local x número) com a biblioteca; no banco o motivo geral é `numero`.

create function public.validar_telefone(p_e164 text)
returns text
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_digitos  text;
  v_nac      text;
  v_ddd      text;
  v_ddis     text[];
  v_achou_pais boolean := false;
  v_fixo     boolean := false;
  r          record;
begin
  if p_e164 is null or p_e164 !~ '^\+[1-9][0-9]{6,14}$' then
    return 'formato';
  end if;
  v_digitos := substr(p_e164, 2);

  -- Brasil: regra completa e mais estrita.
  if v_digitos like '55%' then
    v_nac := substr(v_digitos, 3);
    v_ddd := substr(v_nac, 1, 2);
    if v_ddd !~ '^(1[1-9]|2[12478]|3[1-578]|4[1-9]|5[13-5]|6[1-9]|7[13-579]|8[1-9]|9[1-9])$' then
      return 'ddd';
    end if;
    -- Número todo de dígitos iguais (ex.: 11 11111-1111).
    if v_nac ~ '^(\d)\1+$' then
      return 'repetido';
    end if;
    if length(v_nac) = 10 then
      -- DDD + 8 dígitos: telefone fixo (celular tem 9 dígitos).
      return case when substr(v_nac, 3, 1) ~ '[2-5]' then 'fixo' else 'tamanho' end;
    end if;
    if length(v_nac) <> 11 then
      return 'tamanho';
    end if;
    if substr(v_nac, 3, 1) <> '9' then
      return 'fixo';
    end if;
    -- Dígitos repetidos: o número do assinante (9 dígitos) todo igual (ex.: 11 99999-9999).
    if substr(v_nac, 3) ~ '^(\d)\1+$' then
      return 'repetido';
    end if;
    return null;
  end if;

  -- Demais países: o código do país precisa existir; o número nacional, ter tamanho e padrão possíveis; e, quando o país distingue, ser celular.
  for r in
    select pt.*
      from public.paises_telefone pt
     where v_digitos like pt.ddi || '%'
       and length(v_digitos) - length(pt.ddi) >= 4
  loop
    v_achou_pais := true;
    v_nac := substr(v_digitos, length(r.ddi) + 1);
    if length(v_nac) = any (r.tamanhos) and v_nac ~ ('^(?:' || r.padrao_numero || ')$') then
      if r.padrao_celular is null then
        return null;
      end if;
      if v_nac ~ ('^(?:' || r.padrao_celular || ')$') then
        return null;
      end if;
      v_fixo := true;
    end if;
  end loop;

  if not v_achou_pais then
    return 'pais';
  end if;
  return case when v_fixo then 'fixo' else 'numero' end;
end;
$$;

revoke execute on function public.validar_telefone(text) from public, anon;
grant execute on function public.validar_telefone(text) to authenticated;

-- Valida o telefone de TODA gravação em `dados_pessoais`, venha de onde vier (função, gatilho de cadastro ou o dono do banco). O país escolhido
-- precisa existir e conferir com o código do número. Se o telefone e o país não vêm juntos, deixa a restrição `check` recusar.
create function public.gatilho_dados_pessoais_validar()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_motivo text;
begin
  -- Formato ruim ou telefone sem país: deixa as restrições `check` da tabela recusarem (erro 23514).
  if new.telefone_e164 is null or new.telefone_pais is null
     or new.telefone_e164 !~ '^\+[1-9][0-9]{6,14}$' or new.telefone_pais !~ '^[A-Z]{2}$' then
    return new;
  end if;
  v_motivo := public.validar_telefone(new.telefone_e164);
  if v_motivo is null and not exists (
       select 1 from public.paises_telefone pt
        where pt.iso = new.telefone_pais and substr(new.telefone_e164, 2) like pt.ddi || '%') then
    v_motivo := 'pais';
  end if;
  if v_motivo is not null then
    raise exception 'telefone_invalido' using detail = v_motivo, errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger trg_dados_pessoais_validar
before insert or update of telefone_e164, telefone_pais on public.dados_pessoais
for each row execute function public.gatilho_dados_pessoais_validar();

revoke execute on function public.gatilho_dados_pessoais_validar() from public, anon, authenticated;
