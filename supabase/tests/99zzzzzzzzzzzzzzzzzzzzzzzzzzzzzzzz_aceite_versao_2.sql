-- Versão 2 dos termos e da política (A10, D-138; migrações 0055 e 0057): a mais nova que o banco aceita é a 2, mas a vigente para quem
-- já tem conta continua 1 até a função da equipe subir, só no dia da vigência ou depois (o que a 0057 chama); o app de hoje (que pede e
-- manda `current`) não muda nada; quem aceitou a 1 pode aceitar a 2 no app; o cadastro grava a 2; fora de 1 a 2, versao_invalida; a
-- chave não serve a outra versão; em só leitura, aceitar continua possível. Pessoas FICTÍCIAS: Ivo (aceitou a 1 no cadastro), Jade
-- (cadastro já na 2) e Kim (só leitura). Tudo em uma transação desfeita no fim.
\set ON_ERROR_STOP 1
\set ivo  '''00000000-0000-0000-0000-0000000006a1'''
\set jade '''00000000-0000-0000-0000-0000000006a2'''
\set kim  '''00000000-0000-0000-0000-0000000006a3'''

begin;
set local clarevo.today = '2026-12-04';
-- O ponto de partida é o de antes da vigência, qualquer que seja a data escrita na 0057 (o teste não depende do dia em que roda).
alter table public.legal_settings disable trigger legal_settings_guard;
update public.legal_settings set current_version = 1, changed_at = null;
alter table public.legal_settings enable trigger legal_settings_guard;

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
-- 1. A vigente é a 1 e a mais nova é a 2; os privilégios continuam os da 0024; o resto é interno.
-- ---------------------------------------------------------------------------
do $$
declare
  f text;
  r text;
  p text;
begin
  assert public.clarevo_legal_version() = 1, 'a vigente continua a 1';
  assert public.clarevo_legal_max_version() = 2, 'a Versão 2 existe';
  assert has_function_privilege('authenticated', 'public.accept_legal_terms(integer, text)', 'execute')
     and not has_function_privilege('anon', 'public.accept_legal_terms(integer, text)', 'execute')
     and not has_function_privilege('service_role', 'public.accept_legal_terms(integer, text)', 'execute'), 'aceitar só com sessão';
  foreach f in array array['clarevo_legal_version()', 'clarevo_legal_max_version()', 'clarevo_legal_from_signup()',
                           'clarevo_staff_set_legal_version(integer, date)'] loop
    foreach r in array array['anon', 'authenticated', 'service_role'] loop
      assert not has_function_privilege(r, 'public.' || f, 'execute'), r || ' não executa ' || f;
    end loop;
  end loop;
  assert (select relrowsecurity from pg_class where oid = 'public.legal_settings'::regclass), 'RLS ligada';
  foreach r in array array['anon', 'authenticated', 'service_role'] loop
    foreach p in array array['select', 'insert', 'update', 'delete'] loop
      assert not has_table_privilege(r, 'public.legal_settings', p), r || ' sem ' || p || ' em legal_settings';
    end loop;
  end loop;
  assert (select count(*) from public.legal_settings) = 1, 'uma linha só';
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
-- 2. Ivo: o app lê a 1 aceita e a 1 como vigente (o app de hoje, que pede `current`, não mostra nada e, se mandar a 1, nada muda); a
--    2 pode ser aceita antes da vigência (o app novo só pede depois, mas ninguém fica travado).
-- ---------------------------------------------------------------------------
set role authenticated;
select pg_temp.as_('ivo');
do $$
declare
  r jsonb;
begin
  r := public.my_legal_acceptance();
  assert r ->> 'current' = '1' and r ->> 'version' = '1', 'Ivo tem a 1, e a 1 é a vigente: ' || r::text;
  r := public.accept_legal_terms(1, 'v2-ivo-0001');
  assert r ->> 'version' = '1', 'aceitar a 1 de novo (app de hoje) não falha e não muda nada: ' || r::text;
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
  assert r ->> 'current' = '1' and r ->> 'version' = '2' and (r ->> 'accepted_at')::timestamptz = now(), 'Ivo aceitou a 2 agora: ' || r::text;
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

