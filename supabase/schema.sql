-- SupplyBah schema + row-level security.
-- Run in Supabase Dashboard -> SQL Editor (whole file), THEN run supabase/seed.sql.
-- Safe to re-run: uses IF NOT EXISTS / OR REPLACE / DROP POLICY IF EXISTS.

-- ───────────────────────── Tables ─────────────────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'customer' check (role in ('customer','supplier','admin')),
  email text,
  business_name text not null default '',
  phone text not null default '',
  address text not null default '',
  district text not null default 'Kota Kinabalu',
  supplier_id text,
  created_at timestamptz not null default now()
);

create table if not exists public.suppliers (
  id text primary key,
  owner_id uuid references auth.users(id) on delete set null,
  name text not null,
  logo text not null default '',
  rating numeric not null default 4.5,
  reviews int not null default 0,
  location text not null,                 -- district, e.g. 'Kota Kinabalu'
  delivery_time text not null default '3-6 hrs',
  products int not null default 0,
  verified boolean not null default false,
  categories text[] not null default '{}',
  description text not null default '',
  joined text not null default '',
  min_order numeric not null default 0
);

create table if not exists public.products (
  id text primary key,
  supplier_id text not null references public.suppliers(id) on delete cascade,
  name text not null,
  category text not null,
  price numeric(10,2) not null check (price >= 0),
  unit text not null,
  stock int not null default 0,
  moq int not null default 1,
  image text not null default '',
  delivery_estimate text not null default '',
  description text not null default '',
  active boolean not null default true
);
create index if not exists products_supplier_idx on public.products(supplier_id);

create table if not exists public.orders (
  id text primary key,
  customer_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  subtotal numeric(10,2) not null,
  delivery_fee numeric(10,2) not null,
  service_fee numeric(10,2) not null,
  total numeric(10,2) not null,
  payment_method text not null,
  payment_status text,
  status text not null default 'Pending',
  address text not null,
  delivery_option text not null,
  invoice_no text not null,
  estimated_arrival text not null default '',
  driver_name text,
  driver_vehicle text,
  rating int
);
create index if not exists orders_customer_idx on public.orders(customer_id);

create table if not exists public.order_items (
  id bigint generated always as identity primary key,
  order_id text not null references public.orders(id) on delete cascade,
  product_id text not null,
  name text not null,
  supplier_id text not null references public.suppliers(id),
  supplier_name text not null,
  quantity numeric not null,
  price numeric(10,2) not null,
  unit text not null
);
create index if not exists order_items_order_idx on public.order_items(order_id);
create index if not exists order_items_supplier_idx on public.order_items(supplier_id);

create table if not exists public.urgent_requests (
  id text primary key,
  customer_id uuid not null references auth.users(id) on delete cascade,
  customer_name text not null,
  ingredient text not null,
  quantity numeric not null,
  unit text not null,
  location text not null,
  district text,                          -- matched from location; used to find nearby suppliers
  delivery_time text not null,
  budget text not null default '',
  notes text not null default '',
  status text not null default 'Waiting for Suppliers',
  accepted_supplier_id text,
  created_at timestamptz not null default now()
);
create index if not exists urgent_customer_idx on public.urgent_requests(customer_id);

create table if not exists public.offers (
  id text primary key,
  request_id text not null references public.urgent_requests(id) on delete cascade,
  supplier_id text not null references public.suppliers(id),
  quantity numeric not null,
  moq numeric not null,
  price numeric(10,2) not null,
  delivery_fee numeric(10,2) not null default 0,
  delivery_estimate text not null default '',
  remarks text not null default '',
  status text not null default 'Pending' check (status in ('Pending','Accepted','Rejected'))
);
create index if not exists offers_request_idx on public.offers(request_id);

-- ───────────────────────── Helper functions (SECURITY DEFINER avoids RLS recursion) ─────────────────────────
create or replace function public.is_admin() returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

create or replace function public.is_supplier() returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'supplier');
$$;

create or replace function public.owns_supplier(sid text) returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from public.suppliers where id = sid and owner_id = auth.uid());
$$;

create or replace function public.order_is_mine(oid text) returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from public.orders where id = oid and customer_id = auth.uid());
$$;

create or replace function public.order_has_my_supplier(oid text) returns boolean
language sql security definer set search_path = public stable as $$
  select exists (
    select 1 from public.order_items oi
    join public.suppliers s on s.id = oi.supplier_id
    where oi.order_id = oid and s.owner_id = auth.uid()
  );
$$;

create or replace function public.request_is_mine(rid text) returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from public.urgent_requests where id = rid and customer_id = auth.uid());
$$;

-- ───────────────────────── Sign-up trigger: create profile (+ supplier row) ─────────────────────────
-- Role comes from signup metadata but ONLY 'customer' or 'supplier' is honoured. Admin is granted manually.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  r text := case when new.raw_user_meta_data->>'role' = 'supplier' then 'supplier' else 'customer' end;
  bname text := coalesce(nullif(new.raw_user_meta_data->>'business_name', ''), split_part(new.email, '@', 1));
  dist text := coalesce(nullif(new.raw_user_meta_data->>'district', ''), 'Kota Kinabalu');
  sid text := null;
