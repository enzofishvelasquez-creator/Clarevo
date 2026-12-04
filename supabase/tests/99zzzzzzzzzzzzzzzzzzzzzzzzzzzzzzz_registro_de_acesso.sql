-- Registro de acesso do Marco Civil (A5, D-138; migração 0052): o IP só do cabeçalho cf-connecting-ip (nunca o x-forwarded-for nem um
-- valor inventado), sem porta; no máximo um registro por pessoa e IP por hora, decidido no banco (a mesma sessão de outro IP na mesma
-- hora também fica registrada); ninguém do app lê nem grava a tabela direto (nem a chave de serviço); o registro continua depois da
-- exclusão da conta; a limpeza apaga só o que passou de 6 meses, menos o que uma autoridade pediu para guardar (só os registros
-- anteriores a cada pedido, até o último dia dele, sem um pedido encurtar outro); a consulta e a preservação da equipe. Pessoas
-- FICTÍCIAS: Lia, Raul, Tom e Ugo. Tudo em uma transação desfeita no fim.
\set ON_ERROR_STOP 1
\set lia  '''00000000-0000-0000-0000-0000000005a1'''
\set raul '''00000000-0000-0000-0000-0000000005a2'''
\set tom  '''00000000-0000-0000-0000-0000000005a3'''
\set ugo  '''00000000-0000-0000-0000-0000000005a4'''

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

create function pg_temp.holds() returns text language sql security definer set search_path = public, pg_temp as $$
  select coalesce(string_agg(i.name || ':' || h.hold_until::text, ',' order by i.name, h.hold_until), '')
    from public.access_log_holds h join ids i on i.id = h.person_id
$$;
create function pg_temp.hold_id(p_reason text) returns bigint language sql security definer set search_path = public, pg_temp as $$
  select id from public.access_log_holds where reason = p_reason
$$;

insert into ids values ('lia', :lia), ('raul', :raul), ('tom', :tom), ('ugo', :ugo);
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  (:lia,  'lia.acesso@exemplo.test',  now(), '{"display_name":"Lia","terms_version":"1"}'),
  (:raul, 'raul.acesso@exemplo.test', now(), '{"display_name":"Raul","terms_version":"1"}'),
  (:tom,  'tom.acesso@exemplo.test',  now(), '{"display_name":"Tom","terms_version":"1"}'),
  (:ugo,  'ugo.acesso@exemplo.test',  now(), '{"display_name":"Ugo","terms_version":"1"}');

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
                           'clarevo_purge_access_logs(timestamp with time zone)', 'clarevo_staff_hold_access_log(uuid, text, date)',
                           'clarevo_staff_release_access_log(bigint)'] loop
    foreach r in array array['anon', 'authenticated', 'service_role'] loop
      assert not has_function_privilege(r, 'public.' || f, 'execute'), r || ' não executa ' || f;
    end loop;
  end loop;
  assert (select relrowsecurity from pg_class where oid = 'public.access_logs'::regclass), 'RLS ligada';
  assert (select relrowsecurity from pg_class where oid = 'public.access_log_holds'::regclass), 'RLS ligada nas preservações';
  assert not exists (select 1 from pg_policies where schemaname = 'public' and tablename in ('access_logs', 'access_log_holds')), 'nenhuma política';
  foreach r in array array['anon', 'authenticated', 'service_role'] loop
    foreach p in array array['select', 'insert', 'update', 'delete', 'truncate'] loop
      assert not has_table_privilege(r, 'public.access_logs', p), r || ' sem ' || p || ' na tabela';
      assert not has_table_privilege(r, 'public.access_log_holds', p), r || ' sem ' || p || ' nas preservações';
    end loop;
    assert not has_sequence_privilege(r, 'public.access_logs_id_seq', 'usage'), r || ' sem a sequência';
    assert not has_sequence_privilege(r, 'public.access_log_holds_id_seq', 'usage'), r || ' sem a sequência das preservações';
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

-- Na mesma hora e do mesmo IP, nenhuma linha nova (o limite é do banco, não do app).
set role authenticated;
select pg_temp.as_('lia');
select public.log_app_access();
select public.log_app_access();
reset role;
do $$ begin
  assert pg_temp.count_of('lia') = 1, 'no máximo um por hora do mesmo IP: ' || pg_temp.logs('lia');
end $$;

-- Na mesma hora, de OUTRO IP (por exemplo, uma sessão roubada usada de outro lugar), uma linha nova, uma só; o IPv6 vale.
set role authenticated;
select pg_temp.as_('lia');
select pg_temp.headers('{"cf-connecting-ip":"2001:db8::1"}');
select public.log_app_access();
select public.log_app_access();
reset role;
do $$ begin
  assert pg_temp.logs('lia') = '203.0.113.7,2001:db8::1', 'o outro IP na mesma hora fica registrado, uma vez: ' || pg_temp.logs('lia');
