-- Testes de public.submit_feedback. Rodar depois do stub e das migrações (veja run.sh).
\set ON_ERROR_STOP on
\set QUIET on
\pset tuples_only on
\pset format unaligned

insert into public.attendants (id, display_name, active) values
  ('30000000-0000-0000-0000-000000000001', 'Ana', true),
  ('30000000-0000-0000-0000-000000000002', 'Bruno', false);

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
grant execute on all functions in schema pg_temp to anon, authenticated, service_role;

-- Atalho: envio como service_role (o que a Netlify Function faz).
create function pg_temp.send(phone text, consent boolean, attendant uuid, ip text, nm text default 'Maria')
returns jsonb language plpgsql as $$
declare r jsonb;
begin
  set local role service_role;
  r := public.submit_feedback(nm, phone, consent, case when consent then '2026-12-07' end, attendant, 5::smallint, '  bom  ', ip);
  reset role;
  return r;
end $$;

-- ---------------- permissões
begin;
set local role anon;
select pg_temp.expect('anon não executa submit_feedback', pg_temp.denied(
  $q$select public.submit_feedback('X', '+5584999990000', false, null, '30000000-0000-0000-0000-000000000001', 5::smallint, null, null)$q$));
reset role;
set local role authenticated;
select pg_temp.expect('logado não executa submit_feedback', pg_temp.denied(
  $q$select public.submit_feedback('X', '+5584999990000', false, null, '30000000-0000-0000-0000-000000000001', 5::smallint, null, null)$q$));
rollback;

-- ---------------- gravação
select pg_temp.expect('envio válido grava', pg_temp.send('+5584911110000', false, '30000000-0000-0000-0000-000000000001', 'ipA') = '{"ok": true}');
select pg_temp.expect('mensagem é aparada', (select message from public.feedbacks order by created_at desc limit 1) = 'bom');
select pg_temp.expect('sem aceite, cliente fica sem consentimento', (
  select not marketing_consent and consent_at is null from public.customers where phone_e164 = '+5584911110000'));

select pg_temp.expect('frentista inativo é recusado',
  pg_temp.send('+5584911110001', false, '30000000-0000-0000-0000-000000000002', 'ipB') ->> 'error' = 'attendant_unavailable');
select pg_temp.expect('frentista inexistente é recusado',
  pg_temp.send('+5584911110001', false, '30000000-0000-0000-0000-0000000000ff', 'ipB') ->> 'error' = 'attendant_unavailable');
select pg_temp.expect('recusa não cria cliente', not exists (select 1 from public.customers where phone_e164 = '+5584911110001'));

-- ---------------- mesmo telefone: atualiza nome, não duplica; aceite
select pg_temp.send('+5584911110000', true, '30000000-0000-0000-0000-000000000001', 'ipC', 'Maria Silva');
select pg_temp.expect('mesmo telefone não duplica o cliente', (select count(*) from public.customers where phone_e164 = '+5584911110000') = 1);
select pg_temp.expect('nome é atualizado', (select name from public.customers where phone_e164 = '+5584911110000') = 'Maria Silva');
select pg_temp.expect('aceite grava data e versão', (
  select marketing_consent and consent_at is not null and consent_text_version = '2026-12-07'
  from public.customers where phone_e164 = '+5584911110000'));

select pg_temp.send('+5584911110000', false, '30000000-0000-0000-0000-000000000001', 'ipD');
select pg_temp.expect('desmarcar depois não apaga o aceite', (
  select marketing_consent and consent_text_version = '2026-12-07' from public.customers where phone_e164 = '+5584911110000'));

-- ---------------- limite por telefone (3 em 24h)
select pg_temp.expect('4º envio do mesmo telefone é barrado',
  pg_temp.send('+5584911110000', false, '30000000-0000-0000-0000-000000000001', 'ipE') ->> 'error' = 'rate_limited_phone');
update public.feedbacks set created_at = now() - interval '25 hours';
select pg_temp.expect('limite libera depois de 24h',
  pg_temp.send('+5584911110000', false, '30000000-0000-0000-0000-000000000001', 'ipE') = '{"ok": true}');

-- ---------------- limite por IP (3 em 24h)
select pg_temp.send('+5584922220001', false, '30000000-0000-0000-0000-000000000001', 'ipZ');
select pg_temp.send('+5584922220002', false, '30000000-0000-0000-0000-000000000001', 'ipZ');
select pg_temp.send('+5584922220003', false, '30000000-0000-0000-0000-000000000001', 'ipZ');
select pg_temp.expect('4º envio do mesmo IP é barrado',
  pg_temp.send('+5584922220004', false, '30000000-0000-0000-0000-000000000001', 'ipZ') ->> 'error' = 'rate_limited_ip');
select pg_temp.expect('envio sem IP conhecido não é barrado pelo IP',
  pg_temp.send('+5584922220005', false, '30000000-0000-0000-0000-000000000001', null) = '{"ok": true}');

-- ---------------- volta à lista depois de sair
update public.customers set opted_out_at = now(), exported_at = now() where phone_e164 = '+5584911110000';
update public.feedbacks set created_at = now() - interval '25 hours';
select pg_temp.send('+5584911110000', true, '30000000-0000-0000-0000-000000000001', 'ipF');
select pg_temp.expect('novo aceite após sair reativa e volta para a fila de exportação', (
  select opted_out_at is null and exported_at is null and marketing_consent from public.customers where phone_e164 = '+5584911110000'));

-- ---------------- submit_privacy_request
create function pg_temp.ask(phone text, ip text) returns jsonb language plpgsql as $$
declare r jsonb;
begin
  set local role service_role;
  r := public.submit_privacy_request('Maria', phone, 'delete', '  apaguem meus dados  ', ip);
  reset role;
  return r;
end $$;
grant execute on function pg_temp.ask(text, text) to service_role;

begin;
set local role anon;
select pg_temp.expect('anon não executa submit_privacy_request', pg_temp.denied(
  $q$select public.submit_privacy_request('X', '+5584999990000', 'delete', null, null)$q$));
rollback;

select pg_temp.expect('pedido válido grava',
  pg_temp.ask('+5584933330000', 'ipP') = '{"ok": true}');
select pg_temp.expect('pedido para telefone que não é cliente também grava (não revela cadastro)',
  pg_temp.ask('+5584933339999', 'ipQ') = '{"ok": true}');
select pg_temp.expect('mensagem do pedido é aparada',
  (select message from public.privacy_requests where phone_e164 = '+5584933330000') = 'apaguem meus dados');
select pg_temp.ask('+5584933330000', 'ipR');
select pg_temp.ask('+5584933330000', 'ipS');
select pg_temp.expect('4º pedido do mesmo telefone em 24h é barrado',
  pg_temp.ask('+5584933330000', 'ipT') ->> 'error' = 'rate_limited_phone');
select pg_temp.ask('+5584944440001', 'ipU');
select pg_temp.ask('+5584944440002', 'ipU');
select pg_temp.ask('+5584944440003', 'ipU');
select pg_temp.ask('+5584944440004', 'ipU');
select pg_temp.ask('+5584944440005', 'ipU');
select pg_temp.expect('6º pedido do mesmo IP em 24h é barrado',
  pg_temp.ask('+5584944440006', 'ipU') ->> 'error' = 'rate_limited_ip');

\echo 'TODOS OS TESTES DE submit_feedback PASSARAM'