begin
  if r = 'supplier' then
    -- The demo supplier account adopts the seeded KK Fresh Market (sup-1) and its products/orders.
    if new.email = 'supplier@supplybah.demo' and exists (select 1 from public.suppliers where id = 'sup-1' and owner_id is null) then
      sid := 'sup-1';
      update public.suppliers set owner_id = new.id where id = 'sup-1';
    else
      sid := 'sup-' || substr(replace(new.id::text, '-', ''), 1, 8);
      insert into public.suppliers (id, owner_id, name, logo, location, joined, description)
      values (sid, new.id, bname, upper(left(regexp_replace(bname, '[^A-Za-z]', '', 'g'), 3)), dist,
              to_char(now(), 'Mon YYYY'), 'New SupplyBah supplier in ' || dist || '.');
    end if;
  end if;

  insert into public.profiles (id, role, email, business_name, phone, address, district, supplier_id)
  values (new.id, r, new.email, bname, coalesce(new.raw_user_meta_data->>'phone', ''), '', dist, sid);
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ───────────────────────── Row-level security ─────────────────────────
alter table public.profiles       enable row level security;
alter table public.suppliers      enable row level security;
alter table public.products       enable row level security;
alter table public.orders         enable row level security;
alter table public.order_items    enable row level security;
alter table public.urgent_requests enable row level security;
alter table public.offers         enable row level security;

-- profiles: own row (admin: all). Users may edit their profile but not their role.
drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
drop policy if exists profiles_update on public.profiles;
create policy profiles_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid() and role = (select role from public.profiles where id = auth.uid()));

-- suppliers: public read; owner/admin write
drop policy if exists suppliers_select on public.suppliers;
create policy suppliers_select on public.suppliers for select using (true);
drop policy if exists suppliers_update on public.suppliers;
create policy suppliers_update on public.suppliers for update to authenticated
  using (owner_id = auth.uid() or public.is_admin()) with check (owner_id = auth.uid() or public.is_admin());

-- products: public read; owning supplier (or admin) write
drop policy if exists products_select on public.products;
create policy products_select on public.products for select using (true);
drop policy if exists products_write on public.products;
create policy products_write on public.products for all to authenticated
  using (public.owns_supplier(supplier_id) or public.is_admin())
  with check (public.owns_supplier(supplier_id) or public.is_admin());

-- orders: customer sees/creates own; supplier sees orders containing their items; admin all
drop policy if exists orders_select on public.orders;
create policy orders_select on public.orders for select to authenticated
  using (customer_id = auth.uid() or public.order_has_my_supplier(id) or public.is_admin());
drop policy if exists orders_insert on public.orders;
create policy orders_insert on public.orders for insert to authenticated
  with check (customer_id = auth.uid());
drop policy if exists orders_update on public.orders;
create policy orders_update on public.orders for update to authenticated
  using (customer_id = auth.uid() or public.order_has_my_supplier(id) or public.is_admin());

drop policy if exists order_items_select on public.order_items;
create policy order_items_select on public.order_items for select to authenticated
  using (public.order_is_mine(order_id) or public.owns_supplier(supplier_id) or public.is_admin());
drop policy if exists order_items_insert on public.order_items;
create policy order_items_insert on public.order_items for insert to authenticated
  with check (public.order_is_mine(order_id));

-- urgent requests: customer own; ALL suppliers can read open requests (MVP); admin all
drop policy if exists urgent_select on public.urgent_requests;
create policy urgent_select on public.urgent_requests for select to authenticated
  using (customer_id = auth.uid() or public.is_supplier() or public.is_admin());
drop policy if exists urgent_insert on public.urgent_requests;
create policy urgent_insert on public.urgent_requests for insert to authenticated
  with check (customer_id = auth.uid());
drop policy if exists urgent_update on public.urgent_requests;
create policy urgent_update on public.urgent_requests for update to authenticated
  using (customer_id = auth.uid() or public.is_supplier() or public.is_admin());

-- offers: request owner sees offers on their request; supplier sees/creates own; admin all
drop policy if exists offers_select on public.offers;
create policy offers_select on public.offers for select to authenticated
  using (public.request_is_mine(request_id) or public.owns_supplier(supplier_id) or public.is_admin());
drop policy if exists offers_insert on public.offers;
create policy offers_insert on public.offers for insert to authenticated
  with check (public.owns_supplier(supplier_id));
drop policy if exists offers_update on public.offers;
create policy offers_update on public.offers for update to authenticated
  using (public.request_is_mine(request_id) or public.owns_supplier(supplier_id) or public.is_admin());

-- Realtime so a supplier on one device sees a customer's urgent request on another.
do $$ begin
  alter publication supabase_realtime add table public.urgent_requests, public.offers, public.orders, public.products;
exception when others then null; end $$;