end $$;

-- Passada a hora (59 minutos ainda não), um registro novo do mesmo IP.
select pg_temp.age_logs('lia', interval '59 minutes');
set role authenticated;
select pg_temp.as_('lia');
select public.log_app_access();
reset role;
do $$ begin assert pg_temp.count_of('lia') = 2, 'com 59 minutos, ainda os mesmos registros'; end $$;
select pg_temp.age_logs('lia', interval '2 minutes');
set role authenticated;
select pg_temp.as_('lia');
select public.log_app_access();
reset role;
do $$ begin
  assert pg_temp.logs('lia') = '203.0.113.7,2001:db8::1,2001:db8::1', 'depois de uma hora, um registro novo: ' || pg_temp.logs('lia');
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
  -- Sem IP na mesma hora: o nulo conta como um IP (uma linha por hora), e um IP de verdade depois dele fica registrado.
  perform pg_temp.headers('');
  perform public.log_app_access();
  assert pg_temp.count_of('raul') = i, 'sem IP de novo na mesma hora, nenhuma linha nova';
  perform pg_temp.headers('{"cf-connecting-ip":"192.0.2.77"}');
  perform public.log_app_access();
  assert pg_temp.count_of('raul') = i + 1, 'com IP depois de um sem IP, na mesma hora, uma linha nova';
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
select pg_temp.expect_state($q$select public.clarevo_staff_hold_access_log(auth.uid(), 'teste', current_date + 30)$q$, '42501');
select pg_temp.expect_state($q$select public.clarevo_staff_release_access_log(1)$q$, '42501');
select pg_temp.expect_state($q$select count(*) from public.access_log_holds$q$, '42501');
reset role;
set role service_role;
select pg_temp.expect_state($q$select count(*) from public.access_logs$q$, '42501');
select pg_temp.expect_state($q$select * from public.clarevo_staff_access_log(null)$q$, '42501');
select pg_temp.expect_state($q$select public.clarevo_staff_hold_access_log(null, 'teste', current_date + 30)$q$, '42501');
select pg_temp.expect_state($q$select count(*) from public.access_log_holds$q$, '42501');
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
  assert (select string_agg(host(ip), ',' order by accessed_at) from public.clarevo_staff_access_log(pg_temp.id('lia'))) = '203.0.113.7,2001:db8::1,2001:db8::1',
    'os três registros da Lia, em ordem';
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
  assert r = '{"access_logs": 1, "holds_ended": 0}'::jsonb, 'uma linha apagada, só a contagem: ' || r::text;
  assert pg_temp.count_of('tom') = 0, 'o registro do Tom saiu depois de 6 meses';
  assert pg_temp.count_of('lia') = before_lia, 'os da Lia, com menos de 6 meses, ficam';
end $$;

-- ---------------------------------------------------------------------------
-- 8. Preservação a pedido de autoridade (Marco Civil, art. 15, § 2º): uma linha por pedido; cada pedido guarda só os registros que já
--    existiam quando foi registrado, até o último dia; um pedido mais curto nunca encurta outro; depois do fim, a limpeza apaga os
--    registros e o pedido. Só a equipe põe e tira (pelo número do pedido), com motivo e último dia; também de conta já excluída.
-- ---------------------------------------------------------------------------
set role authenticated;
select pg_temp.as_('ugo');
select pg_temp.headers('{"cf-connecting-ip":"192.0.2.88"}');
select public.log_app_access();
reset role;
select pg_temp.expect_code($q$select public.clarevo_staff_hold_access_log(null, 'Ofício 1/2027', current_date + 30)$q$, 'pessoa_invalida', '22023');
select pg_temp.expect_code($q$select public.clarevo_staff_hold_access_log(pg_temp.id('ugo'), '  ', current_date + 30)$q$, 'motivo_invalido', '22023');
select pg_temp.expect_code($q$select public.clarevo_staff_hold_access_log(pg_temp.id('ugo'), null, current_date + 30)$q$, 'motivo_invalido', '22023');
select pg_temp.expect_code($q$select public.clarevo_staff_hold_access_log(pg_temp.id('ugo'), 'Ofício 1/2027', null)$q$, 'prazo_invalido', '22023');
select pg_temp.expect_code($q$select public.clarevo_staff_hold_access_log(pg_temp.id('ugo'), 'Ofício 1/2027', current_date - 400)$q$, 'prazo_invalido', '22023');
do $$
declare
  r jsonb;
  v_today date := (now() at time zone 'America/Sao_Paulo')::date;
  v_longo bigint;
  v_curto bigint;
