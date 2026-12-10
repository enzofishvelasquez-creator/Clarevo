-- Clarevo · migração 0054 · Lista de contas excluídas, para refazer a exclusão depois de restaurar uma cópia de segurança (A19, D-138).
-- Depois de 20261204000002_inicio_da_cobranca.sql.
-- A Política promete que, se uma cópia de segurança for restaurada, as contas excluídas depois dela são excluídas de novo. Até aqui o
-- banco não guardava quais contas foram excluídas: a exclusão apaga a linha de auth.users e, quase sempre, a de persons (só a "Pessoa
-- que saiu" fica, sem nome e sem e-mail, enquanto é autora de algo numa Família). Agora fica só o identificador da conta e a hora, por 30
-- dias (mais que os 7 dias das cópias diárias do Supabase Pro).
--
-- Atenção: restaurar uma cópia volta também esta tabela ao estado da cópia. Por isso, antes de restaurar, a equipe copia a lista para
-- fora do banco e, depois, passa a lista copiada para clarevo_staff_redo_deletions (o roteiro está nas notas de 04/12/2026 e no docs/05).
--
-- Invariantes:
-- E1. deleted_accounts: uma linha por conta excluída, com o identificador (person_id, o mesmo de auth.users e persons, sem chave
--     estrangeira) e a hora. Gravada por um gatilho depois de apagar a linha de auth.users: pela exclusão no app (delete_my_account) e
--     por qualquer outra (o painel do Supabase), como o gatilho clarevo_erase_on_user_delete da 0015. Nada mais é guardado.
-- E2. clarevo_purge_deleted_accounts(p_before) apaga as linhas com mais de 30 dias (p_before não pode ser mais recente que agora menos
--     30 dias); o pg_cron roda todo dia às 6h47 UTC, agendado aqui quando a extensão existe (como na 0052).
-- E3. clarevo_staff_redo_deletions(p_ids): depois de restaurar, para cada identificador da lista copiada, apaga de novo a conta que voltou
--     (a linha de auth.users, que passa pelas mesmas regras da exclusão) ou, sem ela, o que voltou em persons (clarevo_erase_person).
--     Cada conta é tratada à parte: uma recusa (transferir_antes) não desfaz as outras e volta na resposta, só com o identificador.
-- E4. RLS ligada, nenhuma política e nenhum privilégio na tabela para anon, authenticated ou service_role; as funções, ninguém de fora
--     executa (o pg_cron e o SQL Editor rodam como dono).
--
-- Aplicar no SQL Editor depois da 0053 (docs/05, passo 12au). Pode ser antes ou depois do merge. Testes em
-- supabase/tests/99zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz_contas_excluidas.sql.

create table public.deleted_accounts (
  person_id uuid primary key,
  deleted_at timestamptz not null default now()
);
create index deleted_accounts_deleted_idx on public.deleted_accounts (deleted_at);
comment on table public.deleted_accounts is
  'Contas excluídas nos últimos 30 dias (A19, D-138): só o identificador e a hora, para refazer a exclusão depois de restaurar uma cópia '
  'de segurança (clarevo_staff_redo_deletions). Gravada pelo gatilho de auth.users; limpeza por clarevo_purge_deleted_accounts (pg_cron).';

-- ---------------------------------------------------------------------------
-- E1: o gatilho de auth.users (depois de a linha sair, quando a exclusão já passou pelas regras da 0015).
-- ---------------------------------------------------------------------------
create or replace function public.clarevo_note_deleted_account()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.deleted_accounts (person_id) values (old.id)
  on conflict (person_id) do update set deleted_at = excluded.deleted_at;
  return null;
end;
$$;

create trigger clarevo_note_deleted_account
  after delete on auth.users
  for each row execute function public.clarevo_note_deleted_account();

-- ---------------------------------------------------------------------------
-- E2: limpeza
-- ---------------------------------------------------------------------------
create or replace function public.clarevo_purge_deleted_accounts(p_before timestamptz default now() - interval '30 days')
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  n int;
begin
  if p_before is null or p_before > now() - interval '30 days' then
    raise exception 'prazo_invalido' using errcode = '22023';
  end if;
  delete from public.deleted_accounts d where d.deleted_at < p_before;
  get diagnostics n = row_count;
  return jsonb_build_object('deleted_accounts', n);
end;
$$;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    execute $c$select cron.schedule('clarevo-apagar-lista-de-excluidas', '47 6 * * *', 'select public.clarevo_purge_deleted_accounts()')$c$;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- E3: refazer as exclusões depois de restaurar uma cópia (equipe, no SQL Editor, com a lista copiada antes de restaurar).
-- Exemplo: select public.clarevo_staff_redo_deletions(array['<identificador>', '<identificador>']::uuid[]);
-- Resposta: {redone, already_gone, failed: [identificadores recusados]}.
-- ---------------------------------------------------------------------------
create or replace function public.clarevo_staff_redo_deletions(p_ids uuid[])
returns jsonb
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  v_id uuid;
  n_redone int := 0;
  n_gone int := 0;
  v_failed uuid[] := '{}';
begin
  foreach v_id in array coalesce(p_ids, '{}') loop
    begin
      if exists (select 1 from auth.users u where u.id = v_id) then
        -- O gatilho clarevo_erase_on_user_delete (0015) aplica as regras da exclusão, e o desta migração anota de novo na lista.
        delete from auth.users where id = v_id;
        n_redone := n_redone + 1;
      elsif exists (select 1 from public.persons p where p.id = v_id and p.deleted_at is null) then
        perform public.clarevo_erase_person(v_id);
        insert into public.deleted_accounts (person_id) values (v_id)
        on conflict (person_id) do update set deleted_at = excluded.deleted_at;
        n_redone := n_redone + 1;
      else
        n_gone := n_gone + 1;
      end if;
    exception when others then
      v_failed := v_failed || v_id;
    end;
  end loop;
  return jsonb_build_object('redone', n_redone, 'already_gone', n_gone, 'failed', to_jsonb(v_failed));
end;
$$;

-- ---------------------------------------------------------------------------
-- Privilégios (E4)
-- ---------------------------------------------------------------------------
alter table public.deleted_accounts enable row level security;
revoke all on public.deleted_accounts from anon, authenticated;
revoke all on function public.clarevo_note_deleted_account() from public, anon, authenticated;
revoke all on function public.clarevo_purge_deleted_accounts(timestamptz) from public, anon, authenticated;
revoke all on function public.clarevo_staff_redo_deletions(uuid[]) from public, anon, authenticated;
do $$
declare
  f text;
begin
  if exists (select 1 from pg_roles where rolname = 'service_role') then
    execute 'revoke all on public.deleted_accounts from service_role';
    foreach f in array array['clarevo_note_deleted_account()', 'clarevo_purge_deleted_accounts(timestamptz)',
                             'clarevo_staff_redo_deletions(uuid[])'] loop
      execute format('revoke all on function public.%s from service_role', f);
    end loop;
  end if;
end $$;
