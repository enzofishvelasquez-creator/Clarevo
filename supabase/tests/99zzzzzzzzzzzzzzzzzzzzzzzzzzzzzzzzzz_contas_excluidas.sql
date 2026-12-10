-- Lista de contas excluídas (A19, D-138; migração 0054): a exclusão pelo app e a do painel anotam só o identificador e a hora; ninguém
-- de fora lê a lista; a limpeza apaga o que passou de 30 dias; depois de restaurar uma cópia, a equipe refaz as exclusões com a lista
-- copiada antes (a conta que voltou sai de novo; a que já não existe é contada; uma recusa não desfaz as outras). Pessoas FICTÍCIAS: Nina
-- (exclui pelo app), Otto (excluído pelo painel), Pia (titular de uma Família com o Quim), Quim, Rui (titular de uma Família com a Sol)
-- e Sol. Tudo em uma transação desfeita no fim.
\set ON_ERROR_STOP 1
\set nina '''00000000-0000-0000-0000-0000000008a1'''
\set otto '''00000000-0000-0000-0000-0000000008a2'''
\set pia  '''00000000-0000-0000-0000-0000000008a3'''
\set quim '''00000000-0000-0000-0000-0000000008a4'''
\set rui  '''00000000-0000-0000-0000-0000000008a5'''
\set sol  '''00000000-0000-0000-0000-0000000008a6'''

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

create temp table ids (name text primary key, id uuid);
grant select, insert on ids to authenticated, anon, service_role;
create function pg_temp.id(p_name text) returns uuid language sql as $$ select id from ids where name = p_name $$;
create function pg_temp.as_(p_name text) returns text language sql as $$
  select set_config('request.jwt.claim.sub', coalesce(pg_temp.id(p_name)::text, ''), true)
$$;
create function pg_temp.listed(p_name text) returns boolean language sql security definer set search_path = public, pg_temp as $$
  select exists (select 1 from public.deleted_accounts where person_id = pg_temp.id(p_name))
$$;
-- Uma conta como a cópia de segurança a traria de volta: a linha de auth.users (como dono do banco) e o Pessoal (pela própria pessoa).
create function pg_temp.restore_user(p_name text, p_email text) returns void language sql as $$
  insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values (pg_temp.id(p_name), p_email, now(), '{"display_name":"De volta"}');
$$;

insert into ids values ('nina', :nina), ('otto', :otto), ('pia', :pia), ('quim', :quim), ('rui', :rui), ('sol', :sol);
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  (:nina, 'nina.excluida@exemplo.test', now(), '{"display_name":"Nina"}'),
  (:otto, 'otto.excluido@exemplo.test', now(), '{"display_name":"Otto"}'),
  (:pia,  'pia.titular@exemplo.test',   now(), '{"display_name":"Pia"}'),
  (:quim, 'quim.membro@exemplo.test',   now(), '{"display_name":"Quim"}'),
  (:rui,  'rui.titular@exemplo.test',    now(), '{"display_name":"Rui"}'),
  (:sol,  'sol.membro@exemplo.test',    now(), '{"display_name":"Sol"}');
set role authenticated;
do $$
declare
  p text;
begin
  foreach p in array array['nina', 'otto', 'pia', 'quim', 'rui', 'sol'] loop
    perform pg_temp.as_(p);
    perform public.ensure_personal_space('Conta principal');
  end loop;
end $$;
reset role;

-- ---------------------------------------------------------------------------
-- 1. Privilégios: ninguém de fora lê nem executa; sem chave estrangeira; só o identificador e a hora.
-- ---------------------------------------------------------------------------
do $$
declare
  f text;
  r text;
  p text;
begin
  foreach f in array array['clarevo_note_deleted_account()', 'clarevo_purge_deleted_accounts(timestamp with time zone)',
                           'clarevo_staff_redo_deletions(uuid[])'] loop
    foreach r in array array['anon', 'authenticated', 'service_role'] loop
      assert not has_function_privilege(r, 'public.' || f, 'execute'), r || ' não executa ' || f;
    end loop;
  end loop;
  assert (select relrowsecurity from pg_class where oid = 'public.deleted_accounts'::regclass), 'RLS ligada';
  foreach r in array array['anon', 'authenticated', 'service_role'] loop
    foreach p in array array['select', 'insert', 'update', 'delete'] loop
      assert not has_table_privilege(r, 'public.deleted_accounts', p), r || ' sem ' || p;
    end loop;
  end loop;
  assert not exists (select 1 from pg_constraint where conrelid = 'public.deleted_accounts'::regclass and contype = 'f'), 'sem chave estrangeira';
  assert (select array_agg(column_name::text order by ordinal_position) from information_schema.columns
           where table_schema = 'public' and table_name = 'deleted_accounts') = array['person_id', 'deleted_at'], 'só o identificador e a hora';
