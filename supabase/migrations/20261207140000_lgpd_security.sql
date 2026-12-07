-- Fase 5 — LGPD e segurança.
--  1. MFA obrigatório para o admin: is_admin() exige sessão aal2 (TOTP verificado).
--  2. Texto de consentimento versionado: consent_texts guarda o texto exato de cada versão.
--  3. Termo de uso de imagem dos frentistas: foto só com image_consent_at.
--  4. Canal de privacidade: settings.privacy_email.
--  5. Pedidos do titular (exclusão / sair da lista): privacy_requests + submit_privacy_request().

-- ---------------------------------------------------------------------------
-- 1. MFA obrigatório
-- ---------------------------------------------------------------------------
-- Sem o segundo fator (aal2), o admin não lê nem altera nada: nem tabelas, nem fotos.
-- A policy de admins ("ver a própria linha") continua só com auth.uid(), para o painel
-- saber que o usuário é admin e pedir o código antes de liberar o resto.
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select auth.jwt()) ->> 'aal', '') = 'aal2'
     and exists (select 1 from public.admins a where a.user_id = (select auth.uid()));
$$;

-- ---------------------------------------------------------------------------
-- 2. Texto de consentimento versionado
-- ---------------------------------------------------------------------------
create table public.consent_texts (
  version    text primary key,
  text       text not null,
  created_at timestamptz not null default now()
);

comment on table public.consent_texts is
  'Texto exato de cada versão da caixa de aceite do WhatsApp. Nunca edite uma versão já usada: crie outra.';

-- Deve ser idêntico a CONSENT_TEXT em src/shared/feedback.ts (há teste que confere).
insert into public.consent_texts (version, text) values (
  '2026-12-07',
  'Tenho 18 anos ou mais e aceito receber, no WhatsApp do Posto J Brasil, stories com produtos e estoque. Posso sair quando quiser.'
);

alter table public.customers
  add constraint customers_consent_text_version_fkey
  foreign key (consent_text_version) references public.consent_texts (version);

alter table public.consent_texts enable row level security;

create policy "consent_texts: admin lê"
  on public.consent_texts for select to authenticated
  using ((select private.is_admin()));

-- Versões já aceitas não mudam nem somem (prova do aceite).
revoke insert, update, delete on public.consent_texts from anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Termo de uso de imagem
-- ---------------------------------------------------------------------------
alter table public.attendants add column image_consent_at timestamptz;

comment on column public.attendants.image_consent_at is
  'Data em que o admin confirmou ter o termo de uso de imagem assinado. Sem ela, sem foto.';

-- NOT VALID: vale para toda linha nova ou alterada daqui em diante.
alter table public.attendants
  add constraint attendants_photo_requires_consent
  check (photo_path is null or image_consent_at is not null) not valid;

-- ---------------------------------------------------------------------------
-- 4. Canal de privacidade
-- ---------------------------------------------------------------------------
alter table public.settings
  add column privacy_email text check (privacy_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$');

-- ---------------------------------------------------------------------------
-- 5. Pedidos do titular
-- ---------------------------------------------------------------------------
create table public.privacy_requests (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (char_length(btrim(name)) between 1 and 80),
  phone_e164  text not null check (phone_e164 ~ '^\+[1-9][0-9]{7,14}$'),
  kind        text not null check (kind in ('delete', 'optout')),
  message     text check (char_length(message) <= 500),
  ip_hash     text,
  status      text not null default 'pending' check (status in ('pending', 'done')),
  handled_at  timestamptz,
  created_at  timestamptz not null default now(),
  constraint privacy_requests_handled check ((status = 'done') = (handled_at is not null))
);

create index privacy_requests_pending_idx on public.privacy_requests (created_at) where status = 'pending';
create index privacy_requests_phone_idx on public.privacy_requests (phone_e164, created_at desc);
create index privacy_requests_ip_idx on public.privacy_requests (ip_hash, created_at desc) where ip_hash is not null;

alter table public.privacy_requests enable row level security;
revoke all on public.privacy_requests from anon;

create policy "privacy_requests: admin lê"
  on public.privacy_requests for select to authenticated
  using ((select private.is_admin()));

create policy "privacy_requests: admin atualiza"
  on public.privacy_requests for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "privacy_requests: admin apaga"
  on public.privacy_requests for delete to authenticated
  using ((select private.is_admin()));

-- Gravação só pela Netlify Function (service_role). Não revela se o telefone é cliente.
create or replace function public.submit_privacy_request(
  p_name            text,
  p_phone_e164      text,
  p_kind            text,
  p_message         text,
  p_ip_hash         text,
  p_limit_per_phone integer default 3,
  p_limit_per_ip    integer default 5
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_since timestamptz := now() - interval '24 hours';
begin
  perform pg_advisory_xact_lock(hashtextextended('privacy:phone:' || p_phone_e164, 0));
  if p_ip_hash is not null then
    perform pg_advisory_xact_lock(hashtextextended('privacy:ip:' || p_ip_hash, 0));
  end if;

  if (select count(*) from public.privacy_requests r
      where r.phone_e164 = p_phone_e164 and r.created_at > v_since) >= p_limit_per_phone then
    return jsonb_build_object('ok', false, 'error', 'rate_limited_phone');
  end if;

  if p_ip_hash is not null and (select count(*) from public.privacy_requests r
      where r.ip_hash = p_ip_hash and r.created_at > v_since) >= p_limit_per_ip then
    return jsonb_build_object('ok', false, 'error', 'rate_limited_ip');
  end if;

  insert into public.privacy_requests (name, phone_e164, kind, message, ip_hash)
  values (btrim(p_name), p_phone_e164, p_kind, nullif(btrim(coalesce(p_message, '')), ''), p_ip_hash);

  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.submit_privacy_request(text, text, text, text, text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.submit_privacy_request(text, text, text, text, text, integer, integer)
  to service_role;
