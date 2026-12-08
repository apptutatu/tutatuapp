-- TUTATU · esquema inicial
-- Cada tatuador sólo ve sus propios datos (Row Level Security).
-- Los pagos sólo se crean con las funciones confirm_* que llama el tatuador.

create extension if not exists pgcrypto;

-- ───────────── Tablas ─────────────
create table public.artists (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null unique references auth.users(id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,40}$'),
  name text not null,
  studio text not null default '',
  city text not null default '',
  whatsapp text not null default '',
  instagram text,
  bio text,
  plan text not null default 'free' check (plan in ('free','ink','pro')),
  deposit_default int not null default 25000,
  stamps_for_reward int not null default 5,
  reward_text text not null default '20% en tu próximo tatuaje',
  -- Oficio: tatuaje (TUTATU) o barbería, pestañas, uñas, peluquería (MIMO). Cambia palabras y avisos sugeridos.
  oficio text not null default 'tatuaje' check (oficio in ('tatuaje','barberia','pestanas','unas','peluqueria')),
  -- Momentos en que se le escribe al cliente. Los elige el tatuador. La IA nunca conversa por él.
  auto jsonb not null default '{"cupo":true,"cupoWa":false,"avisos":[
    {"id":"a1","nombre":"Primera hora","momento":"despues_tatuaje","cantidad":1,"unidad":"horas","on":true,"texto":"¡Listo tu tatuaje! 🖤 Aún no te apliques crema: espera 3 horas y lávalo con jabón neutro."},
    {"id":"a2","nombre":"Cuidados","momento":"despues_tatuaje","cantidad":1,"unidad":"dias","on":true,"texto":"¿Cómo amaneció tu tatuaje? Crema delgadita 2 o 3 veces al día y nada de sol ni piscina por 2 semanas."},
    {"id":"a3","nombre":"Próximo tatuaje","momento":"despues_tatuaje","cantidad":1,"unidad":"meses","on":true,"texto":"Ya pasó un mes desde tu tatuaje. ¿Se viene el próximo? Tienes prioridad en mi agenda 👀"},
    {"id":"a4","nombre":"Día antes de la cita","momento":"antes_cita","cantidad":1,"unidad":"dias","on":true,"texto":"Mañana es tu sesión. Llega descansado, comido e hidratado ✨"}]}',
  wa_phone_number_id text,           -- id del número en WhatsApp Cloud API (si lo conectó)
  created_at timestamptz not null default now()
);

create table public.clients (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid not null references public.artists(id) on delete cascade,
  name text not null,
  phone text,
  instagram text,
  stamps int not null default 0,
  total_spent int not null default 0,
  sessions int not null default 0,
  last_visit date,
  notes text,
  consent_reminders boolean not null default false,
  consent_promos boolean not null default false,
  consent_at timestamptz,
  source text not null default 'manual' check (source in ('whatsapp','qr','link','manual')),
  wallet_token uuid not null default gen_random_uuid() unique, -- código para pedir su tarjeta de Wallet (no es el id)
  created_at timestamptz not null default now(),
  unique (artist_id, phone)
);

