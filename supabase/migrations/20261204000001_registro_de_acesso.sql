-- Clarevo · migração 0052 · Registro de acesso exigido pelo Marco Civil (A5, D-138). Depois de 20261128000002_aviso_fim_do_teste.sql.
-- A Lei 12.965/2014 (Marco Civil da Internet), art. 15, manda o provedor de aplicação constituído como pessoa jurídica com fins
-- econômicos guardar os registros de acesso à aplicação, sob sigilo, em ambiente controlado e de segurança, por 6 meses; o art. 5º, VIII,
-- define o registro como a data e a hora de uso a partir de um IP. Até aqui o Clarevo não guardava nenhum (a Política dizia isso).
--
-- O que fica guardado, como a Política descreve (D-138):
-- - Quando: cada vez que uma pessoa com sessão abre o app web ou volta a ele, no máximo uma vez por hora para cada pessoa e IP (uma
--   sessão usada de outro IP na mesma hora também fica registrada).
-- - O quê: o identificador da conta, o IP e a data e a hora em UTC. Nenhuma porta de origem, nenhum outro cabeçalho.
-- - Por quanto tempo: 6 meses; depois, a limpeza diária apaga, salvo o que a equipe preservar a pedido de autoridade (R6).
-- - Depois da exclusão da conta: continua até completar os 6 meses (obrigação legal, LGPD art. 16, I). Por isso a tabela não tem chave
--   estrangeira para persons nem para auth.users: nada apaga em cascata.
-- - Quem lê: ninguém pelo app (nem a própria pessoa) e ninguém pela chave de serviço; só a equipe, no SQL Editor (clarevo_staff_access_log),
--   para cumprir ordem judicial (Marco Civil, arts. 10, § 1º, e 22).
--
-- Por que uma tabela própria e não auth.audit_log_entries (a auditoria do login do Supabase): (1) o prazo de guarda dela não é nosso: o
-- Supabase não promete por quanto tempo guarda, nem que guarda (projetos novos podem mandar a auditoria só para os logs da plataforma, sem
-- gravar a tabela); (2) ela registra eventos do login (entrar, renovar o token, sair), não a abertura do app, e guarda também o e-mail;
-- (3) apagar o que passou de 6 meses exigiria mexer no esquema auth, que é do Supabase. Ver as notas de 04/12/2026.
--
-- Qual IP: a função lê os cabeçalhos que o PostgREST expõe em request.headers, nunca um valor mandado pelo app. A API do Supabase passa
-- pela Cloudflare. A documentação do Supabase lê a primeira entrada do x-forwarded-for, mas essa entrada pode ser inventada pelo próprio
-- navegador: a Cloudflare acrescenta o IP verdadeiro ao fim do x-forwarded-for que chegou (relato público na discussão 34647 do Supabase,
-- "x-forwarded-for: spoofed,68.65.164.215", em que o cf-connecting-ip trazia o IP verdadeiro). O cf-connecting-ip é escrito pela própria
-- Cloudflare com o IP da conexão. Por isso vale só o cf-connecting-ip, conferido como um endereço único (inet com a máscara cheia). Sem
-- ele, ou com um valor que não é endereço, o acesso é registrado com o IP nulo (a conferência da produção conta os nulos): nunca o
-- x-forwarded-for. Limites: se o Supabase deixar de passar o cf-connecting-ip, os registros saem sem IP até esta função mudar; sem a
-- porta de origem, um IP compartilhado (CGNAT das operadoras) pode não bastar para identificar uma pessoa.
--
-- Invariantes:
-- R1. access_logs: uma linha por acesso registrado, com a pessoa (person_id, o identificador da conta, sem chave estrangeira), o IP (inet,
--     nulo quando o cabeçalho falta) e accessed_at (timestamptz: o instante, guardado em UTC).
-- R2. log_app_access(): a única escrita, só para quem tem sessão (authenticated), sem parâmetros. A pessoa é auth.uid(); o IP vem só do
--     cabeçalho cf-connecting-ip. No máximo uma linha por pessoa e IP por hora, decidido aqui (trava consultiva por pessoa e a
--     conferência da última hora com o mesmo IP, o nulo contando como um IP). Não devolve nada: o app não lê o registro, nem o próprio.
--     Limite conhecido: o registro sai quando o app web abre ou volta a ficar visível (access-log.tsx), não a cada chamada à API; um
--     gancho antes de cada requisição do PostgREST ficou fora desta rodada.
-- R3. RLS ligada, nenhuma política e nenhum privilégio na tabela para anon, authenticated ou service_role. A equipe lê pelo SQL Editor
--     (dono do banco) ou por clarevo_staff_access_log, que ninguém de fora executa.
-- R4. clarevo_purge_access_logs(p_before) apaga as linhas com mais de 6 meses (p_before não pode ser mais recente que agora menos 6
--     meses), menos as preservadas (R6), apaga as preservações que já acabaram e devolve só as contagens. Ninguém de fora
--     executa: o pg_cron roda todo dia às 6h41 UTC (3h41 em Brasília). O agendamento é feito aqui quando a extensão pg_cron existe (no
--     Supabase, ligada desde o passo 12o do docs/05); no banco local dos testes, sem a extensão, o passo é pulado.
-- R5. Excluir a conta (delete_my_account, o gatilho de auth.users, clarevo_erase_person) não mexe nesta tabela nem nas preservações.
-- R6. Preservação a pedido de autoridade (Marco Civil, art. 15, § 2º: a autoridade pode pedir que os registros sejam guardados por mais
--     tempo, com o pedido de ordem judicial em 60 dias, art. 13, §§ 3º e 4º): access_log_holds, uma linha por pedido, com a conta, o
--     motivo (o número do ofício ou do processo, sem dado de outra pessoa), a hora em que a equipe registrou o pedido (requested_at) e o
--     último dia. Cada pedido guarda só o que já existia quando foi registrado (accessed_at até requested_at): os registros feitos depois
--     seguem os 6 meses de sempre. Enquanto o pedido vale (até o último dia, inclusive), a limpeza diária não apaga esses registros;
--     depois, a primeira limpeza apaga os que já passaram de 6 meses e o próprio pedido. Um pedido novo nunca encurta outro: cada um é
--     uma linha, e vale o que guardar por mais tempo. Só a equipe põe e tira, no SQL Editor (clarevo_staff_hold_access_log, que devolve o
--     número do pedido, e clarevo_staff_release_access_log, que tira um pedido pelo número).
--
-- Aplicar no SQL Editor depois da 0051 (docs/05, passo 12as). Testes em
-- supabase/tests/99zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz_registro_de_acesso.sql.