begin
  -- O pedido longo do Ugo (60 dias), com o motivo sem espaços nas pontas e a contagem do que existe agora.
  r := public.clarevo_staff_hold_access_log(pg_temp.id('ugo'), ' Ofício 1/2027, 1ª Vara ', v_today + 60);
  v_longo := (r ->> 'hold_id')::bigint;
  assert v_longo = pg_temp.hold_id('Ofício 1/2027, 1ª Vara') and r ->> 'hold_until' = (v_today + 60)::text and (r ->> 'registros')::int = 1
     and (r ->> 'requested_at') is not null, 'o pedido longo do Ugo, com o número e a contagem: ' || r::text;
  -- Um segundo pedido, mais curto (10 dias), para a mesma conta: outra linha; o longo continua igual.
  r := public.clarevo_staff_hold_access_log(pg_temp.id('ugo'), 'Ofício 3/2027', v_today + 10);
  v_curto := (r ->> 'hold_id')::bigint;
  assert v_curto <> v_longo and pg_temp.holds() = 'ugo:' || (v_today + 10)::text || ',ugo:' || (v_today + 60)::text,
    'dois pedidos, nenhum encurtado: ' || pg_temp.holds();
  assert (select reason from public.access_log_holds where id = v_longo) = 'Ofício 1/2027, 1ª Vara', 'o motivo do primeiro continua';
  perform public.clarevo_staff_hold_access_log(pg_temp.id('raul'), 'Ofício 2/2027', v_today);
  -- Os pedidos do Ugo foram registrados há 8 meses: o registro dele de 9 meses atrás é anterior a eles (fica); um registro de 7 meses
  -- atrás, feito depois dos pedidos, segue os 6 meses de sempre (sai). Os do Raul (7 meses) são anteriores ao pedido dele (ficam, e o
  -- último dia vale). Os da Lia (7 meses), sem pedido, saem.
  perform pg_temp.age_logs('ugo', interval '9 months');
  update public.access_log_holds set requested_at = requested_at - interval '8 months' where person_id = pg_temp.id('ugo');
  insert into public.access_logs (person_id, ip, accessed_at) values (pg_temp.id('ugo'), '192.0.2.89', now() - interval '7 months');
  perform pg_temp.age_logs('raul', interval '7 months');
  perform pg_temp.age_logs('lia', interval '7 months');
  r := public.clarevo_purge_access_logs();
  assert r = '{"access_logs": 4, "holds_ended": 0}'::jsonb, 'saem os 3 da Lia e o do Ugo feito depois dos pedidos: ' || r::text;
  assert pg_temp.logs('ugo') = '192.0.2.88' and pg_temp.count_of('raul') > 0 and pg_temp.count_of('lia') = 0,
    'ficam só os registros anteriores aos pedidos: ' || pg_temp.logs('ugo');
  -- O pedido curto vence antes do longo: sai sozinho, e o longo continua guardando o registro do Ugo.
  update public.access_log_holds set hold_until = v_today - 1 where id = v_curto;
  r := public.clarevo_purge_access_logs();
  assert r = '{"access_logs": 0, "holds_ended": 1}'::jsonb and pg_temp.count_of('ugo') = 1 and pg_temp.holds() like '%ugo:' || (v_today + 60)::text || '%',
    'o fim do pedido curto não apaga o que o longo guarda: ' || r::text;
  -- Tirar o pedido do Raul antes do fim, pelo número: a próxima limpeza apaga os registros dele.
  r := public.clarevo_staff_release_access_log(pg_temp.hold_id('Ofício 2/2027'));
  assert r ->> 'released' = 'true', 'o pedido do Raul saiu: ' || r::text;
  assert public.clarevo_staff_release_access_log((r ->> 'hold_id')::bigint) ->> 'released' = 'false', 'tirar de novo não falha';
  assert public.clarevo_staff_release_access_log(null) ->> 'released' = 'false', 'sem número, nada';
  r := public.clarevo_purge_access_logs();
  assert pg_temp.count_of('raul') = 0 and pg_temp.count_of('ugo') = 1, 'sem o pedido, os do Raul saem; o do Ugo fica: ' || r::text;
  -- O pedido longo vence (o último dia passou): a limpeza apaga o registro do Ugo e o pedido.
  update public.access_log_holds set hold_until = v_today - 1 where id = v_longo;
  r := public.clarevo_purge_access_logs();
  assert r = '{"access_logs": 1, "holds_ended": 1}'::jsonb, 'vencido, o pedido não segura mais: ' || r::text;
  assert pg_temp.count_of('ugo') = 0 and pg_temp.holds() = '', 'nada do Ugo sobra';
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
