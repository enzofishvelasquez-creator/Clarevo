-- Versão 2 dos termos e da política (A10, D-138; migração 0055): a mais nova é a 2; quem aceitou a 1 aceita a 2 no app; o app de antes
-- da troca (que ainda manda a 1) continua funcionando; o cadastro grava a 2; fora de 1 a 2, versao_invalida; a chave não serve a outra
-- versão; em só leitura, aceitar continua possível. Pessoas FICTÍCIAS: Ivo (aceitou a 1 no cadastro), Jade (cadastro já na 2) e Kim (só
-- leitura). Tudo em uma transação desfeita no fim.
\set ON_ERROR_STOP 1
\set ivo  '''00000000-0000-0000-0000-0000000006a1'''
\set jade '''00000000-0000-0000-0000-0000000006a2'''
\set kim  '''00000000-0000-0000-0000-0000000006a3'''

begin;
set local clarevo.today = '2026-12-04';

create function pg_temp.expect_code(p_sql text, p_code text, p_state text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    if sqlerrm = p_code and sqlstate = p_state then return; end if;
    raise exception 'esperado % (%), veio "%" (%) em: %', p_code, p_state, sqlerrm, sqlstate, left(p_sql, 300);
  end;
  raise exception 'esperado erro %, mas passou: %', p_code, left(p_sql, 300);
end $$;

create temp table ids (name text primary key, id uuid);
grant select, insert on ids to authenticated, anon, service_role;
create function pg_temp.id(p_name text) returns uuid language sql as $$ select id from ids where name = p_name $$;
create function pg_temp.as_(p_name text) returns text language sql as $$
  select set_config('request.jwt.claim.sub', coalesce(pg_temp.id(p_name)::text, ''), true)
$$;
create function pg_temp.rows_of(p_name text) returns text language sql security definer set search_path = public, pg_temp as $$
  select coalesce(string_agg(version::text || ':' || origin, ',' order by version), '') from public.legal_acceptances where person_id = pg_temp.id(p_name)
$$;

insert into ids values ('ivo', :ivo), ('jade', :jade), ('kim', :kim);
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data, created_at) values
  (:ivo,  'ivo.v2@exemplo.test',  now(), '{"display_name":"Ivo","terms_version":"1"}', now() - interval '40 days'),
  (:jade, 'jade.v2@exemplo.test', now(), '{"display_name":"Jade","terms_version":"2"}', now()),
  (:kim,  'kim.v2@exemplo.test',  now(), '{"display_name":"Kim","terms_version":"1"}', now() - interval '40 days');

-- ---------------------------------------------------------------------------
-- 1. A mais nova é a 2; os privilégios continuam os da 0024.
-- ---------------------------------------------------------------------------
do $$ begin
  assert public.clarevo_legal_version() = 2, 'a Versão 2 existe';
  assert has_function_privilege('authenticated', 'public.accept_legal_terms(integer, text)', 'execute')
     and not has_function_privilege('anon', 'public.accept_legal_terms(integer, text)', 'execute')
     and not has_function_privilege('service_role', 'public.accept_legal_terms(integer, text)', 'execute'), 'aceitar só com sessão';
  assert not has_function_privilege('authenticated', 'public.clarevo_legal_version()', 'execute')
     and not has_function_privilege('service_role', 'public.clarevo_legal_version()', 'execute'), 'a versão é interna';
end $$;

set role authenticated;
do $$
declare
  p text;
begin
  foreach p in array array['ivo', 'jade', 'kim'] loop
    perform pg_temp.as_(p);
    perform public.ensure_personal_space('Conta principal');
  end loop;
end $$;
reset role;
do $$ begin
  assert pg_temp.rows_of('ivo') = '1:cadastro', 'Ivo aceitou a 1 no cadastro';
  assert pg_temp.rows_of('jade') = '2:cadastro', 'Jade, cadastrada depois da troca, aceitou a 2 no cadastro: ' || pg_temp.rows_of('jade');
end $$;

-- ---------------------------------------------------------------------------
-- 2. Ivo: o app lê a 1 aceita e a 2 como a mais nova; o app de antes da troca (manda a 1) continua; o de depois aceita a 2.
-- ---------------------------------------------------------------------------
set role authenticated;
select pg_temp.as_('ivo');
do $$
declare
  r jsonb;
begin
  r := public.my_legal_acceptance();
  assert r ->> 'current' = '2' and r ->> 'version' = '1', 'Ivo tem a 1, a mais nova é a 2: ' || r::text;
  r := public.accept_legal_terms(1, 'v2-ivo-0001');
  assert r ->> 'version' = '1', 'aceitar a 1 de novo (app de antes da troca) não falha e não muda nada: ' || r::text;
end $$;
select pg_temp.expect_code($q$select public.accept_legal_terms(3, 'v2-ivo-0002')$q$, 'versao_invalida', '22023');
select pg_temp.expect_code($q$select public.accept_legal_terms(0, 'v2-ivo-0003')$q$, 'versao_invalida', '22023');
select pg_temp.expect_code($q$select public.accept_legal_terms(null, 'v2-ivo-0004')$q$, 'versao_invalida', '22023');
-- A chave já usada para a 1 não serve para a 2.
select pg_temp.expect_code($q$select public.accept_legal_terms(2, 'v2-ivo-0001')$q$, 'chave_reutilizada', 'PT409');
do $$
declare
  r jsonb;
begin
  r := public.accept_legal_terms(2, 'v2-ivo-0005');
  assert r ->> 'current' = '2' and r ->> 'version' = '2' and (r ->> 'accepted_at')::timestamptz = now(), 'Ivo aceitou a 2 agora: ' || r::text;
  assert public.accept_legal_terms(2, 'v2-ivo-0005') = r, 'a mesma chave devolve o mesmo resultado';
  assert public.my_legal_acceptance() = r, 'a leitura mostra a 2';
end $$;
reset role;
do $$ begin
  assert pg_temp.rows_of('ivo') = '1:cadastro,2:app', 'a 1 do cadastro e a 2 do app: ' || pg_temp.rows_of('ivo');
  assert not exists (select 1 from public.context_activity where person_id = pg_temp.id('ivo')), 'aceitar não conta como anotação';
end $$;

-- ---------------------------------------------------------------------------
-- 3. Em só leitura (cobrança valendo e teste acabado), aceitar a 2 continua possível.
-- ---------------------------------------------------------------------------
do $$ begin
  perform public.clarevo_staff_set_billing_start(now() - interval '30 days');
  update public.persons set created_at = now() - interval '40 days' where id = pg_temp.id('kim');
  assert public.clarevo_access(pg_temp.id('kim')) ->> 'status' = 'leitura', 'Kim em só leitura';
end $$;
set role authenticated;
select pg_temp.as_('kim');
select public.accept_legal_terms(2, 'v2-kim-0001');
reset role;
do $$ begin
  assert pg_temp.rows_of('kim') = '1:cadastro,2:app', 'Kim aceitou a 2 em só leitura: ' || pg_temp.rows_of('kim');
end $$;

rollback;
