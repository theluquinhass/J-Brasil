-- Números do posto exibidos no site, editáveis no painel. No site, todos abrem o WhatsApp.
-- Lista em E.164. Valor inicial: o número da placa/logo do posto, (84) 99622-0471,
-- que também passa a ser o WhatsApp do posto se ainda não houver um.
alter table public.settings
  add column phones jsonb not null default '[]'::jsonb
  check (
    jsonb_typeof(phones) = 'array'
    and jsonb_array_length(phones) <= 4
  );

update public.settings
set phones = '["+5584996220471"]'::jsonb
where id = 1 and phones = '[]'::jsonb;

update public.settings
set whatsapp_number = '5584996220471'
where id = 1 and whatsapp_number is null;
