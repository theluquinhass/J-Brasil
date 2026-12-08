-- Privilégios explícitos por tabela.
--
-- As migrações anteriores contavam com os privilégios padrão que o Supabase dá a tabelas novas.
-- Projetos com a exposição automática de tabelas novas desligada ficam sem GRANT, e o PostgREST
-- responde 403 ("permission denied") antes mesmo de a RLS rodar — foi o que aconteceu com
-- privacy_requests no painel. Aqui cada papel recebe só o que o app usa; a RLS continua decidindo
-- quais linhas cada um vê. Pode rodar mais de uma vez.

grant usage on schema public to anon, authenticated, service_role;

-- Visitante do site (chave anon): só lê frentistas (ativos, pela RLS) e dados do posto.
revoke all on public.admins, public.customers, public.feedbacks, public.privacy_requests, public.consent_texts from anon;
revoke insert, update, delete, truncate, references, trigger on public.attendants, public.settings from anon;
grant select on public.attendants, public.settings to anon;

-- Usuário logado (painel): a RLS só libera para quem está em admins.
grant select on public.admins to authenticated;
grant select, insert, update, delete on public.attendants to authenticated;
grant select, update, delete on public.customers to authenticated;
grant select, update, delete on public.feedbacks to authenticated;
grant select, update on public.settings to authenticated;
grant select, update, delete on public.privacy_requests to authenticated;
grant select on public.consent_texts to authenticated;

-- Netlify Functions (service_role): gravam pelas funções submit_feedback/submit_privacy_request.
grant all on public.admins, public.attendants, public.customers, public.feedbacks, public.settings,
  public.privacy_requests, public.consent_texts to service_role;
