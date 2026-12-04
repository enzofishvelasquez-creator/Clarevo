-- Registro de acesso do Marco Civil (A5, D-138; migração 0052): o IP só do cabeçalho cf-connecting-ip (nunca o x-forwarded-for nem um
-- valor inventado), sem porta; no máximo um registro por pessoa por hora, decidido no banco; ninguém do app lê nem grava a tabela direto
-- (nem a chave de serviço); o registro continua depois da exclusão da conta; a limpeza apaga só o que passou de 6 meses; a consulta da
-- equipe. Pessoas FICTÍCIAS: Lia, Raul e Tom. Tudo em uma transação desfeita no fim.
\set ON_ERROR_STOP 1
\set lia  '''00000000-0000-0000-0000-0000000005a1'''
\set raul '''00000000-0000-0000-0000-0000000005a2'''
\set tom  '''00000000-0000-0000-0000-0000000005a3'''

begin;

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
-- Só o código do erro (a mensagem de "permission denied" traz o nome do objeto).
create function pg_temp.expect_state(p_sql text, p_state text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    if sqlstate = p_state then return; end if;
    raise exception 'esperado o código %, veio "%" (%) em: %', p_state, sqlerrm, sqlstate, left(p_sql, 300);
  end;
  raise exception 'esperado o código %, mas passou: %', p_state, left(p_sql, 300);
end $$;

create temp table ids (name text primary key, id uuid);
grant select, insert on ids to authenticated, anon, service_role;
create function pg_temp.id(p_name text) returns uuid language sql as $$ select id from ids where name = p_name $$;
create function pg_temp.as_(p_name text) returns text language sql as $$
  select set_config('request.jwt.claim.sub', coalesce(pg_temp.id(p_name)::text, ''), true)
$$;
-- Os cabeçalhos que o PostgREST expõe (JSON com os nomes em minúsculas), como o Supabase os entrega.
create function pg_temp.headers(p_json text) returns text language sql as $$
  select set_config('request.headers', p_json, true)
$$;
-- Leituras e ajustes direto na tabela (sem a RLS), como o dono do banco.
create function pg_temp.logs(p_name text) returns text language sql security definer set search_path = public, pg_temp as $$
  select coalesce(string_agg(coalesce(host(a.ip), 'sem-ip'), ',' order by a.accessed_at, a.id), '') from public.access_logs a
   where a.person_id = pg_temp.id(p_name)
$$;
create function pg_temp.count_of(p_name text) returns bigint language sql security definer set search_path = public, pg_temp as $$
  select count(*) from public.access_logs a where a.person_id = pg_temp.id(p_name)
$$;
create function pg_temp.age_logs(p_name text, p_by interval) returns void language sql security definer set search_path = public, pg_temp as $$
  update public.access_logs set accessed_at = accessed_at - p_by where person_id = pg_temp.id(p_name)
$$;

insert into ids values ('lia', :lia), ('raul', :raul), ('tom', :tom);
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  (:lia,  'lia.acesso@exemplo.test',  now(), '{"display_name":"Lia","terms_version":"1"}'),
  (:raul, 'raul.acesso@exemplo.test', now(), '{"display_name":"Raul","terms_version":"1"}'),
  (:tom,  'tom.acesso@exemplo.test',  now(), '{"display_name":"Tom","terms_version":"1"}');

-- ---------------------------------------------------------------------------
-- 1. Privilégios: o app só chama log_app_access; ninguém de fora lê, grava nem executa o resto; sem chave estrangeira.
-- ---------------------------------------------------------------------------
do $$
declare
  f text;
  r text;
  p text;
begin
  assert has_function_privilege('authenticated', 'public.log_app_access()', 'execute')
     and not has_function_privilege('anon', 'public.log_app_access()', 'execute')
     and not has_function_privilege('service_role', 'public.log_app_access()', 'execute'), 'só quem tem sessão registra o próprio acesso';
  foreach f in array array['clarevo_request_ip()', 'clarevo_staff_access_log(uuid, timestamp with time zone, timestamp with time zone)',
                           'clarevo_purge_access_logs(timestamp with time zone)'] loop
    foreach r in array array['anon', 'authenticated', 'service_role'] loop
      assert not has_function_privilege(r, 'public.' || f, 'execute'), r || ' não executa ' || f;
    end loop;
  end loop;
  assert (select relrowsecurity from pg_class where oid = 'public.access_logs'::regclass), 'RLS ligada';
  assert not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'access_logs'), 'nenhuma política';
  foreach r in array array['anon', 'authenticated', 'service_role'] loop
    foreach p in array array['select', 'insert', 'update', 'delete', 'truncate'] loop
      assert not has_table_privilege(r, 'public.access_logs', p), r || ' sem ' || p || ' na tabela';
    end loop;
    assert not has_sequence_privilege(r, 'public.access_logs_id_seq', 'usage'), r || ' sem a sequência';
  end loop;
  assert not exists (select 1 from pg_constraint where conrelid = 'public.access_logs'::regclass and contype = 'f'),
    'nenhuma chave estrangeira: nada apaga o registro em cascata';
  assert not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'access_logs'
                      and column_name ~ 'port|porta|agent|email'), 'sem porta, navegador nem e-mail';