create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid not null references public.artists(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  channel text not null default 'whatsapp' check (channel in ('whatsapp','pegado')),
  extracted jsonb,
  updated_at timestamptz not null default now(),
  unique (client_id)
);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  artist_id uuid not null references public.artists(id) on delete cascade,
  sender text not null check (sender in ('client','artist')),
  text text not null,
  wa_message_id text unique,          -- evita duplicados del webhook
  at timestamptz not null default now()
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid not null references public.artists(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  title text not null default 'Tatuaje',
  date date,
  hour text,
  duration_h numeric not null default 2,
  price int not null default 0,
  discount_pct int not null default 0 check (discount_pct between 0 and 100),
  deposit int not null default 0,
  status text not null default 'cotizado'
    check (status in ('cotizado','por_abonar','agendado','realizado','cancelado','no_asistio')),
  notes text,
  created_at timestamptz not null default now()
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid not null references public.artists(id) on delete cascade,
  booking_id uuid not null references public.bookings(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  kind text not null check (kind in ('abono','saldo','devolucion')),
  amount int not null,
  method text not null default 'transferencia',
  confirmed_at timestamptz not null default now()
);

create table public.reminders (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid not null references public.artists(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  booking_id uuid references public.bookings(id) on delete cascade,
  kind text not null,
  channel text not null default 'wallet' check (channel in ('whatsapp','wallet','push','ambos')),
  send_at timestamptz not null,
  aviso_id text,
  text text not null,
  status text not null default 'programado' check (status in ('programado','enviado','cancelado','error','sin_tarjeta')), -- sin_tarjeta: el cliente aún no guarda su tarjeta
  sent_at timestamptz
);

create table public.notices (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid not null references public.artists(id) on delete cascade,
  at timestamptz not null default now(),
  title text not null,
  body text not null default '',
  action jsonb,
  done boolean not null default false
);

create index on public.clients (artist_id);
create index on public.bookings (artist_id, date);
create index on public.reminders (status, send_at);
create index on public.messages (conversation_id, at);
create index on public.notices (artist_id, done);

-- ───────────── Seguridad ─────────────
create or replace function public.my_artist_id() returns uuid
language sql stable security definer set search_path = public as
$$ select id from public.artists where owner = auth.uid() $$;

alter table public.artists enable row level security;
alter table public.clients enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.bookings enable row level security;
alter table public.payments enable row level security;
alter table public.reminders enable row level security;
alter table public.notices enable row level security;

create policy "propio perfil" on public.artists for all
  using (owner = auth.uid()) with check (owner = auth.uid());

do $$
declare t text;
begin
  foreach t in array array['clients','conversations','messages','bookings','reminders','notices'] loop
    execute format('create policy "propios datos" on public.%I for all using (artist_id = public.my_artist_id()) with check (artist_id = public.my_artist_id())', t);
  end loop;
end $$;

-- Pagos: el tatuador los puede leer, pero sólo se crean con confirm_* (no hay policy de insert).
create policy "leer pagos" on public.payments for select using (artist_id = public.my_artist_id());

-- ───────────── Reglas automáticas ─────────────
create or replace function public._schedule(a uuid, c uuid, b uuid, k text, ch text, d timestamptz, txt text, av text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  -- sin consentimiento del cliente no se programa nada
  if exists (select 1 from clients where id = c and consent_reminders) then
    insert into reminders(artist_id, client_id, booking_id, kind, channel, send_at, text, aviso_id)
    values (a, c, b, k, ch, d, txt, av);
  end if;
end $$;

-- Programa los avisos que escribió el tatuador para un momento ('despues_tatuaje' o 'antes_cita').
create or replace function public._schedule_avisos(a uuid, c uuid, b uuid, momento text, base timestamptz)
returns void language plpgsql security definer set search_path = public as $$
declare av jsonb; n int; t timestamptz;
begin
  for av in select jsonb_array_elements(coalesce((select auto->'avisos' from artists where id = a), '[]')) loop
    continue when not coalesce((av->>'on')::boolean, false) or av->>'momento' <> momento or coalesce(trim(av->>'texto'), '') = '';
    n := coalesce((av->>'cantidad')::int, 1) * case when momento = 'antes_cita' then -1 else 1 end;
    t := base + make_interval(
      hours => case when av->>'unidad' = 'horas' then n else 0 end,
      days => case when av->>'unidad' = 'dias' then n else 0 end,
      months => case when av->>'unidad' = 'meses' then n else 0 end);
    continue when momento = 'antes_cita' and t < now();
    -- Siempre por la tarjeta (gratis); también por WhatsApp solo si el tatuador lo activó en ese aviso
    perform _schedule(a, c, b, 'aviso', case when coalesce((av->>'wa')::boolean, false) then 'ambos' else 'wallet' end, t, av->>'texto', av->>'id');
  end loop;
end $$;

-- Fecha y hora de la cita en hora de Chile
create or replace function public._cita_ts(d date, h text) returns timestamptz language sql immutable as
$$ select ((d::text || ' ' || coalesce(nullif(h, ''), '12:00'))::timestamp at time zone 'America/Santiago') $$;

-- Acción manual 1: confirmar abono
create or replace function public.confirm_deposit(p_booking uuid, p_amount int, p_method text default 'transferencia')
returns void language plpgsql security definer set search_path = public as $$
declare b bookings; a uuid := my_artist_id(); w text; cfg jsonb;
begin
  select * into b from bookings where id = p_booking and artist_id = a for update;
  if not found then raise exception 'Reserva no encontrada'; end if;
  if p_amount <= 0 then raise exception 'Monto inválido'; end if;
  insert into payments(artist_id, booking_id, client_id, kind, amount, method) values (a, b.id, b.client_id, 'abono', p_amount, p_method);
  update bookings set status = 'agendado', deposit = p_amount where id = b.id;
  if b.date is not null then
    perform _schedule_avisos(a, b.client_id, b.id, 'antes_cita', _cita_ts(b.date, b.hour));
  end if;
  update notices set done = true where artist_id = a and action->>'refId' = b.id::text and action->>'kind' = 'confirmar_abono';
end $$;

-- Acción manual 2: confirmar pago final + sesión realizada
create or replace function public.confirm_session_paid(p_booking uuid, p_amount int, p_method text default 'transferencia')
returns boolean language plpgsql security definer set search_path = public as $$
declare b bookings; a uuid := my_artist_id(); paid int; st int; goal int; rew text; d date; cfg jsonb;
begin
  select * into b from bookings where id = p_booking and artist_id = a for update;
  if not found then raise exception 'Reserva no encontrada'; end if;
  if p_amount > 0 then
    insert into payments(artist_id, booking_id, client_id, kind, amount, method) values (a, b.id, b.client_id, 'saldo', p_amount, p_method);
  end if;
  update bookings set status = 'realizado' where id = b.id;
  d := coalesce(b.date, current_date);
  select coalesce(sum(amount),0) into paid from payments where booking_id = b.id;
  update clients set sessions = sessions + 1, total_spent = total_spent + paid, last_visit = d, stamps = stamps + 1
    where id = b.client_id returning stamps into st;
  select stamps_for_reward, reward_text, auto into goal, rew, cfg from artists where id = a;
  perform _schedule(a, b.client_id, b.id, 'sello', 'wallet', now(),
    case when st >= goal then '¡Completaste tu tarjeta! Ganaste: ' || rew || ' 🎉' else 'Sumaste un sello (' || st || '/' || goal || ') 🖤' end);
  -- Avisos del tatuador: desde ahora si confirma el mismo día; si no, desde la hora de la cita
  perform _schedule_avisos(a, b.client_id, b.id, 'despues_tatuaje',
    case when d = (now() at time zone 'America/Santiago')::date then now() else _cita_ts(d, b.hour) end);
  update notices set done = true where artist_id = a and action->>'refId' = b.id::text;
  return st >= goal;
end $$;

create or replace function public.cancel_booking(p_booking uuid, p_refund int default 0)
returns int language plpgsql security definer set search_path = public as $$
declare b bookings; a uuid := my_artist_id(); cfg jsonb; n int := 0;
begin
  select * into b from bookings where id = p_booking and artist_id = a;
  if not found then raise exception 'Reserva no encontrada'; end if;
  if b.status = 'realizado' then raise exception 'Esta sesión ya se realizó'; end if;
  update bookings set status = 'cancelado' where id = b.id;
  if p_refund > 0 then
    insert into payments(artist_id, booking_id, client_id, kind, amount) values (a, b.id, b.client_id, 'devolucion', -p_refund);
  end if;
  update reminders set status = 'cancelado' where booking_id = b.id and status = 'programado';
  -- Cupo liberado: aviso a quienes aceptaron promociones
  select auto into cfg from artists where id = a;
  if coalesce((cfg->>'cupo')::boolean, true) and b.date is not null and b.date >= current_date then
    insert into reminders(artist_id, client_id, kind, channel, send_at, text)
    select a, c.id, 'cupo', case when coalesce((cfg->>'cupoWa')::boolean, false) then 'ambos' else 'wallet' end, now(),
      'Se liberó un cupo el ' || to_char(b.date, 'DD/MM') || coalesce(' a las ' || b.hour, '') || '. ¿Lo quieres? Escríbeme 🖤'
    from clients c where c.artist_id = a and c.consent_promos and c.id <> b.client_id;
    get diagnostics n = row_count;
    if n > 0 then
      insert into notices(artist_id, title, body) values (a, 'Avisamos el cupo libre a ' || n || ' clientes',
        'Les llega a quienes aceptaron recibir avisos. Las respuestas te llegan a tu WhatsApp.');
    end if;
  end if;
  return n;
end $$;

create or replace function public.reschedule_booking(p_booking uuid, p_date date, p_hour text default null)
returns void language plpgsql security definer set search_path = public as $$
declare b bookings; a uuid := my_artist_id();
begin
  select * into b from bookings where id = p_booking and artist_id = a;
  if not found then raise exception 'Reserva no encontrada'; end if;
  if b.status = 'realizado' then raise exception 'Esta sesión ya se realizó'; end if;
  update reminders set status = 'cancelado' where booking_id = b.id and status = 'programado'
    and aviso_id in (select x->>'id' from artists, jsonb_array_elements(auto->'avisos') x where artists.id = a and x->>'momento' = 'antes_cita');
  update bookings set date = p_date, hour = coalesce(p_hour, hour) where id = b.id;
  if b.status = 'agendado' then
    perform _schedule_avisos(a, b.client_id, b.id, 'antes_cita', _cita_ts(p_date, coalesce(p_hour, b.hour)));
  end if;
end $$;

-- Aplica lo que leyó la IA. La llama la función `extract` (con service role).
-- Nunca crea pagos: si el cliente dice que pagó, sólo deja un aviso.
create or replace function public.apply_extraction(p_artist uuid, p_client uuid, ex jsonb, claims_paid int default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare b bookings; cname text; k text; parts text;
begin
  select * into b from bookings where artist_id = p_artist and client_id = p_client
    and status in ('cotizado','por_abonar','agendado') order by created_at desc limit 1;
  if not found then
    insert into bookings(artist_id, client_id, deposit)
    values (p_artist, p_client, (select deposit_default from artists where id = p_artist)) returning * into b;
  end if;
  parts := concat_ws(' · ', ex->>'design', 'en ' || (ex->>'zone'), (ex->>'sizeCm') || ' cm');
  update bookings set
    title = case when parts <> '' then parts else title end,
    price = coalesce((ex->>'price')::int, price),
    discount_pct = coalesce((ex->>'discountPct')::int, discount_pct),
    deposit = coalesce((ex->>'deposit')::int, deposit),
    date = coalesce((ex->>'date')::date, date),
    hour = coalesce(ex->>'hour', hour),
    notes = coalesce('Estilo: ' || (ex->>'style'), notes),
    status = case
      when ex->>'intent' = 'cancelar' then 'cancelado'
      when status = 'cotizado' and coalesce((ex->>'date')::date, date) is not null then 'por_abonar'
      else status end
  where id = b.id returning * into b;
  if claims_paid is not null and claims_paid > 0 then
    select name into cname from clients where id = p_client;
    k := case when b.status = 'agendado' then 'confirmar_pago' else 'confirmar_abono' end;
    if not exists (select 1 from notices where artist_id = p_artist and not done and action->>'refId' = b.id::text and action->>'kind' = k) then
      insert into notices(artist_id, title, body, action) values (p_artist,
        cname || ' dice que transfirió $' || replace(to_char(claims_paid, 'FM999,999,999'), ',', '.'),
        'Revisa tu banco y confírmalo con un toque. Nada se marca como pagado hasta que tú lo confirmes.',
        jsonb_build_object('kind', k, 'refId', b.id));
    end if;
  end if;
  return b.id;
end $$;
revoke execute on function public.apply_extraction(uuid, uuid, jsonb, int) from public, anon, authenticated;
revoke execute on function public._schedule(uuid, uuid, uuid, text, text, timestamptz, text, text) from public, anon, authenticated;
revoke execute on function public._schedule_avisos(uuid, uuid, uuid, text, timestamptz) from public, anon, authenticated;

-- ───────────── Público (sin login) ─────────────
-- Perfil público para el link / QR. Sólo datos que el tatuador eligió mostrar.
create or replace function public.public_artist(p_slug text)
returns table(slug text, name text, studio text, city text, whatsapp text, instagram text, bio text, stamps_for_reward int, reward_text text, plan text, oficio text)
language sql stable security definer set search_path = public as $$
  select slug, name, studio, city, whatsapp, instagram, bio, stamps_for_reward, reward_text, plan, oficio
  from artists where slug = lower(p_slug)
$$;

-- El cliente "guarda" al tatuador desde el QR: queda registrado con su consentimiento explícito.
create or replace function public.public_join(p_slug text, p_name text, p_phone text, p_reminders boolean, p_promos boolean)
returns uuid language plpgsql security definer set search_path = public as $$
declare a uuid; cid uuid; ph text := regexp_replace(coalesce(p_phone,''), '\D', '', 'g');
begin
  select id into a from artists where slug = lower(p_slug);
  if a is null then raise exception 'Tatuador no encontrado'; end if;
  if length(trim(p_name)) < 2 or length(ph) < 8 then raise exception 'Datos incompletos'; end if;
  insert into clients(artist_id, name, phone, consent_reminders, consent_promos, consent_at, source)
  values (a, trim(p_name), ph, p_reminders, p_promos, now(), 'qr')
  on conflict (artist_id, phone) do update set consent_reminders = excluded.consent_reminders,
    consent_promos = excluded.consent_promos, consent_at = now()
  returning id into cid;
  insert into notices(artist_id, title, body) values (a, trim(p_name) || ' te guardó desde tu QR',
    'Ya le van a llegar tus recordatorios sin que hagas nada.');
  -- Devuelve el código para guardar la tarjeta en Wallet, nunca el id del cliente
  return (select wallet_token from clients where id = cid);
end $$;
grant execute on function public.public_artist(text) to anon, authenticated;
grant execute on function public.public_join(text, text, text, boolean, boolean) to anon, authenticated;
