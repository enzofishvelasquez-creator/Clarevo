-- Clarevo · migração 0055 · Versão 2 dos termos de uso e da política de privacidade: o banco passa a conhecer a Versão 2, sem ela valer
-- ainda para quem já tem conta (A10, D-138, decisão D6). Depois de 20261204000003_contas_excluidas.sql.
-- Quem tem conta aceitou a "Versão preliminar" (versão 1). Os textos finais são a Versão 2 (docs/legal/versoes.md). Os Termos da Versão
-- 1 (seção 8) prometem o aviso de mudança com pelo menos 30 dias de antecedência, no app e por e-mail. Por isso a troca tem duas fases:
-- - do dia do lançamento (o aviso) em diante, quem se cadastra aceita a Versão 2 no cadastro, e quem já tem conta vê o aviso no app,
--   sem travar nada;
-- - do dia da vigência em diante (pelo menos 30 dias depois do aviso), quem já tem conta aceita a Versão 2 no app, antes de usar.
--
-- Por isso o banco separa duas coisas:
-- V1. A versão VIGENTE para quem já tem conta (clarevo_legal_version(), o `current` de my_legal_acceptance) continua 1. Ela agora mora
--     em legal_settings (uma linha só) e só sobe pela função da equipe clarevo_staff_set_legal_version, chamada pela migração 0057
--     (20261204000006_versao_2_vigente.sql), que só faz alguma coisa no dia da vigência ou depois. O app de hoje, que pede `current`,
--     não muda nada para ninguém com esta migração. Um gatilho recusa descer a vigente ou apagar a linha, mesmo direto no SQL Editor.
-- V2. A versão MAIS NOVA que o banco aceita (clarevo_legal_max_version()) é a 2. O cadastro (clarevo_legal_from_signup) e o aceite
--     no app (accept_legal_terms) aceitam de 1 até ela: quem se cadastra a partir do aviso aceita a 2, e ninguém fica travado por
--     mandar a 2 antes de ela valer para quem já tinha conta.
-- V3. accept_legal_terms continua igual no resto: idempotente pela chave, vale em só leitura e não conta como anotação. Fora de 1 até a
--     mais nova, versao_invalida.
-- V4. my_legal_acceptance continua igual: current (a vigente, 1 até a 0057), version (a maior aceita) e accepted_at. O app pede a menor
--     entre a versão que as datas dele exigem e `current` (packages/core/src/aceite.ts, legalGateVersion).
--
-- ORDEM: segura em qualquer ordem em relação ao app. Com o app de hoje, nada muda (current continua 1, e aceitar a 1 continua valendo);
-- com o app novo antes desta migração, quem se cadastra mandando a 2 fica sem aceite gravado e aceita no app a vigente (1), sem trava.
-- A 0057 sem esta migração falha (a função da equipe não existe) e não muda nada.
--
-- Aplicar no SQL Editor depois da 0054 (docs/05, passo 12av). Testes em
-- supabase/tests/99zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz_aceite_versao_2.sql (e os da 0024, ajustados, em 99zzz_aceite.sql).

create table public.legal_settings (
  id boolean primary key default true check (id),
  current_version integer not null default 1 check (current_version between 1 and 1000),
  changed_at timestamptz
);
comment on table public.legal_settings is
  'A versão dos termos e da política vigente para quem já tem conta (A10, D-138). Uma linha só, mudada só por '
  'clarevo_staff_set_legal_version (migração 0057, no dia da vigência).';
insert into public.legal_settings (id) values (true) on conflict do nothing;

-- A vigente (V1): a da linha de legal_settings, ou 1 sem ela.
create or replace function public.clarevo_legal_version()
returns integer
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select s.current_version from public.legal_settings s where s.id), 1);
$$;

-- A mais nova que existe (V2).
create or replace function public.clarevo_legal_max_version()
returns integer
language sql
immutable
set search_path = public
as $$
  select 2;
$$;

-- O cadastro da 0024, com a versão de 1 até a mais nova (V2).
create or replace function public.clarevo_legal_from_signup()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_meta text;
  v_created timestamptz;
begin
  select u.raw_user_meta_data ->> 'terms_version', u.created_at into v_meta, v_created from auth.users u where u.id = new.id;
  if v_meta ~ '^[0-9]{1,4}$' and v_meta::integer between 1 and public.clarevo_legal_max_version() then
    insert into public.legal_acceptances (person_id, version, accepted_at, origin)
    values (new.id, v_meta::integer, coalesce(v_created, now()), 'cadastro')
    on conflict do nothing;
  end if;
  return null;
end;
$$;

