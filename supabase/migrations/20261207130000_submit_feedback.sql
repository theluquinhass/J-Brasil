-- Fase 3 — gravação do feedback numa única transação.
-- Chamada só pela Netlify Function (service_role). O público e o admin logado não executam.
--
-- Resultado (jsonb):
--   {"ok": true}
--   {"ok": false, "error": "attendant_unavailable" | "rate_limited_phone" | "rate_limited_ip"}

create or replace function public.submit_feedback(
  p_name            text,
  p_phone_e164      text,
  p_consent         boolean,
  p_consent_version text,
  p_attendant_id    uuid,
  p_rating          smallint,
  p_message         text,
  p_ip_hash         text,
  p_limit_per_phone integer default 3,
  p_limit_per_ip    integer default 3
)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_customer_id uuid;
  v_since       timestamptz := now() - interval '24 hours';
begin
  if p_consent and nullif(btrim(coalesce(p_consent_version, '')), '') is null then
    raise exception 'consent_version obrigatória quando há aceite' using errcode = '22023';
  end if;

  -- Serializa envios do mesmo telefone e do mesmo IP (evita furar o limite com envios simultâneos).
  perform pg_advisory_xact_lock(hashtextextended('feedback:phone:' || p_phone_e164, 0));
  if p_ip_hash is not null then
    perform pg_advisory_xact_lock(hashtextextended('feedback:ip:' || p_ip_hash, 0));
  end if;

  if not exists (select 1 from public.attendants a where a.id = p_attendant_id and a.active) then
    return jsonb_build_object('ok', false, 'error', 'attendant_unavailable');
  end if;

  if (
    select count(*) from public.feedbacks f
    join public.customers c on c.id = f.customer_id
    where c.phone_e164 = p_phone_e164 and f.created_at > v_since
  ) >= p_limit_per_phone then
    return jsonb_build_object('ok', false, 'error', 'rate_limited_phone');
  end if;

  if p_ip_hash is not null and (
    select count(*) from public.feedbacks f
    where f.ip_hash = p_ip_hash and f.created_at > v_since
  ) >= p_limit_per_ip then
    return jsonb_build_object('ok', false, 'error', 'rate_limited_ip');
  end if;

  -- Um cliente por telefone: avaliar de novo atualiza o nome.
  -- Desmarcar a caixa não apaga um aceite anterior (a saída é pelo pedido de exclusão).
  -- Um aceite novo depois de ter saído reativa o contato e o põe de volta na fila de exportação.
  insert into public.customers as c (name, phone_e164, marketing_consent, consent_at, consent_text_version)
  values (
    btrim(p_name),
    p_phone_e164,
    p_consent,
    case when p_consent then now() end,
    case when p_consent then p_consent_version end
  )
  on conflict (phone_e164) do update set
    name                 = excluded.name,
    marketing_consent    = c.marketing_consent or excluded.marketing_consent,
    consent_at           = case when excluded.marketing_consent then now() else c.consent_at end,
    consent_text_version = case when excluded.marketing_consent then excluded.consent_text_version else c.consent_text_version end,
    opted_out_at         = case when excluded.marketing_consent then null else c.opted_out_at end,
    exported_at          = case when excluded.marketing_consent and c.opted_out_at is not null then null else c.exported_at end
  returning c.id into v_customer_id;

  insert into public.feedbacks (customer_id, attendant_id, rating, message, ip_hash)
  values (v_customer_id, p_attendant_id, p_rating, nullif(btrim(coalesce(p_message, '')), ''), p_ip_hash);

  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.submit_feedback(text, text, boolean, text, uuid, smallint, text, text, integer, integer)
  from public, anon, authenticated;
grant execute on function public.submit_feedback(text, text, boolean, text, uuid, smallint, text, text, integer, integer)
  to service_role;