create table public.access_logs (
  id bigint generated always as identity primary key,
  person_id uuid not null,
  ip inet,
  accessed_at timestamptz not null default now()
);
create index access_logs_person_idx on public.access_logs (person_id, accessed_at desc);
create index access_logs_accessed_idx on public.access_logs (accessed_at);
comment on table public.access_logs is
  'Registro de acesso do Marco Civil (Lei 12.965/2014, art. 15; A5, D-138): a conta, o IP (cabeçalho cf-connecting-ip) e a data e a '
  'hora, no máximo um por pessoa e IP por hora, guardado 6 meses, também depois da exclusão da conta (sem chave estrangeira). Escrita '
  'só por log_app_access; leitura só da equipe (SQL Editor, clarevo_staff_access_log); limpeza por clarevo_purge_access_logs (pg_cron), '
  'que pula os registros preservados em access_log_holds.';

create table public.access_log_holds (
  id bigint generated always as identity primary key,
  person_id uuid not null,
  reason text not null check (char_length(btrim(reason)) between 3 and 500),
  requested_at timestamptz not null default now(),
  hold_until date not null
);
create index access_log_holds_person_idx on public.access_log_holds (person_id, hold_until);
comment on table public.access_log_holds is
  'Preservação do registro de acesso a pedido de autoridade (Marco Civil, art. 15, § 2º; R6): uma linha por pedido, com a conta, o '
  'motivo, a hora do registro do pedido (guarda só os registros até ela) e o último dia. Escrita só por clarevo_staff_hold_access_log e '
  'clarevo_staff_release_access_log (SQL Editor); a limpeza diária apaga os pedidos vencidos.';

