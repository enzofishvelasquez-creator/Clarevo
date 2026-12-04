-- Clarevo · migração 0053 · Aviso no app do início da cobrança para quem já tem conta (A11, D-138). Depois de
-- 20261204000001_registro_de_acesso.sql.
-- Quando a equipe marca o início da cobrança (clarevo_staff_set_billing_start), quem já tinha conta ganha 14 dias grátis contados dessa
-- data (0023, A1). O app só avisava nos 3 últimos dias do teste (TRIAL_WARNING_DAYS) e por e-mail (desligado, D-132). Para o Resumo
-- dizer com calma, desde o primeiro dia, que o Clarevo passou a ser pago e até quando vai o teste, o app precisa saber que o teste da
-- pessoa conta do início da cobrança (e não do cadastro), e de que dia.
--
-- Invariantes:
-- C1. clarevo_access (e por ele my_access) devolve, no teste grátis, a chave nova billing_from: o início da cobrança, só quando a pessoa
--     já existia nesse momento (persons.created_at até billing_settings.enforced_from); nula para quem se cadastrou depois (o teste conta
--     do cadastro, e o cadastro já disse isso). Nas outras situações nada muda (antes do início da cobrança, until já é essa data).
-- C2. Nenhuma outra resposta muda; nenhum privilégio muda (my_access continua a única leitura do acesso pelo app).
--
-- Aplicar no SQL Editor depois da 0052 (docs/05, passo 12at). Pode ser antes ou depois do merge: o app publicado ignora a chave
-- nova. Testes em supabase/tests/99zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz_inicio_da_cobranca.sql.

-- A função da 0047 (20261127000001_plano_anual.sql), com billing_from no teste (C1).
create or replace function public.clarevo_access(p_person uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_now timestamptz := now();
  v_source public.entitlement_source;
  v_plan text;
  v_period text;
  v_until timestamptz;
  v_provider text;
  v_from timestamptz;
  v_created timestamptz;
  v_trial timestamptz;
begin
  -- O direito da própria pessoa, menos o período pago com Pix: assinatura (cartão ou lojas), benefício ou cortesia.
  select e.source, e.plan, e.period, e.valid_until, e.provider into v_source, v_plan, v_period, v_until, v_provider
    from public.plan_entitlements e
   where e.person_id = p_person and e.valid_from <= v_now and (e.valid_until is null or e.valid_until > v_now)
     and e.provider is distinct from 'pix'
   order by case e.source when 'particular' then 0 when 'beneficio' then 1 else 2 end, e.valid_until desc nulls first
   limit 1;
  if found then
    return jsonb_build_object('status', case v_source when 'particular' then 'assinatura' when 'beneficio' then 'beneficio' else 'cortesia' end,
                              'plan', v_plan, 'until', v_until, 'can_write', true, 'provider', v_provider,
                              'period', case when v_source = 'particular' then v_period end);
  end if;

  -- Membro ativo de uma Família que não terminou, cuja titular ativa tem um direito vigente de plano familiar.
  select e.valid_until into v_until
    from public.context_memberships m
    join public.financial_contexts c on c.id = m.context_id and c.kind = 'familia' and c.ended_at is null
    join public.context_memberships t on t.context_id = c.id and t.role = 'titular' and t.revoked_at is null and t.person_id <> p_person
    join public.plan_entitlements e on e.person_id = t.person_id and e.plan = 'familiar'
                                   and e.valid_from <= v_now and (e.valid_until is null or e.valid_until > v_now)
   where m.person_id = p_person and m.revoked_at is null
   order by e.valid_until desc nulls first
   limit 1;
  if found then
    return jsonb_build_object('status', 'familia', 'plan', 'familiar', 'until', v_until, 'can_write', true, 'provider', null, 'period', null);
  end if;

  -- O período pago com Pix (D-093 e D-127): depois de tudo o que cobre a pessoa sem pagar.
  select e.plan, e.period, e.valid_until into v_plan, v_period, v_until
    from public.plan_entitlements e
   where e.person_id = p_person and e.provider = 'pix' and e.valid_from <= v_now and e.valid_until > v_now
   order by e.valid_until desc
   limit 1;
  if found then
    return jsonb_build_object('status', 'assinatura', 'plan', v_plan, 'until', v_until, 'can_write', true, 'provider', 'pix', 'period', v_period);
  end if;

  select s.enforced_from into v_from from public.billing_settings s where s.id;
  if v_from is null or v_now < v_from then
    return jsonb_build_object('status', 'pre_lancamento', 'plan', null, 'until', v_from, 'can_write', true, 'provider', null, 'period', null);
  end if;
  select p.created_at into v_created from public.persons p where p.id = p_person;
  v_trial := greatest(coalesce(v_created, v_now), v_from) + interval '14 days';
  if v_now < v_trial then
    -- C1: o início da cobrança, só para quem já tinha conta nesse dia (o teste conta dele).
    return jsonb_build_object('status', 'teste', 'plan', null, 'until', v_trial, 'can_write', true, 'provider', null, 'period', null,
                              'billing_from', case when coalesce(v_created, v_now) <= v_from then v_from end);
  end if;
  return jsonb_build_object('status', 'leitura', 'plan', null, 'until', v_trial, 'can_write', false, 'provider', null, 'period', null);
end;
$$;

-- Privilégios: os mesmos da 0047 (interna; o app lê por my_access).
revoke all on function public.clarevo_access(uuid) from public, anon, authenticated;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    execute 'revoke all on function public.clarevo_access(uuid) from service_role';
  end if;
end $$;
