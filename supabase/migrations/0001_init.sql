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
  -- Momentos en que se le escribe al cliente. Los elige el tatuador. La IA nunca conversa por él.
  auto jsonb not null default '{"citaDiaAntes":true,"cuidados":{"on":true,"dias":1,"texto":"Recuerda: lava con jabón neutro, crema delgadita y nada de sol ni piscina por 2 semanas."},"proximo":{"on":true,"dias":30,"texto":"Ya pasó un mes desde tu último tatuaje. ¿Se viene el próximo? Tienes prioridad en la agenda 👀"},"resena":{"on":false,"dias":7},"cupo":true}',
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
  channel text not null default 'whatsapp' check (channel in ('whatsapp','wallet','push')),
  send_at date not null,
  text text not null,
  status text not null default 'programado' check (status in ('programado','enviado','cancelado','error')),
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
create or replace function public._schedule(a uuid, c uuid, b uuid, k text, ch text, d date, txt text)
returns void language plpgsql security definer set search_path = public as $$
begin
  -- sin consentimiento del cliente no se programa nada
  if exists (select 1 from clients where id = c and consent_reminders) then
    insert into reminders(artist_id, client_id, booking_id, kind, channel, send_at, text)
    values (a, c, b, k, ch, d, txt);
  end if;
end $$;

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
  select auto into cfg from artists where id = a;
  if b.date is not null and coalesce((cfg->>'citaDiaAntes')::boolean, true) then
    w := coalesce(' a las ' || b.hour, '');
    perform _schedule(a, b.client_id, b.id, 'recordatorio_cita', 'wallet', b.date - 1, 'Mañana es tu sesión' || w || '. Llega descansado, comido e hidratado ✨');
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
  perform _schedule(a, b.client_id, b.id, 'sello', 'wallet', d,
    case when st >= goal then '¡Completaste tu tarjeta! Ganaste: ' || rew || ' 🎉' else 'Sumaste un sello (' || st || '/' || goal || ') 🖤' end);
  if coalesce((cfg->'cuidados'->>'on')::boolean, true) then
    perform _schedule(a, b.client_id, b.id, 'cuidados', 'whatsapp', d + coalesce((cfg->'cuidados'->>'dias')::int, 1), cfg->'cuidados'->>'texto');
  end if;
  if coalesce((cfg->'resena'->>'on')::boolean, false) then
    perform _schedule(a, b.client_id, b.id, 'resena', 'whatsapp', d + coalesce((cfg->'resena'->>'dias')::int, 7), '¿Cómo va sanando? Si te gustó, una reseña nos ayuda muchísimo ⭐');
  end if;
  if coalesce((cfg->'proximo'->>'on')::boolean, true) then
    perform _schedule(a, b.client_id, b.id, 'reactivacion', 'wallet', d + coalesce((cfg->'proximo'->>'dias')::int, 30), cfg->'proximo'->>'texto');
  end if;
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
    select a, c.id, 'cupo', 'wallet', current_date,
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
  update reminders set status = 'cancelado' where booking_id = b.id and kind = 'recordatorio_cita' and status = 'programado';
  update bookings set date = p_date, hour = coalesce(p_hour, hour) where id = b.id;
  if b.status = 'agendado' then
    perform _schedule(a, b.client_id, b.id, 'recordatorio_cita', 'wallet', p_date - 1,
      'Mañana es tu sesión' || coalesce(' a las ' || coalesce(p_hour, b.hour), '') || ' ✨');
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
revoke execute on function public._schedule(uuid, uuid, uuid, text, text, date, text) from public, anon, authenticated;

-- ───────────── Público (sin login) ─────────────
-- Perfil público para el link / QR. Sólo datos que el tatuador eligió mostrar.
create or replace function public.public_artist(p_slug text)
returns table(slug text, name text, studio text, city text, whatsapp text, instagram text, bio text, stamps_for_reward int, reward_text text, plan text)
language sql stable security definer set search_path = public as $$
  select slug, name, studio, city, whatsapp, instagram, bio, stamps_for_reward, reward_text, plan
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
  return cid;
end $$;
grant execute on function public.public_artist(text) to anon, authenticated;
grant execute on function public.public_join(text, text, text, boolean, boolean) to anon, authenticated;