-- O aceite da 0024, com a versão de 1 até a mais nova (V3).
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
  if p_version is null or p_version < 1 or p_version > public.clarevo_legal_max_version() then
    raise exception 'versao_invalida' using errcode = '22023';
  end if;

  insert into public.legal_acceptances (person_id, version, origin) values (v_uid, p_version, 'app') on conflict do nothing;
  insert into public.record_operations (actor_id, idempotency_key, action, context_id, request_hash, record_id, commitment_id, target_id)
  values (v_uid, p_key, 'aceitar_termos', v_ctx, v_hash, null, null, null);
  return public.clarevo_legal_result(v_uid);
end;
$$;

-- ---------------------------------------------------------------------------
-- Equipe (V1): a versão nova passa a valer para quem já tem conta, só no dia da vigência ou depois (o dia de Brasília). Nunca desce.
-- Devolve o que aconteceu, para quem roda no SQL Editor ler: 'vigente' (mudou agora), 'ja_vigente', 'antes_da_data' (nada mudou),
-- 'data_nao_marcada' (nada mudou) ou 'versao_invalida' (nada mudou). É o que a 0057 chama:
--   select public.clarevo_staff_set_legal_version(2, date '2027-01-15');
-- ---------------------------------------------------------------------------
create or replace function public.clarevo_staff_set_legal_version(p_version integer, p_effective_on date)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_today date := (now() at time zone 'America/Sao_Paulo')::date;
  v_current integer;
begin
  perform 1 from public.legal_settings where id for update;
  v_current := public.clarevo_legal_version();
  if p_version is null or p_version < 1 or p_version > public.clarevo_legal_max_version() then
    return jsonb_build_object('resultado', 'versao_invalida', 'versao_vigente', v_current);
  end if;
  if p_version <= v_current then
    return jsonb_build_object('resultado', 'ja_vigente', 'versao_vigente', v_current);
  end if;
  if p_effective_on is null then
    return jsonb_build_object('resultado', 'data_nao_marcada', 'versao_vigente', v_current);
  end if;
  if v_today < p_effective_on then
    return jsonb_build_object('resultado', 'antes_da_data', 'versao_vigente', v_current, 'vigencia', p_effective_on);
  end if;
  insert into public.legal_settings (id, current_version, changed_at) values (true, p_version, now())
  on conflict (id) do update set current_version = excluded.current_version, changed_at = excluded.changed_at;
  return jsonb_build_object('resultado', 'vigente', 'versao_vigente', p_version);
end;
$$;

-- V1 também fora da função da equipe: um update direto que desce a vigente, ou um delete (ou truncate) da linha, é recusado. Subir
-- direto continua possível, mas o caminho é a 0057. Depois de restaurar uma cópia de segurança de antes da vigência, rodar a 0057 de
-- novo (docs/05, passo 12ax).
create or replace function public.clarevo_legal_settings_guard()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op in ('DELETE', 'TRUNCATE') then
    raise exception 'versao_nao_sai' using errcode = 'PT409';
  end if;
  if new.current_version < old.current_version then
    raise exception 'versao_nao_desce' using errcode = 'PT409';
  end if;
  return new;
end;
$$;
create trigger legal_settings_guard before update or delete on public.legal_settings
  for each row execute function public.clarevo_legal_settings_guard();
create trigger legal_settings_guard_truncate before truncate on public.legal_settings
  for each statement execute function public.clarevo_legal_settings_guard();

-- Privilégios: os mesmos da 0024; a tabela e as funções novas, de ninguém de fora.
alter table public.legal_settings enable row level security;
revoke all on public.legal_settings from anon, authenticated;
revoke all on function public.clarevo_legal_version() from public, anon, authenticated;
revoke all on function public.clarevo_legal_max_version() from public, anon, authenticated;
revoke all on function public.clarevo_legal_from_signup() from public, anon, authenticated;
revoke all on function public.clarevo_staff_set_legal_version(integer, date) from public, anon, authenticated;
revoke all on function public.clarevo_legal_settings_guard() from public, anon, authenticated;
revoke all on function public.accept_legal_terms(integer, text) from public, anon, authenticated;
do $$
declare
  f text;
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    execute 'revoke all on public.legal_settings from service_role';
    foreach f in array array['clarevo_legal_version()', 'clarevo_legal_max_version()', 'clarevo_legal_from_signup()',
                             'clarevo_staff_set_legal_version(integer, date)', 'clarevo_legal_settings_guard()',
                             'accept_legal_terms(integer, text)'] loop
      execute format('revoke all on function public.%s from service_role', f);
    end loop;
  end if;
end $$;
grant execute on function public.accept_legal_terms(integer, text) to authenticated;