end $$;

-- ---------------------------------------------------------------------------
-- 2. Sem sessão, nada.
-- ---------------------------------------------------------------------------
set role authenticated;
select set_config('request.jwt.claim.sub', '', true);
select pg_temp.headers('{"cf-connecting-ip":"203.0.113.9"}');
select pg_temp.expect_code($q$select public.log_app_access()$q$, 'nao_autenticado', '42501');
reset role;
set role anon;
select pg_temp.expect_state($q$select public.log_app_access()$q$, '42501');
reset role;

-- ---------------------------------------------------------------------------
-- 3. O IP é o do cf-connecting-ip; a primeira entrada do x-forwarded-for (que o navegador pode inventar) nunca vale.
-- ---------------------------------------------------------------------------
set role authenticated;
select pg_temp.as_('lia');
select pg_temp.headers('{"x-forwarded-for":"198.51.100.250, 203.0.113.7","cf-connecting-ip":" 203.0.113.7 ","x-real-ip":"10.0.0.1"}');
select public.log_app_access();
reset role;
do $$ begin
  assert pg_temp.logs('lia') = '203.0.113.7', 'o IP da Cloudflare, sem espaços: ' || pg_temp.logs('lia');
  assert (select accessed_at from public.access_logs where person_id = pg_temp.id('lia')) = now(), 'a hora do acesso (UTC no banco)';
end $$;

-- Na mesma hora, nenhuma linha nova, mesmo de outro IP (o limite é do banco, não do app).
set role authenticated;
select pg_temp.as_('lia');
select pg_temp.headers('{"cf-connecting-ip":"2001:db8::1"}');
select public.log_app_access();
select public.log_app_access();
reset role;
do $$ begin
  assert pg_temp.count_of('lia') = 1, 'no máximo um por hora: ' || pg_temp.logs('lia');
end $$;

-- Passada a hora (59 minutos ainda não), um registro novo; o IPv6 vale.
select pg_temp.age_logs('lia', interval '59 minutes');
set role authenticated;
select pg_temp.as_('lia');
select public.log_app_access();
reset role;
do $$ begin assert pg_temp.count_of('lia') = 1, 'com 59 minutos, ainda o mesmo registro'; end $$;
select pg_temp.age_logs('lia', interval '2 minutes');
set role authenticated;
select pg_temp.as_('lia');
select public.log_app_access();
reset role;
do $$ begin
  assert pg_temp.logs('lia') = '203.0.113.7,2001:db8::1', 'depois de uma hora, o segundo registro, com o IPv6: ' || pg_temp.logs('lia');
end $$;

-- Sem o cf-connecting-ip, ou com um valor que não é um endereço, o acesso é registrado sem IP: nunca o x-forwarded-for.
do $$
declare
  h text;
  i int := 0;
begin
  foreach h in array array[
    '{"x-forwarded-for":"198.51.100.250"}',
    '{"cf-connecting-ip":"não é ip","x-forwarded-for":"198.51.100.250"}',
    '{"cf-connecting-ip":"10.0.0.0/8"}',
    '{"cf-connecting-ip":"' || repeat('1', 80) || '"}',
    '{"cf-connecting-ip":""}',
    'isto não é json',
    ''] loop
    i := i + 1;
    perform pg_temp.age_logs('raul', interval '2 hours');
    perform pg_temp.headers(h);
    perform pg_temp.as_('raul');
    perform public.log_app_access();
  end loop;
  assert pg_temp.count_of('raul') = i and pg_temp.logs('raul') = array_to_string(array_fill('sem-ip'::text, array[i]), ','),
    'sem o cabeçalho certo, o IP fica nulo: ' || pg_temp.logs('raul');
  assert not exists (select 1 from public.access_logs where ip = '198.51.100.250'), 'o x-forwarded-for nunca é gravado';
