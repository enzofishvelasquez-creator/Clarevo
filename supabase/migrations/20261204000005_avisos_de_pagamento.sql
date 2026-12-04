-- Clarevo · migração 0056 · Os avisos de pagamento já aplicados saem depois de 5 anos (D-138). Depois de
-- 20261204000004_aceite_versao_2.sql (não depende dela: pode ser antes ou depois de qualquer uma da rodada de 04/12/2026).
-- A Política de Privacidade (Versão 2, seção 11, "Assinatura") diz: "Os avisos de pagamento (sem dado pessoal), por até 5 anos." Até
-- aqui billing_events (a 0021: o identificador do aviso, a origem e a hora, para não aplicar o mesmo aviso duas vezes) nunca era limpa.
--
-- Invariantes:
-- P1. clarevo_purge_billing_events(p_before) apaga os avisos recebidos antes de p_before (p_before não pode ser mais recente que agora
--     menos 5 anos) e devolve só a contagem. Um aviso tão antigo não volta: o serviço de pagamento não reenvia avisos de anos atrás, e a
--     ordem dos eventos de cada assinatura continua protegida por last_event_at (billing_apply).
-- P2. Ninguém de fora executa: o pg_cron roda todo dia às 6h53 UTC (3h53 em Brasília), agendado aqui quando a extensão existe (como na
--     0052 e na 0054); no banco local dos testes, sem a extensão, o passo é pulado.
--
-- Aplicar no SQL Editor (docs/05, passo 12aw). Testes em supabase/tests/99zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz_avisos_de_pagamento.sql.

create or replace function public.clarevo_purge_billing_events(p_before timestamptz default now() - interval '5 years')
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  n int;
begin
  if p_before is null or p_before > now() - interval '5 years' then
    raise exception 'prazo_invalido' using errcode = '22023';
  end if;
  delete from public.billing_events e where e.received_at < p_before;
  get diagnostics n = row_count;
  return jsonb_build_object('billing_events', n);
end;
$$;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    execute $c$select cron.schedule('clarevo-apagar-avisos-de-pagamento', '53 6 * * *', 'select public.clarevo_purge_billing_events()')$c$;
  end if;
end $$;

revoke all on function public.clarevo_purge_billing_events(timestamptz) from public, anon, authenticated;
do $$
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    execute 'revoke all on function public.clarevo_purge_billing_events(timestamptz) from service_role';
  end if;
end $$;
