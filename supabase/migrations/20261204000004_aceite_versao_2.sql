-- Clarevo · migração 0055 · Versão 2 dos termos de uso e da política de privacidade, com novo aceite de quem já tem conta (A10, D-138,
-- decisão D6). Depois de 20261204000003_contas_excluidas.sql.
-- Quem tem conta aceitou a "Versão preliminar" (versão 1). Os textos finais são a Versão 2 (docs/legal/versoes.md), e quem já tem conta
-- aceita a Versão 2 no próximo acesso, antes de usar o app; quem se cadastra depois da troca aceita a Versão 2 no cadastro, como hoje.
--
-- O que muda em relação à 0024 (L1 e L4):
-- V1. clarevo_legal_version() passa a ser a versão mais nova que existe (2), e não mais a versão que o app pede. Qual versão o app pede é
--     uma constante só, no núcleo (LEGAL_VERSION_2_ON em packages/core/src/aceite.ts), desligada até o dia do lançamento. Assim esta
--     migração pode ser aplicada antes do dia: com o app deste ramo publicado e a constante desligada, o app continua pedindo e mandando a
--     versão 1, e nada muda para ninguém; no dia, a troca é só a do app.
--
-- ORDEM (importa): aplicar só DEPOIS de publicar o app deste ramo, e ANTES de publicar o app com a constante ligada.
--   - Antes de publicar o app deste ramo, NÃO: o app publicado hoje pede a versão `current` de my_legal_acceptance; com esta migração, ele
--     pediria a todo mundo um novo aceite com o texto antigo e gravaria a versão 2 sem os textos da Versão 2 publicados.
--   - Ligar a constante antes desta migração, NÃO: o aceite da 2 seria recusado (versao_invalida) e o aviso não sairia da frente.
-- V2. accept_legal_terms(p_version, p_key) aceita qualquer versão de 1 até a mais nova (antes, só a vigente). Fora disso, versao_invalida.
--     O resto continua: idempotente pela chave, vale em só leitura e não conta como anotação.
-- V3. O cadastro (clarevo_legal_from_signup, 0024) já grava uma versão de 1 até clarevo_legal_version(): sem mudança.
-- V4. my_legal_acceptance continua igual: current (agora a mais nova, 2), version (a maior aceita) e accepted_at. O app decide pelo que
--     pede (a constante), não por current.
--
-- Aplicar no SQL Editor depois da 0054 (docs/05, passo 12av). Testes em
-- supabase/tests/99zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz_aceite_versao_2.sql (e os da 0024, ajustados, em 99zzz_aceite.sql).

create or replace function public.clarevo_legal_version()
returns integer
language sql
immutable
set search_path = public
as $$
  select 2;
$$;

-- A função da 0024, com a versão de 1 até a mais nova (V2).
create or replace function public.accept_legal_terms(p_version integer, p_key text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_hash text;
  v_op public.record_operations%rowtype;
  v_ctx uuid;
begin
  if v_uid is null then
    raise exception 'nao_autenticado' using errcode = '42501';
  end if;
  perform public.clarevo_check_key(p_key);
  v_hash := md5(jsonb_build_array('aceitar_termos', p_version)::text);
  perform pg_advisory_xact_lock(hashtext('op:' || v_uid::text || ':' || p_key));
  select * into v_op from public.record_operations where actor_id = v_uid and idempotency_key = p_key;
  if found then
    if v_op.action <> 'aceitar_termos' or v_op.request_hash <> v_hash then
      raise exception 'chave_reutilizada' using errcode = 'PT409';
    end if;
    return public.clarevo_legal_result(v_uid);
  end if;

  select c.id into v_ctx from public.financial_contexts c
    join public.persons p on p.id = c.owner_person_id and p.deleted_at is null
   where c.owner_person_id = v_uid and c.kind = 'pessoal';
  if v_ctx is null then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  if p_version is null or p_version < 1 or p_version > public.clarevo_legal_version() then
    raise exception 'versao_invalida' using errcode = '22023';
  end if;

  insert into public.legal_acceptances (person_id, version, origin) values (v_uid, p_version, 'app') on conflict do nothing;
  insert into public.record_operations (actor_id, idempotency_key, action, context_id, request_hash, record_id, commitment_id, target_id)
  values (v_uid, p_key, 'aceitar_termos', v_ctx, v_hash, null, null, null);
  return public.clarevo_legal_result(v_uid);
end;
$$;

-- Privilégios: os mesmos da 0024.
revoke all on function public.clarevo_legal_version() from public, anon, authenticated;
revoke all on function public.accept_legal_terms(integer, text) from public, anon, authenticated;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    execute 'revoke all on function public.clarevo_legal_version() from service_role';
    execute 'revoke all on function public.accept_legal_terms(integer, text) from service_role';
  end if;
end $$;
grant execute on function public.accept_legal_terms(integer, text) to authenticated;