-- ---------------------------------------------------------------------------
-- O IP da requisição (R2): só o cf-connecting-ip, como um endereço único; nulo em qualquer outro caso.
-- ---------------------------------------------------------------------------
create or replace function public.clarevo_request_ip()
returns inet
language plpgsql
stable
set search_path = public
as $$
declare
  v_raw text;
  v_ip inet;
begin
  begin
    v_raw := btrim(nullif(current_setting('request.headers', true), '')::json ->> 'cf-connecting-ip');
  exception when others then
    return null;
  end;
  if v_raw is null or v_raw = '' or char_length(v_raw) > 64 then
    return null;
  end if;
  begin
    v_ip := v_raw::inet;
  exception when others then
    return null;
  end;
  -- Um endereço, não uma rede ("10.0.0.0/8" não é o IP de ninguém).
  if (family(v_ip) = 4 and masklen(v_ip) <> 32) or (family(v_ip) = 6 and masklen(v_ip) <> 128) then
    return null;
  end if;
  return v_ip;
end;
$$;

-- ---------------------------------------------------------------------------
-- App (R2)
-- ---------------------------------------------------------------------------
create or replace function public.log_app_access()
returns void
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_ip inet;
begin
  if v_uid is null then
    raise exception 'nao_autenticado' using errcode = '42501';
  end if;
  v_ip := public.clarevo_request_ip();
  -- Duas abas abrindo juntas não gravam duas linhas.
  perform pg_advisory_xact_lock(hashtext('acesso:' || v_uid::text));
  -- Uma por hora para cada IP: a mesma sessão usada de outro IP (por exemplo, roubada) na mesma hora fica registrada.
  if exists (select 1 from public.access_logs a
              where a.person_id = v_uid and a.ip is not distinct from v_ip and a.accessed_at > now() - interval '1 hour') then
    return;
  end if;
  insert into public.access_logs (person_id, ip) values (v_uid, v_ip);
end;
$$;

-- ---------------------------------------------------------------------------
-- Equipe (R3): os registros de uma conta num período, para uma ordem judicial. Só quem roda no SQL Editor.
-- Exemplo: select * from public.clarevo_staff_access_log('<identificador>', '2027-01-01', '2027-02-01');
-- Com o e-mail de uma conta que ainda existe: select id from auth.users where email = '<e-mail>';
-- ---------------------------------------------------------------------------
create or replace function public.clarevo_staff_access_log(p_person uuid, p_from timestamptz default null, p_until timestamptz default null)
returns table (accessed_at timestamptz, ip inet)
language sql
stable
security definer
set search_path = public
as $$
  select a.accessed_at, a.ip
    from public.access_logs a
   where a.person_id = p_person
     and (p_from is null or a.accessed_at >= p_from)
     and (p_until is null or a.accessed_at < p_until)
   order by a.accessed_at, a.id;
$$;

-- ---------------------------------------------------------------------------
-- Limpeza (R4)
-- ---------------------------------------------------------------------------
create or replace function public.clarevo_purge_access_logs(p_before timestamptz default now() - interval '6 months')
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_today date := (now() at time zone 'America/Sao_Paulo')::date;
  n int;
  m int;
begin
  if p_before is null or p_before > now() - interval '6 months' then
    raise exception 'prazo_invalido' using errcode = '22023';
  end if;
  delete from public.access_logs a
   where a.accessed_at < p_before
     and not exists (select 1 from public.access_log_holds h
                      where h.person_id = a.person_id and h.hold_until >= v_today and a.accessed_at <= h.requested_at);
  get diagnostics n = row_count;
  delete from public.access_log_holds h where h.hold_until < v_today;
  get diagnostics m = row_count;
  return jsonb_build_object('access_logs', n, 'holds_ended', m);
end;
$$;

