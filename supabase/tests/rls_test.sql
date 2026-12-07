-- Testes de RLS. Rodar depois de 00_stub_supabase.sql e das migrações (veja run.sh).
\set ON_ERROR_STOP on
\set QUIET on
\pset tuples_only on
\pset format unaligned

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-00000000000a', 'dono@posto.test'),
  ('00000000-0000-0000-0000-00000000000b', 'curioso@posto.test');
insert into public.admins (user_id, email) values ('00000000-0000-0000-0000-00000000000a', 'dono@posto.test');

insert into public.attendants (id, display_name, active) values
  ('10000000-0000-0000-0000-000000000001', 'Ana', true),
  ('10000000-0000-0000-0000-000000000002', 'Bruno', false);
insert into public.customers (id, name, phone_e164) values ('20000000-0000-0000-0000-000000000001', 'Maria', '+5584999990000');
insert into public.feedbacks (customer_id, attendant_id, rating, message)
  values ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 5, 'Ótimo');

create function pg_temp.expect(label text, ok boolean) returns void language plpgsql as $$
begin
  if not ok then raise exception 'FALHOU: %', label; end if;
  raise notice 'ok  %', label;
end $$;

create function pg_temp.denied(sql text) returns boolean language plpgsql as $$
begin
  execute sql;
  return false;
exception when insufficient_privilege then return true;
end $$;

-- Passa a agir como um papel/usuário até o fim da transação.
create function pg_temp.act_as(role_name text, sub text) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(sub, ''), true);
  execute format('set local role %I', role_name);
end $$;
grant execute on all functions in schema pg_temp to anon, authenticated;

-- ---------------- anon (visitante do site)
begin;
select pg_temp.act_as('anon', null);
select pg_temp.expect('anon vê só frentistas ativos', (select count(*) from public.attendants) = 1);
select pg_temp.expect('anon lê settings', (select count(*) from public.settings) = 1);
select pg_temp.expect('anon não lê customers', pg_temp.denied('select * from public.customers'));
select pg_temp.expect('anon não lê feedbacks', pg_temp.denied('select * from public.feedbacks'));
select pg_temp.expect('anon não lê admins', pg_temp.denied('select * from public.admins'));
select pg_temp.expect('anon não insere feedback', pg_temp.denied(
  $q$insert into public.feedbacks (customer_id, attendant_id, rating) values ('20000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000001',1)$q$));
select pg_temp.expect('anon não cadastra frentista', pg_temp.denied($q$insert into public.attendants (display_name) values ('X')$q$));
update public.settings set station_name = 'hackeado';
select pg_temp.expect('anon não lista fotos', (select count(*) from storage.objects) = 0);
select pg_temp.expect('anon não envia foto', pg_temp.denied(
  $q$insert into storage.objects (bucket_id, name) values ('attendant-photos', 'x.webp')$q$));
rollback;
select pg_temp.expect('update anônimo em settings não teve efeito', (select station_name from public.settings) = 'Posto J Brasil');

-- ---------------- logado, mas não admin
begin;
select pg_temp.act_as('authenticated', '00000000-0000-0000-0000-00000000000b');
select pg_temp.expect('não-admin vê só ativos', (select count(*) from public.attendants) = 1);
select pg_temp.expect('não-admin não vê customers', (select count(*) from public.customers) = 0);
select pg_temp.expect('não-admin não vê feedbacks', (select count(*) from public.feedbacks) = 0);
select pg_temp.expect('não-admin não está em admins', (select count(*) from public.admins) = 0);
select pg_temp.expect('não-admin não cadastra frentista', pg_temp.denied($q$insert into public.attendants (display_name) values ('X')$q$));
select pg_temp.expect('não-admin não se promove', pg_temp.denied(
  $q$insert into public.admins (user_id, email) values ('00000000-0000-0000-0000-00000000000b', 'curioso@posto.test')$q$));
select pg_temp.expect('não-admin não envia foto', pg_temp.denied(
  $q$insert into storage.objects (bucket_id, name) values ('attendant-photos', 'x.webp')$q$));
select pg_temp.expect('is_admin() é falso para não-admin', private.is_admin() = false);
rollback;

-- ---------------- admin
begin;
select pg_temp.act_as('authenticated', '00000000-0000-0000-0000-00000000000a');
select pg_temp.expect('admin vê a própria linha em admins', (select count(*) from public.admins) = 1);
select pg_temp.expect('admin vê todos os frentistas', (select count(*) from public.attendants) = 2);
select pg_temp.expect('admin vê customers', (select count(*) from public.customers) = 1);
select pg_temp.expect('admin vê feedbacks', (select count(*) from public.feedbacks) = 1);
insert into public.attendants (display_name) values ('Carla');
update public.attendants set active = true where display_name = 'Bruno';
update public.settings set whatsapp_number = '5584900000000';
insert into storage.objects (bucket_id, name) values ('attendant-photos', 'a/1.webp');
select pg_temp.expect('admin cadastra e ativa frentistas', (select count(*) from public.attendants where active) = 3);
select pg_temp.expect('admin edita settings', (select whatsapp_number from public.settings) = '5584900000000');
select pg_temp.expect('admin não envia para outro bucket', pg_temp.denied(
  $q$insert into storage.objects (bucket_id, name) values ('outro', 'x')$q$));
rollback;

-- ---------------- regras de dados (como superusuário)
do $$
begin
  begin
    insert into public.customers (name, phone_e164) values ('X', '84999990000');
    raise exception 'FALHOU: telefone sem + passou';
  exception when check_violation then raise notice 'ok  telefone fora de E.164 é recusado';
  end;
  begin
    insert into public.customers (name, phone_e164) values ('X', '+5584999990000');
    raise exception 'FALHOU: telefone duplicado passou';
  exception when unique_violation then raise notice 'ok  telefone duplicado é recusado';
  end;
  begin
    insert into public.customers (name, phone_e164, marketing_consent) values ('X', '+5584999991111', true);
    raise exception 'FALHOU: aceite sem data/versão passou';
  exception when check_violation then raise notice 'ok  aceite exige data e versão do texto';
  end;
  begin
    insert into public.feedbacks (customer_id, attendant_id, rating)
      values ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 6);
    raise exception 'FALHOU: nota 6 passou';
  exception when check_violation then raise notice 'ok  nota fora de 1–5 é recusada';
  end;
  begin
    insert into public.feedbacks (customer_id, attendant_id, rating, message)
      values ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 3, repeat('a', 501));
    raise exception 'FALHOU: mensagem de 501 caracteres passou';
  exception when check_violation then raise notice 'ok  mensagem acima de 500 caracteres é recusada';
  end;
  begin
    delete from public.attendants where id = '10000000-0000-0000-0000-000000000001';
    raise exception 'FALHOU: apagou frentista com avaliações';
  exception when restrict_violation then raise notice 'ok  frentista com avaliações não pode ser apagado';
  end;
  begin
    insert into public.settings (id, station_name, address) values (2, 'x', 'y');
    raise exception 'FALHOU: segunda linha em settings';
  exception when check_violation then raise notice 'ok  settings aceita uma única linha';
  end;
end $$;

select pg_temp.expect('RLS ligada em todas as tabelas de public', not exists (
  select 1 from pg_class c join pg_namespace n on n.oid = c.relnamespace
  where n.nspname = 'public' and c.relkind = 'r' and not c.relrowsecurity));

\echo 'TODOS OS TESTES DE RLS PASSARAM'
