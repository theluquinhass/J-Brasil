-- Remove a exigência de MFA do admin (decisão do dono do posto, 2026-12-07).
-- is_admin() volta a conferir só se o usuário logado está na tabela admins.
-- A proteção do painel passa a ser: cadastro fechado, senha forte e lista de admins.
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins a where a.user_id = (select auth.uid()));
$$;