-- ---------------------------------------------------------------------------
-- Preservação a pedido de autoridade (R6). Só quem roda no SQL Editor.
-- Exemplo: select public.clarevo_staff_hold_access_log('<identificador>', 'Ofício 123/2027, 1ª Vara Cível de <cidade>', '2027-09-30');
-- A resposta traz o número do pedido (hold_id). Para tirar um pedido antes do fim: select public.clarevo_staff_release_access_log(<número>);
-- Cada pedido é uma linha: um segundo pedido para a mesma conta não muda nem encurta o primeiro.
-- ---------------------------------------------------------------------------
create or replace function public.clarevo_staff_hold_access_log(p_person uuid, p_reason text, p_until date)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_today date := (now() at time zone 'America/Sao_Paulo')::date;
  v_reason text := btrim(p_reason);
  v_hold public.access_log_holds%rowtype;
begin
  if p_person is null then
    raise exception 'pessoa_invalida' using errcode = '22023';
  end if;
  if v_reason is null or char_length(v_reason) not between 3 and 500 then
    raise exception 'motivo_invalido' using errcode = '22023';
  end if;
  if p_until is null or p_until < v_today then
    raise exception 'prazo_invalido' using errcode = '22023';
  end if;
  insert into public.access_log_holds (person_id, reason, hold_until) values (p_person, v_reason, p_until)
  returning * into v_hold;
  return jsonb_build_object('hold_id', v_hold.id, 'person_id', p_person, 'requested_at', v_hold.requested_at, 'hold_until', p_until,
    'registros', (select count(*) from public.access_logs a where a.person_id = p_person and a.accessed_at <= v_hold.requested_at));
end;
$$;

create or replace function public.clarevo_staff_release_access_log(p_hold bigint)
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  n int;
begin
  delete from public.access_log_holds h where h.id = p_hold;
  get diagnostics n = row_count;
  return jsonb_build_object('hold_id', p_hold, 'released', n > 0);
end;
$$;

-- O agendamento diário, só onde o pg_cron existe (no Supabase). Com o mesmo nome, agendar de novo só atualiza o horário.
do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    execute $c$select cron.schedule('clarevo-apagar-registros-de-acesso', '41 6 * * *', 'select public.clarevo_purge_access_logs()')$c$;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- Privilégios (R3)
-- ---------------------------------------------------------------------------
alter table public.access_logs enable row level security;
alter table public.access_log_holds enable row level security;
revoke all on public.access_logs from anon, authenticated;
revoke all on public.access_log_holds from anon, authenticated;
revoke all on sequence public.access_log_holds_id_seq from anon, authenticated;
revoke all on sequence public.access_logs_id_seq from anon, authenticated;
revoke all on function public.clarevo_request_ip() from public, anon, authenticated;
revoke all on function public.log_app_access() from public, anon, authenticated;
revoke all on function public.clarevo_staff_access_log(uuid, timestamptz, timestamptz) from public, anon, authenticated;
revoke all on function public.clarevo_purge_access_logs(timestamptz) from public, anon, authenticated;
revoke all on function public.clarevo_staff_hold_access_log(uuid, text, date) from public, anon, authenticated;
revoke all on function public.clarevo_staff_release_access_log(bigint) from public, anon, authenticated;
do $$
declare
  f text;
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    execute 'revoke all on public.access_logs from service_role';
    execute 'revoke all on public.access_log_holds from service_role';
    execute 'revoke all on sequence public.access_log_holds_id_seq from service_role';
    execute 'revoke all on sequence public.access_logs_id_seq from service_role';
    foreach f in array array['clarevo_request_ip()', 'log_app_access()', 'clarevo_staff_access_log(uuid, timestamptz, timestamptz)',
                             'clarevo_purge_access_logs(timestamptz)', 'clarevo_staff_hold_access_log(uuid, text, date)',
                             'clarevo_staff_release_access_log(bigint)'] loop
      execute format('revoke all on function public.%s from service_role', f);
    end loop;
  end if;
end $$;
grant execute on function public.log_app_access() to authenticated;
