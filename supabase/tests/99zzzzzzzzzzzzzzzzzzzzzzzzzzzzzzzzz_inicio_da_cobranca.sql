-- Aviso do início da cobrança para quem já tem conta (A11, D-138; migração 0053): no teste grátis, my_access diz o início da cobrança
-- (billing_from) só a quem já tinha conta nesse dia; quem se cadastrou depois, antes do início, em só leitura e com assinatura não recebem
-- a chave. Pessoas FICTÍCIAS: Ana (conta antiga), Beto (cadastro depois do início) e Caio (conta antiga, teste acabado). Tudo em uma
-- transação desfeita no fim.
\set ON_ERROR_STOP 1
\set ana  '''00000000-0000-0000-0000-0000000007a1'''
\set beto '''00000000-0000-0000-0000-0000000007a2'''
\set caio '''00000000-0000-0000-0000-0000000007a3'''

begin;

create temp table ids (name text primary key, id uuid);
grant select, insert on ids to authenticated, anon, service_role;
create function pg_temp.id(p_name text) returns uuid language sql as $$ select id from ids where name = p_name $$;
create function pg_temp.as_(p_name text) returns text language sql as $$
  select set_config('request.jwt.claim.sub', coalesce(pg_temp.id(p_name)::text, ''), true)
$$;
create function pg_temp.created_days_ago(p_name text, p_days int) returns void language sql security definer set search_path = public, pg_temp as $$
  update public.persons set created_at = now() - make_interval(days => p_days) where id = pg_temp.id(p_name)
$$;

insert into ids values ('ana', :ana), ('beto', :beto), ('caio', :caio);
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  (:ana,  'ana.cobranca@exemplo.test',  now(), '{"display_name":"Ana"}'),
  (:beto, 'beto.cobranca@exemplo.test', now(), '{"display_name":"Beto"}'),
  (:caio, 'caio.cobranca@exemplo.test', now(), '{"display_name":"Caio"}');
set role authenticated;
do $$
declare
  p text;
begin
  foreach p in array array['ana', 'beto', 'caio'] loop
    perform pg_temp.as_(p);
    perform public.ensure_personal_space('Conta principal');
  end loop;
end $$;
reset role;

-- ---------------------------------------------------------------------------
-- 1. Antes do início da cobrança (sem data ou com a data no futuro): como antes, sem billing_from.
-- ---------------------------------------------------------------------------
do $$
declare
  a jsonb;
  v_from timestamptz := date_trunc('second', now()) + interval '5 days';
begin
  perform pg_temp.created_days_ago('ana', 60);
  a := public.clarevo_access(pg_temp.id('ana'));
  assert a ->> 'status' = 'pre_lancamento' and a ->> 'until' is null and not a ? 'billing_from', 'sem data: ' || a::text;
  perform public.clarevo_staff_set_billing_start(v_from);
  a := public.clarevo_access(pg_temp.id('ana'));
  assert a ->> 'status' = 'pre_lancamento' and (a ->> 'until')::timestamptz = v_from and not a ? 'billing_from', 'data no futuro: ' || a::text;
end $$;

-- ---------------------------------------------------------------------------
-- 2. Cobrança valendo há 3 dias: a conta antiga recebe o início; a nova, não; a de teste acabado, também não.
-- ---------------------------------------------------------------------------
do $$
declare
  a jsonb;
  v_from timestamptz := date_trunc('second', now()) - interval '3 days';
begin
  perform public.clarevo_staff_set_billing_start(v_from);
  perform pg_temp.created_days_ago('ana', 60);
  perform pg_temp.created_days_ago('beto', 1);
  a := public.clarevo_access(pg_temp.id('ana'));
  assert a ->> 'status' = 'teste' and (a ->> 'billing_from')::timestamptz = v_from and (a ->> 'until')::timestamptz = v_from + interval '14 days',
    'conta antiga: o teste conta do início da cobrança, e a resposta diz o dia: ' || a::text;
  a := public.clarevo_access(pg_temp.id('beto'));
  assert a ->> 'status' = 'teste' and a ? 'billing_from' and a -> 'billing_from' = 'null'::jsonb
     and (a ->> 'until')::timestamptz > now() + interval '12 days', 'cadastro depois do início: sem o dia (o teste conta do cadastro): ' || a::text;
  -- Com o início há 20 dias, a conta antiga já está em só leitura: nada de billing_from.
  perform public.clarevo_staff_set_billing_start(date_trunc('second', now()) - interval '20 days');
  a := public.clarevo_access(pg_temp.id('caio'));
  perform pg_temp.created_days_ago('caio', 60);
  a := public.clarevo_access(pg_temp.id('caio'));
  assert a ->> 'status' = 'leitura' and not a ? 'billing_from', 'só leitura, sem o dia: ' || a::text;
  -- A cortesia (direito próprio) também não leva a chave.
  perform public.clarevo_staff_set_billing_start(v_from);
  insert into public.plan_entitlements (person_id, source, plan, valid_from, valid_until, provider)
  values (pg_temp.id('ana'), 'cortesia', 'individual', now() - interval '1 day', now() + interval '30 days', 'equipe');
  a := public.clarevo_access(pg_temp.id('ana'));
  assert a ->> 'status' = 'cortesia' and not a ? 'billing_from', 'cortesia: ' || a::text;
  delete from public.plan_entitlements where person_id = pg_temp.id('ana');
end $$;

-- ---------------------------------------------------------------------------
-- 3. Pelo app (my_access), a própria pessoa lê o mesmo.
-- ---------------------------------------------------------------------------
set role authenticated;
select pg_temp.as_('ana');
do $$
declare
  a jsonb := public.my_access();
begin
  assert a ->> 'status' = 'teste' and a ->> 'billing_from' is not null, 'Ana lê o início da cobrança: ' || a::text;
end $$;
reset role;

rollback;
