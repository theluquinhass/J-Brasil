-- Fase 2 — esquema inicial do Posto J Brasil.
-- Regras (CLAUDE.md): RLS em todas as tabelas; leitura pública só de attendants ativos e settings;
-- customers e feedbacks sem nenhuma policy pública; admin acessa tudo via tabela admins.

-- ---------------------------------------------------------------------------
-- Utilidades
-- ---------------------------------------------------------------------------

-- Schema fora da API (o PostgREST só expõe "public"): funções auxiliares não viram RPC.
create schema if not exists private;

create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- admins: quem pode entrar no painel
-- ---------------------------------------------------------------------------
create table public.admins (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  email      text not null unique,
  created_at timestamptz not null default now()
);

comment on table public.admins is
  'Usuários autorizados no painel. Inclua manualmente pelo SQL editor depois de criar o usuário no Auth.';

-- SECURITY DEFINER para ler admins sem depender das policies dela (evita recursão).
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.admins a where a.user_id = (select auth.uid())
  );
$$;

revoke all on function private.is_admin() from public;
grant usage on schema private to anon, authenticated;
grant execute on function private.is_admin() to anon, authenticated;

-- ---------------------------------------------------------------------------
-- attendants: frentistas
-- ---------------------------------------------------------------------------
create table public.attendants (
  id           uuid primary key default gen_random_uuid(),
  display_name text not null check (char_length(btrim(display_name)) between 1 and 40),
  photo_path   text,
  active       boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create trigger attendants_set_updated_at
  before update on public.attendants
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- customers: clientes que avaliaram (um por telefone)
-- ---------------------------------------------------------------------------
create table public.customers (
  id                   uuid primary key default gen_random_uuid(),
  name                 text not null check (char_length(btrim(name)) between 1 and 80),
  phone_e164           text not null unique check (phone_e164 ~ '^\+[1-9][0-9]{7,14}$'),
  marketing_consent    boolean not null default false,
  consent_at           timestamptz,
  consent_text_version text,
  exported_at          timestamptz,
  opted_out_at         timestamptz,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  -- Aceite precisa ser provável (LGPD art. 8º, §2º): data e versão do texto.
  constraint customers_consent_evidence check (
    not marketing_consent or (consent_at is not null and consent_text_version is not null)
  )
);

create index customers_export_idx on public.customers (created_at)
  where marketing_consent and exported_at is null and opted_out_at is null;

create trigger customers_set_updated_at
  before update on public.customers
  for each row execute function private.set_updated_at();

-- ---------------------------------------------------------------------------
-- feedbacks: avaliações (internas, nunca públicas)
-- ---------------------------------------------------------------------------
create table public.feedbacks (
  id           uuid primary key default gen_random_uuid(),
  customer_id  uuid not null references public.customers (id) on delete cascade,
  -- restrict: frentista com avaliações é desativado, não apagado.
  attendant_id uuid not null references public.attendants (id) on delete restrict,
  rating       smallint not null check (rating between 1 and 5),
  message      text check (char_length(message) <= 500),
  is_read      boolean not null default false,
  ip_hash      text,
  created_at   timestamptz not null default now()
);

create index feedbacks_attendant_created_idx on public.feedbacks (attendant_id, created_at desc);
create index feedbacks_customer_created_idx on public.feedbacks (customer_id, created_at desc);
create index feedbacks_ip_created_idx on public.feedbacks (ip_hash, created_at desc) where ip_hash is not null;
create index feedbacks_created_idx on public.feedbacks (created_at desc);

-- ---------------------------------------------------------------------------
-- settings: dados do posto (uma única linha)
-- ---------------------------------------------------------------------------
create table public.settings (
  id              smallint primary key default 1 check (id = 1),
  station_name    text not null,
  address         text not null,
  opening_hours   jsonb,
  whatsapp_number text check (whatsapp_number ~ '^[1-9][0-9]{9,14}$'),
  fuels           jsonb not null default '[]'::jsonb check (jsonb_typeof(fuels) = 'array'),
  services        jsonb not null default '[]'::jsonb check (jsonb_typeof(services) = 'array'),
  updated_at      timestamptz not null default now()
);

create trigger settings_set_updated_at
  before update on public.settings
  for each row execute function private.set_updated_at();

insert into public.settings (id, station_name, address, opening_hours, whatsapp_number, fuels, services)
values (
  1,
  'Posto J Brasil',
  'Rua Inácio Soares Barbosa, 1140, Cruz do Monte, Parelhas/RN, CEP 59360-000',
  null, -- PENDENTE
  null, -- PENDENTE
  '["Gasolina", "Diesel S500", "Diesel S10"]',
  '["Loja de conveniência", "Lubrificantes", "Pneus"]'
);

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.admins     enable row level security;
alter table public.attendants enable row level security;
alter table public.customers  enable row level security;
alter table public.feedbacks  enable row level security;
alter table public.settings   enable row level security;

-- Defesa extra: o público nem tem privilégio nas tabelas privadas.
revoke all on public.admins, public.customers, public.feedbacks from anon;

-- admins: cada usuário logado só enxerga a própria linha (o painel usa isso para saber se é admin).
-- Sem policies de escrita: admins são incluídos pelo SQL editor do Supabase.
create policy "admins: ver a própria linha"
  on public.admins for select to authenticated
  using (user_id = (select auth.uid()));

-- attendants
create policy "attendants: público vê ativos"
  on public.attendants for select to anon
  using (active);

create policy "attendants: logado vê ativos; admin vê todos"
  on public.attendants for select to authenticated
  using (active or (select private.is_admin()));

create policy "attendants: admin cadastra"
  on public.attendants for insert to authenticated
  with check ((select private.is_admin()));

create policy "attendants: admin edita"
  on public.attendants for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "attendants: admin apaga"
  on public.attendants for delete to authenticated
  using ((select private.is_admin()));

-- settings
create policy "settings: leitura pública"
  on public.settings for select to anon, authenticated
  using (true);

create policy "settings: admin edita"
  on public.settings for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- customers e feedbacks: só admin. A gravação pública passa pela Netlify Function (service_role).
create policy "customers: admin lê"
  on public.customers for select to authenticated
  using ((select private.is_admin()));

create policy "customers: admin edita"
  on public.customers for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "customers: admin apaga"
  on public.customers for delete to authenticated
  using ((select private.is_admin()));

create policy "feedbacks: admin lê"
  on public.feedbacks for select to authenticated
  using ((select private.is_admin()));

create policy "feedbacks: admin edita"
  on public.feedbacks for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "feedbacks: admin apaga"
  on public.feedbacks for delete to authenticated
  using ((select private.is_admin()));
