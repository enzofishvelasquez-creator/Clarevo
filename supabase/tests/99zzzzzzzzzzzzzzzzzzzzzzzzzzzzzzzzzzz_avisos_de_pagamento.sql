-- Os avisos de pagamento saem depois de 5 anos (D-138; migração 0056), como a Política diz (seção 11): a limpeza apaga só os recebidos há
-- mais de 5 anos, nunca com um prazo menor, e devolve só a contagem; ninguém de fora executa. Nenhuma pessoa: só identificadores de
-- aviso FICTÍCIOS. Tudo em uma transação desfeita no fim.
\set ON_ERROR_STOP 1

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

-- ---------------------------------------------------------------------------
-- 1. Ninguém de fora executa a limpeza.
-- ---------------------------------------------------------------------------
do $$
declare
  r text;
begin
  foreach r in array array['anon', 'authenticated', 'service_role'] loop
    assert not has_function_privilege(r, 'public.clarevo_purge_billing_events(timestamp with time zone)', 'execute'), r || ' não executa a limpeza';
  end loop;
end $$;
set role authenticated;
select pg_temp.expect_state($q$select public.clarevo_purge_billing_events()$q$, '42501');
reset role;
set role service_role;
select pg_temp.expect_state($q$select public.clarevo_purge_billing_events()$q$, '42501');
reset role;

-- ---------------------------------------------------------------------------
-- 2. Só o que passou de 5 anos sai; nunca um prazo menor.
-- ---------------------------------------------------------------------------
select pg_temp.expect_code($q$select public.clarevo_purge_billing_events(now() - interval '4 years 11 months')$q$, 'prazo_invalido', '22023');
select pg_temp.expect_code($q$select public.clarevo_purge_billing_events(null)$q$, 'prazo_invalido', '22023');
do $$
declare
  r jsonb;
begin
  insert into public.billing_events (event_id, provider, received_at) values
    ('teste-aviso-antigo-1', 'web', now() - interval '5 years 1 day'),
    ('teste-aviso-antigo-2', 'pix', now() - interval '6 years'),
    ('teste-aviso-quase', 'web', now() - interval '4 years 364 days'),
    ('teste-aviso-novo', 'pix', now());
  r := public.clarevo_purge_billing_events();
  assert (r ->> 'billing_events')::int >= 2 and r - 'billing_events' = '{}'::jsonb, 'só a contagem: ' || r::text;
  assert not exists (select 1 from public.billing_events where event_id like 'teste-aviso-antigo-%'), 'os dois com mais de 5 anos saíram';
  assert exists (select 1 from public.billing_events where event_id = 'teste-aviso-quase')
     and exists (select 1 from public.billing_events where event_id = 'teste-aviso-novo'), 'os com menos de 5 anos ficam';
  assert not exists (select 1 from public.billing_events where received_at < now() - interval '5 years'), 'nada passou de 5 anos';
end $$;

-- Sem o pg_cron (banco local), a migração não agenda nada e não falha; no Supabase, o agendamento tem o nome da limpeza.
do $$ begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    assert exists (select 1 from cron.job where jobname = 'clarevo-apagar-avisos-de-pagamento' and schedule = '53 6 * * *'), 'limpeza agendada';
  end if;
end $$;

rollback;
