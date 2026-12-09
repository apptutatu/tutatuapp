-- Suscripciones pagadas con Flow.cl
alter table public.artists
  add column if not exists marca text not null default 'tutatu',              -- 'tutatu' o 'mimo': elige el plan de Flow
  add column if not exists plan_status text not null default 'activo'
    check (plan_status in ('activo','pendiente','cancela_al_final','cancelado')),
  add column if not exists plan_hasta date,
  add column if not exists flow_customer_id text unique,
  add column if not exists flow_subscription_id text unique,
  add column if not exists card_brand text,
  add column if not exists card_last4 text;

-- Historial de cobros (boletas). Solo lo escribe el servidor.
create table if not exists public.pagos (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid not null references public.artists(id) on delete cascade,
  flow_invoice_id text unique,
  monto int not null,
  pagado boolean not null default false,
  fecha date,
  link_pago text,
  creado timestamptz not null default now()
);
alter table public.pagos enable row level security;
create policy "ver mis pagos" on public.pagos for select
  using (artist_id in (select id from public.artists where owner = auth.uid()));

-- El plan y los datos de pago solo los cambia el servidor (la función pagos), nunca la app.
create or replace function public.proteger_plan() returns trigger language plpgsql as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' and (
       new.plan is distinct from old.plan or new.plan_status is distinct from old.plan_status
    or new.plan_hasta is distinct from old.plan_hasta or new.flow_customer_id is distinct from old.flow_customer_id
    or new.flow_subscription_id is distinct from old.flow_subscription_id
    or new.card_brand is distinct from old.card_brand or new.card_last4 is distinct from old.card_last4) then
    raise exception 'El plan solo se cambia pagando';
  end if;
  return new;
end $$;
drop trigger if exists proteger_plan on public.artists;
create trigger proteger_plan before update on public.artists for each row execute function public.proteger_plan();

-- Al crear la cuenta el plan parte en free (aunque la app mande otro).
create or replace function public.plan_inicial() returns trigger language plpgsql as $$
begin
  if coalesce(auth.role(), '') <> 'service_role' then
    new.plan := 'free'; new.plan_status := 'activo'; new.flow_customer_id := null; new.flow_subscription_id := null;
  end if;
  return new;
end $$;
drop trigger if exists plan_inicial on public.artists;
create trigger plan_inicial before insert on public.artists for each row execute function public.plan_inicial();
