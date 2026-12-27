-- Run after supabase.sql. Each staff account maintains its own open tables.
create table public.table_orders (
  cashier uuid not null default auth.uid() references auth.users(id),
  table_no integer not null check (table_no between 1 and 999),
  version uuid not null,
  details jsonb not null,
  primary key(cashier,table_no)
);
alter table public.table_orders enable row level security;
revoke all on public.table_orders from anon, authenticated;
grant select, insert, update, delete on public.table_orders to authenticated;
create policy own_tables on public.table_orders for all to authenticated
  using (cashier=auth.uid()) with check (cashier=auth.uid());

-- Compare versions to avoid overwriting a newer ticket. Payment and closing
-- the table commit together, or both roll back if the receipt insert fails.
create function public.change_table_order(table_number integer, expected_version uuid,
  operation text, payload jsonb) returns uuid
language plpgsql security invoker set search_path = '' as $$
declare next_version uuid := gen_random_uuid();
begin
  if operation='save' then
    if coalesce(jsonb_array_length(payload->'cart'),0)=0 then
      raise exception 'Add an item before saving';
    end if;
    if expected_version is null then
      insert into public.table_orders(table_no,version,details)
        values(table_number,next_version,payload) on conflict do nothing;
    else
      update public.table_orders set version=next_version, details=payload
        where cashier=auth.uid() and table_no=table_number and version=expected_version;
    end if;
  elsif operation in ('cancel','pay') then
    delete from public.table_orders
      where cashier=auth.uid() and table_no=table_number and version=expected_version;
  else
    raise exception 'Unknown table operation';
  end if;
  if not found then
    raise exception 'Table changed. Open Table & Floor and review the latest order before retrying.';
  end if;
  if operation='pay' then
    insert into public.orders(ticket) values(payload);
  end if;
  return next_version;
end;
$$;
revoke execute on function public.change_table_order(integer,uuid,text,jsonb) from public, anon;
grant execute on function public.change_table_order(integer,uuid,text,jsonb) to authenticated;