-- ---------------------------------------------------------------------------
-- 4. A vigência (0057): a função da equipe só sobe a vigente no dia da vigência (de Brasília) ou depois; antes, sem data, com versão
--    que não existe ou de novo, nada muda e a resposta diz por quê. Nunca desce. A linha que a 0057 roda hoje (sem data) não muda nada.
-- ---------------------------------------------------------------------------
do $$
declare
  v_today date := (now() at time zone 'America/Sao_Paulo')::date;
  r jsonb;
begin
  r := public.clarevo_staff_set_legal_version(2, null);
  assert r = '{"resultado": "data_nao_marcada", "versao_vigente": 1}'::jsonb, 'sem data, nada: ' || r::text;
  r := public.clarevo_staff_set_legal_version(2, v_today + 1);
  assert r ->> 'resultado' = 'antes_da_data' and r ->> 'versao_vigente' = '1' and r ->> 'vigencia' = (v_today + 1)::text, 'na véspera, nada: ' || r::text;
  r := public.clarevo_staff_set_legal_version(3, v_today);
  assert r ->> 'resultado' = 'versao_invalida', 'a 3 não existe: ' || r::text;
  r := public.clarevo_staff_set_legal_version(null, v_today);
  assert r ->> 'resultado' = 'versao_invalida', 'sem versão: ' || r::text;
  r := public.clarevo_staff_set_legal_version(1, v_today);
  assert r = '{"resultado": "ja_vigente", "versao_vigente": 1}'::jsonb, 'a 1 já vale: ' || r::text;
  assert public.clarevo_legal_version() = 1, 'até aqui, a vigente continua a 1';
  -- No dia da vigência: sobe, e a leitura do app passa a dizer 2.
  r := public.clarevo_staff_set_legal_version(2, v_today);
  assert r = '{"resultado": "vigente", "versao_vigente": 2}'::jsonb, 'no dia, a 2 passa a valer: ' || r::text;
  assert public.clarevo_legal_version() = 2 and (select changed_at from public.legal_settings) = now(), 'a vigente é a 2, com a hora';
  -- De novo (ou com uma data antiga): já vale; e nunca desce.
  assert public.clarevo_staff_set_legal_version(2, v_today - 10) ->> 'resultado' = 'ja_vigente', 'de novo, nada muda';
  assert public.clarevo_staff_set_legal_version(1, v_today) ->> 'resultado' = 'ja_vigente', 'não desce para a 1';
  assert public.clarevo_legal_version() = 2, 'continua a 2';
end $$;
-- Nem direto no SQL Editor: descer a vigente, apagar a linha ou esvaziar a tabela é recusado; o mesmo valor passa.
select pg_temp.expect_code($q$update public.legal_settings set current_version = 1$q$, 'versao_nao_desce', 'PT409');
select pg_temp.expect_code($q$delete from public.legal_settings$q$, 'versao_nao_sai', 'PT409');
select pg_temp.expect_code($q$truncate public.legal_settings$q$, 'versao_nao_sai', 'PT409');
update public.legal_settings set changed_at = changed_at;
do $$ begin
  assert public.clarevo_legal_version() = 2 and (select count(*) from public.legal_settings) = 1, 'a 2 e a linha continuam';
  assert not has_function_privilege('authenticated', 'public.clarevo_legal_settings_guard()', 'execute')
     and not has_function_privilege('anon', 'public.clarevo_legal_settings_guard()', 'execute')
     and not has_function_privilege('service_role', 'public.clarevo_legal_settings_guard()', 'execute'), 'o gatilho é interno';
end $$;
set role authenticated;
select pg_temp.as_('kim');
do $$
declare
  r jsonb;
begin
  r := public.my_legal_acceptance();
  assert r ->> 'current' = '2' and r ->> 'version' = '2', 'depois da vigência, o app lê a 2 como vigente: ' || r::text;
end $$;
reset role;

-- A linha da 0057 sem a data (como está no repositório até o dia do lançamento; o aceite.test confere o texto da 0057): nada muda. O
-- teste desliga o gatilho só para voltar ao ponto de partida.
alter table public.legal_settings disable trigger legal_settings_guard;
update public.legal_settings set current_version = 1, changed_at = null;
alter table public.legal_settings enable trigger legal_settings_guard;
do $$ begin
  assert public.clarevo_staff_set_legal_version(2, null) ->> 'resultado' = 'data_nao_marcada', 'a 0057 sem data responde data_nao_marcada';
  assert public.clarevo_legal_version() = 1, 'sem a data, a vigente continua a 1';
end $$;

rollback;
