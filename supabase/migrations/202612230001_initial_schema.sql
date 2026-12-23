create extension if not exists pgcrypto with schema extensions;

create type public.order_status as enum ('pending', 'processing', 'completed', 'rejected');
create type public.payment_method as enum ('bkash', 'rocket', 'nagad');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text not null default '',
  phone text,
  created_at timestamptz not null default now()
);

create table public.admin_users (
  id boolean primary key default true check (id),
  user_id uuid not null unique references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.diamond_packages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  diamonds integer not null check (diamonds > 0),
  bonus_diamonds integer not null default 0 check (bonus_diamonds >= 0),
  price_bdt numeric(10, 2) not null check (price_bdt > 0),
  is_popular boolean not null default false,
  is_active boolean not null default true,
  sort_order integer not null default 100,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete restrict,
  package_id uuid references public.diamond_packages (id) on delete set null,
  player_uid text not null check (player_uid ~ '^[0-9]{6,15}$'),
  package_name text not null,
  diamonds integer not null check (diamonds > 0),
  amount_bdt numeric(10, 2) not null check (amount_bdt > 0),
  payment_method public.payment_method not null,
  transaction_id text not null check (char_length(transaction_id) between 4 and 100),
  status public.order_status not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (payment_method, transaction_id)
);

create index orders_user_created_idx on public.orders (user_id, created_at desc);
create index orders_status_created_idx on public.orders (status, created_at desc);
create index packages_active_sort_idx on public.diamond_packages (is_active, sort_order);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger diamond_packages_set_updated_at
before update on public.diamond_packages
for each row execute function public.set_updated_at();

create trigger orders_set_updated_at
before update on public.orders
for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    coalesce(new.email, ''),
    left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 100)
  );
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = (select auth.uid())
  );
$$;

create or replace function public.place_order(
  p_package_id uuid,
  p_player_uid text,
  p_payment_method public.payment_method,
  p_transaction_id text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  selected_package public.diamond_packages%rowtype;
  new_order_id uuid;
begin
  if current_user_id is null then
    raise exception 'Sign in before placing an order.';
  end if;

  if p_player_uid !~ '^[0-9]{6,15}$' then
    raise exception 'Enter a valid Free Fire UID containing 6 to 15 digits.';
  end if;

  if p_transaction_id is null or char_length(trim(p_transaction_id)) not between 4 and 100 then
    raise exception 'Enter a valid payment transaction ID.';
  end if;

  select * into selected_package
  from public.diamond_packages
  where id = p_package_id and is_active = true;

  if not found then
    raise exception 'This diamond package is not available.';
  end if;

  insert into public.orders (
    user_id, package_id, player_uid, package_name, diamonds, amount_bdt,
    payment_method, transaction_id, status
  )
  values (
    current_user_id, selected_package.id, trim(p_player_uid), selected_package.name,
    selected_package.diamonds + selected_package.bonus_diamonds,
    selected_package.price_bdt, p_payment_method, trim(p_transaction_id), 'pending'
  )
  returning id into new_order_id;

  return new_order_id;
end;
$$;

alter table public.profiles enable row level security;
alter table public.admin_users enable row level security;
alter table public.diamond_packages enable row level security;
alter table public.orders enable row level security;

create policy "Profiles are visible to their owner or admins"
on public.profiles for select to authenticated
using (id = (select auth.uid()) or (select public.is_admin()));

create policy "Customers can update their own profile"
on public.profiles for update to authenticated
using (id = (select auth.uid()))
with check (id = (select auth.uid()));

create policy "Admins can read the admin allow-list"
on public.admin_users for select to authenticated
using ((select public.is_admin()));

create policy "Anyone can view active packages"
on public.diamond_packages for select to anon, authenticated
using (is_active = true or (select public.is_admin()));

create policy "Admins can manage packages"
on public.diamond_packages for all to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

create policy "Customers can see their own orders and admins can see all"
on public.orders for select to authenticated
using (user_id = (select auth.uid()) or (select public.is_admin()));

create policy "Admins can update order status"
on public.orders for update to authenticated
using ((select public.is_admin()))
with check ((select public.is_admin()));

revoke all on public.admin_users from anon, authenticated;
grant select on public.admin_users to authenticated;

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name, phone) on public.profiles to authenticated;

revoke all on public.diamond_packages from anon, authenticated;
grant select on public.diamond_packages to anon, authenticated;
grant insert, update, delete on public.diamond_packages to authenticated;

revoke all on public.orders from anon, authenticated;
grant select on public.orders to authenticated;
grant update (status) on public.orders to authenticated;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to anon, authenticated;
revoke all on function public.place_order(uuid, text, public.payment_method, text) from public, anon;
grant execute on function public.place_order(uuid, text, public.payment_method, text) to authenticated;

insert into public.diamond_packages (name, diamonds, bonus_diamonds, price_bdt, is_popular, is_active, sort_order)
values
  ('25 Diamonds', 25, 0, 22, false, false, 10),
  ('50 Diamonds', 50, 0, 40, false, false, 20),
  ('115 Diamonds', 100, 15, 80, true, false, 30),
  ('240 Diamonds', 210, 30, 160, false, false, 40),
  ('355 Diamonds', 310, 45, 240, false, false, 50),
  ('610 Diamonds', 520, 90, 400, false, false, 60),
  ('1240 Diamonds', 1060, 180, 800, false, false, 70);