end $$;

-- ---------------------------------------------------------------------------
-- 4. Pelo app, a tabela não se lê nem se grava (nem a própria linha).
-- ---------------------------------------------------------------------------
set role authenticated;
select pg_temp.as_('lia');
select pg_temp.expect_state($q$select count(*) from public.access_logs$q$, '42501');
select pg_temp.expect_state($q$insert into public.access_logs (person_id, ip) values (auth.uid(), '192.0.2.1')$q$, '42501');
select pg_temp.expect_state($q$delete from public.access_logs$q$, '42501');
select pg_temp.expect_state($q$select * from public.clarevo_staff_access_log(auth.uid())$q$, '42501');
select pg_temp.expect_state($q$select public.clarevo_purge_access_logs()$q$, '42501');
reset role;
set role service_role;
select pg_temp.expect_state($q$select count(*) from public.access_logs$q$, '42501');
select pg_temp.expect_state($q$select * from public.clarevo_staff_access_log(null)$q$, '42501');
reset role;

-- ---------------------------------------------------------------------------
-- 5. Excluir a conta não apaga o registro de acesso (obrigação legal, até os 6 meses).
-- ---------------------------------------------------------------------------
set role authenticated;
select pg_temp.as_('tom');
select pg_temp.headers('{"cf-connecting-ip":"192.0.2.44"}');
select public.ensure_personal_space('Conta principal');
select public.log_app_access();
select public.delete_my_account('EXCLUIR', 'acesso-tom-del-0001');
reset role;
do $$ begin
  assert not exists (select 1 from auth.users where id = pg_temp.id('tom')) and not exists (select 1 from public.persons where id = pg_temp.id('tom')),
    'a conta do Tom saiu';
  assert pg_temp.logs('tom') = '192.0.2.44', 'o registro de acesso do Tom continua: ' || pg_temp.logs('tom');
end $$;

-- ---------------------------------------------------------------------------
-- 6. A consulta da equipe (ordem judicial): só a conta pedida, no período pedido, em ordem.
-- ---------------------------------------------------------------------------
do $$
declare
  n int;
begin
  assert (select string_agg(host(ip), ',' order by accessed_at) from public.clarevo_staff_access_log(pg_temp.id('lia'))) = '203.0.113.7,2001:db8::1',
    'os dois registros da Lia, em ordem';
  select count(*) into n from public.clarevo_staff_access_log(pg_temp.id('lia'), now() - interval '30 minutes', now() + interval '1 minute');
  assert n = 1, 'só o do período: ' || n;
  assert (select count(*) from public.clarevo_staff_access_log(pg_temp.id('tom'))) = 1, 'também de conta excluída';
end $$;

-- ---------------------------------------------------------------------------
-- 7. A limpeza: só o que passou de 6 meses; nunca um prazo menor.
-- ---------------------------------------------------------------------------
select pg_temp.expect_code($q$select public.clarevo_purge_access_logs(now() - interval '5 months')$q$, 'prazo_invalido', '22023');
select pg_temp.expect_code($q$select public.clarevo_purge_access_logs(null)$q$, 'prazo_invalido', '22023');
do $$
declare
  r jsonb;
  before_lia bigint := pg_temp.count_of('lia');
begin
  -- O Tom (conta excluída) com 6 meses e 1 dia: sai. A Lia com 5 meses e 29 dias: fica.
  perform pg_temp.age_logs('tom', interval '6 months 1 day');
  perform pg_temp.age_logs('lia', interval '5 months 29 days');
  r := public.clarevo_purge_access_logs();
  assert r = '{"access_logs": 1}'::jsonb, 'uma linha apagada, só a contagem: ' || r::text;
  assert pg_temp.count_of('tom') = 0, 'o registro do Tom saiu depois de 6 meses';
  assert pg_temp.count_of('lia') = before_lia, 'os da Lia, com menos de 6 meses, ficam';
end $$;

-- Sem o pg_cron (banco local), a migração não agenda nada e não falha; no Supabase, o agendamento tem o nome da limpeza.
do $$ begin
  if not exists (select 1 from pg_extension where extname = 'pg_cron') then
    assert not exists (select 1 from pg_namespace where nspname = 'cron'), 'sem o pg_cron, nenhum esquema cron';
  else
    assert exists (select 1 from cron.job where jobname = 'clarevo-apagar-registros-de-acesso' and schedule = '41 6 * * *'), 'limpeza agendada';
  end if;
end $$;

rollback;
