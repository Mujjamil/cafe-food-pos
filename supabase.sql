create table public.orders (
 id uuid primary key default gen_random_uuid(),
 cashier uuid not null default auth.uid() references auth.users(id),
 created_at timestamptz not null default now(),
 ticket jsonb not null check (jsonb_typeof(ticket)='object' and ticket ? 'id' and ticket ? 'lines' and ticket ? 'total')
);
create unique index orders_ticket_id on public.orders ((ticket->>'id'));
alter table public.orders enable row level security;
revoke all on public.orders from anon, authenticated;
grant select, insert(ticket) on public.orders to authenticated;
create policy cashier_read on public.orders for select to authenticated using (cashier=auth.uid());
create policy cashier_create on public.orders for insert to authenticated with check (cashier=auth.uid());