end $$;

-- ---------------------------------------------------------------------------
-- 2. A exclusão pelo app e a do painel anotam a conta.
-- ---------------------------------------------------------------------------
set role authenticated;
select pg_temp.as_('nina');
select public.delete_my_account('EXCLUIR', 'lista-nina-del-0001');
select pg_temp.expect_state($q$select count(*) from public.deleted_accounts$q$, '42501');
reset role;
delete from auth.users where id = :otto;
do $$ begin
  assert pg_temp.listed('nina') and pg_temp.listed('otto'), 'as duas exclusões anotadas';
  assert not pg_temp.listed('pia') and not pg_temp.listed('quim'), 'quem não excluiu não aparece';
end $$;

-- A Pia cria uma Família e o Quim entra: como titular com outra pessoa ativa, ela não exclui a conta sem passar a titularidade.
create temp table codes (code text);
grant select, insert on codes to authenticated;
set role authenticated;
do $$
declare
  fam uuid;
  r jsonb;
begin
  perform pg_temp.as_('pia');
  fam := (public.create_family('Casa da Pia', 'lista-fam-pia') #>> '{context,id}')::uuid;
  r := public.create_family_invite(fam, 'membro', 'lista-inv-pia');
  insert into codes values (r ->> 'code');
  perform pg_temp.as_('quim');
  perform public.accept_family_invite((select code from codes), 'lista-acc-quim');
end $$;
reset role;

-- ---------------------------------------------------------------------------
-- 3. Depois de restaurar uma cópia: a lista copiada antes (Nina, Otto, Pia e um identificador que nem voltou). A cópia trouxe de volta a
--    Nina e o Otto, e a própria lista voltou sem eles. A Pia (na lista por engano, titular com o Quim) é recusada sem desfazer o resto.
-- ---------------------------------------------------------------------------
delete from public.deleted_accounts;
select pg_temp.restore_user('nina', 'nina.excluida@exemplo.test');
select pg_temp.restore_user('otto', 'otto.excluido@exemplo.test');
set role authenticated;
select pg_temp.as_('nina');
select public.ensure_personal_space('Conta principal');
select pg_temp.as_('otto');
select public.ensure_personal_space('Conta principal');
reset role;
do $$
declare
  r jsonb;
begin
  assert exists (select 1 from public.persons where id = pg_temp.id('nina') and deleted_at is null), 'a Nina voltou com a cópia';
  r := public.clarevo_staff_redo_deletions(array[pg_temp.id('nina'), pg_temp.id('otto'), pg_temp.id('pia'),
                                                 '00000000-0000-0000-0000-0000000008ff']::uuid[]);
  assert r = jsonb_build_object('redone', 2, 'already_gone', 1, 'failed', jsonb_build_array(pg_temp.id('pia'))),
    'duas refeitas, uma que não voltou e a Pia recusada: ' || r::text;
  assert not exists (select 1 from auth.users where id in (pg_temp.id('nina'), pg_temp.id('otto'))), 'as contas saíram de novo';
  assert not exists (select 1 from public.persons where id in (pg_temp.id('nina'), pg_temp.id('otto'))), 'e o que era delas';
  assert pg_temp.listed('nina') and pg_temp.listed('otto'), 'anotadas de novo na lista';
  assert exists (select 1 from auth.users where id = pg_temp.id('pia')) and not pg_temp.listed('pia'), 'a recusa da Pia não mudou nada dela';
  assert public.clarevo_staff_redo_deletions(null) = '{"redone": 0, "already_gone": 0, "failed": []}'::jsonb, 'sem lista, nada';
end $$;

-- O passo à mão do docs/05 (12au) para a titular recusada: na cópia de antes, a Família tinha o Quim como titular (a Pia tinha passado a
-- titularidade antes de excluir). O mesmo bloco do docs/05, como dono do banco, passa a titularidade em nome da Pia; depois, refazer vale.
do $$
declare
  v_pessoa uuid := pg_temp.id('pia');
  v_nova uuid := pg_temp.id('quim');
  v_familia uuid;
begin
  select c.id into v_familia from public.financial_contexts c
   where c.owner_person_id = v_pessoa and c.kind = 'familia' and c.ended_at is null;
  perform set_config('request.jwt.claim.sub', v_pessoa::text, true);
  perform public.transfer_family_ownership(v_familia, v_nova, 'refazer-' || gen_random_uuid()::text);
  perform set_config('request.jwt.claim.sub', '', true);
end $$;
do $$
declare
  r jsonb;
begin
  r := public.clarevo_staff_redo_deletions(array[pg_temp.id('pia')]);
  assert r = '{"redone": 1, "already_gone": 0, "failed": []}'::jsonb, 'com a titularidade passada, a exclusão da Pia é refeita: ' || r::text;
  assert not exists (select 1 from auth.users where id = pg_temp.id('pia')), 'a conta da Pia saiu';
  assert exists (select 1 from public.financial_contexts c where c.owner_person_id = pg_temp.id('quim') and c.kind = 'familia' and c.ended_at is null),
    'a Família continua, com o Quim titular';
end $$;

-- O outro caso do docs/05 (12au): a Família não está nos titulares copiados (foi encerrada depois da cópia). O Rui, titular com a Sol, é
-- recusado; o outro bloco do docs/05 tira as outras pessoas da Família em nome dele, e refazer vale (titular sozinho, a exclusão encerra
-- a Família, como no app). A Sol continua, com o Pessoal dela.
set role authenticated;
do $$
declare
  fam uuid;
  r jsonb;
begin
  perform pg_temp.as_('rui');
  fam := (public.create_family('Casa do Rui', 'lista-fam-rui') #>> '{context,id}')::uuid;
  r := public.create_family_invite(fam, 'membro', 'lista-inv-rui');
  perform pg_temp.as_('sol');
  perform public.accept_family_invite(r ->> 'code', 'lista-acc-sol');
end $$;
reset role;
do $$
declare
  r jsonb;
begin
  r := public.clarevo_staff_redo_deletions(array[pg_temp.id('rui')]);
  assert r = jsonb_build_object('redone', 0, 'already_gone', 0, 'failed', jsonb_build_array(pg_temp.id('rui'))), 'o Rui é recusado: ' || r::text;
end $$;
do $$
declare
  v_pessoa uuid := pg_temp.id('rui');
  v_familia uuid;
  v_outra uuid;
begin
  select c.id into v_familia from public.financial_contexts c
   where c.owner_person_id = v_pessoa and c.kind = 'familia' and c.ended_at is null;
  perform set_config('request.jwt.claim.sub', v_pessoa::text, true);
  for v_outra in select m.person_id from public.context_memberships m
                  where m.context_id = v_familia and m.role <> 'titular' and m.revoked_at is null loop
    perform public.remove_family_member(v_familia, v_outra, 'refazer-' || gen_random_uuid()::text);
  end loop;
  perform set_config('request.jwt.claim.sub', '', true);
end $$;
do $$
declare
  r jsonb;
begin
  r := public.clarevo_staff_redo_deletions(array[pg_temp.id('rui')]);
  assert r = '{"redone": 1, "already_gone": 0, "failed": []}'::jsonb, 'com a Família encerrada, a exclusão do Rui é refeita: ' || r::text;
  assert not exists (select 1 from auth.users where id = pg_temp.id('rui')), 'a conta do Rui saiu';
  assert exists (select 1 from public.persons where id = pg_temp.id('sol') and deleted_at is null), 'a Sol continua, com o Pessoal dela';
  assert not exists (select 1 from public.financial_contexts c join public.context_memberships m on m.context_id = c.id
                      where m.person_id = pg_temp.id('sol') and c.kind = 'familia' and c.ended_at is null and m.revoked_at is null),
    'e sem a Família do Rui';
end $$;

-- Só a linha de persons voltou (sem a de auth.users; a guarda da 0015 recusaria criá-la pelo app, então o teste a desliga): sai também.
alter table public.persons disable trigger persons_auth_guard;
do $$
declare
  r jsonb;
begin
  insert into public.persons (id, display_name) values (pg_temp.id('otto'), 'Otto de volta');
  r := public.clarevo_staff_redo_deletions(array[pg_temp.id('otto')]);
  assert r ->> 'redone' = '1' and not exists (select 1 from public.persons where id = pg_temp.id('otto') and deleted_at is null),
    'a linha de persons saiu: ' || r::text;
end $$;
alter table public.persons enable trigger persons_auth_guard;

-- ---------------------------------------------------------------------------
-- 4. A limpeza: só o que passou de 30 dias.
-- ---------------------------------------------------------------------------
select pg_temp.expect_code($q$select public.clarevo_purge_deleted_accounts(now() - interval '29 days')$q$, 'prazo_invalido', '22023');
select pg_temp.expect_code($q$select public.clarevo_purge_deleted_accounts(null)$q$, 'prazo_invalido', '22023');
do $$
declare
  r jsonb;
begin
  update public.deleted_accounts set deleted_at = now() - interval '31 days' where person_id = pg_temp.id('nina');
  update public.deleted_accounts set deleted_at = now() - interval '29 days' where person_id = pg_temp.id('otto');
  r := public.clarevo_purge_deleted_accounts();
  assert r = '{"deleted_accounts": 1}'::jsonb, 'uma linha apagada: ' || r::text;
  assert not pg_temp.listed('nina') and pg_temp.listed('otto'), 'a Nina saiu da lista depois de 30 dias; o Otto fica';
end $$;

rollback;
