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


-- Generated by scripts/gen-seed.ts. Run AFTER supabase/schema.sql.

insert into public.suppliers (id,name,logo,rating,reviews,location,delivery_time,products,verified,categories,description,joined,min_order) values
('sup-1','KK Fresh Market Sdn Bhd','KFM',4.8,214,'Kota Kinabalu','3-4 hrs',420,true,ARRAY['Fresh Vegetables','Fresh Fruits','Eggs','Herbs & Spices']::text[],'Largest fresh produce wholesaler in Kota Kinabalu, serving over 200 restaurants daily.','Mar 2023',80),
('sup-2','Sabah Seafood Direct','SSD',4.9,167,'Kota Kinabalu','4-6 hrs',185,true,ARRAY['Seafood','Frozen Foods']::text[],'Daily catches from KK fish market with cold-chain delivery across West Coast Sabah.','Jun 2023',150),
('sup-3','Tuaran Agro Supply','TAS',4.6,98,'Tuaran','3-5 hrs',130,true,ARRAY['Chicken','Eggs','Fresh Vegetables']::text[],'Farm-direct chicken and eggs from Tuaran, halal-certified processing facility.','Jan 2024',60),
('sup-4','Penampang Prime Meats','PPM',4.7,143,'Penampang','3-4 hrs',95,true,ARRAY['Beef','Chicken','Frozen Foods']::text[],'Premium imported beef and local poultry with in-house butchery and cold storage.','Aug 2023',120),
('sup-5','Sandakan Wholesale Hub','SWH',4.5,76,'Sandakan','5-6 hrs',260,true,ARRAY['Seafood','Fresh Vegetables','Packaging Supplies','Fresh Fruits']::text[],'One-stop wholesale hub for East Coast Sabah — fresh catch, produce and packaging.','Feb 2024',100),
('sup-6','Tawau Fresh Trading','TFT',4.4,65,'Tawau','4-6 hrs',210,false,ARRAY['Dairy Products','Frozen Foods','Packaging Supplies']::text[],'Chilled dairy, ice and packaging supplies for cafés and restaurants in Tawau and Lahad Datu.','Nov 2023',90),
('sup-7','Keningau Highlands Produce','KHP',4.7,52,'Keningau','5-6 hrs',88,true,ARRAY['Fresh Vegetables','Fresh Fruits','Eggs','Herbs & Spices']::text[],'Highland-grown vegetables, fruits and herbs from Keningau farms — crisp, fresh and pesticide-tested.','May 2024',50),
('sup-8','Lahad Datu Fresh Co.','LDF',4.3,41,'Lahad Datu','4-6 hrs',74,false,ARRAY['Fresh Vegetables','Chicken','Eggs']::text[],'Reliable everyday fresh sourcing for cafés and food stalls around Lahad Datu.','Sep 2024',45)
on conflict (id) do nothing;

insert into public.products (id,supplier_id,name,category,price,unit,stock,moq,image,delivery_estimate,description,active) values
('p-01','sup-1','Tomato','Fresh Vegetables',5.9,'kg',200,10,'https://images.pexels.com/photos/37321079/pexels-photo-37321079.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','3-4 hrs','Grade A table tomatoes, hand-picked and crated for restaurant kitchens.',true),
('p-02','sup-1','Onion','Fresh Vegetables',4.2,'kg',260,10,'https://images.pexels.com/photos/40392143/pexels-photo-40392143.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','3-4 hrs','Medium red onions, cured and ventilated — bulk crates available.',true),
('p-03','sup-1','Potato','Fresh Vegetables',3.8,'kg',240,10,'https://images.pexels.com/photos/29181503/pexels-photo-29181503.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','3-4 hrs','Washed table potatoes, ideal for fries, roasting and prepping.',true),
('p-04','sup-1','Cabbage','Fresh Vegetables',2.8,'kg',150,10,'https://images.pexels.com/photos/33214226/pexels-photo-33214226.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','3-4 hrs','Firm round cabbage, field-cooled before dispatch.',true),
('p-05','sup-1','Carrot','Fresh Vegetables',4.5,'kg',120,5,'https://images.pexels.com/photos/38383098/pexels-photo-38383098.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','3-4 hrs','Sweet crunchy carrots, washed and graded for professional kitchens.',true),
('p-06','sup-7','Lettuce','Fresh Vegetables',7.5,'kg',60,5,'https://images.pexels.com/photos/33214226/pexels-photo-33214226.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','5-6 hrs','Crisp highland lettuce, cold-chain packed the morning of delivery.',true),
('p-07','sup-7','Banana (Berangan)','Fresh Fruits',4.9,'kg',140,10,'https://images.pexels.com/photos/14397947/pexels-photo-14397947.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','5-6 hrs','Sabah Berangan bananas, harvested at breaking stage for longer shelf life.',true),
('p-08','sup-1','Lime (Limau Kasturi)','Fresh Fruits',8.9,'kg',80,5,'https://images.pexels.com/photos/27556847/pexels-photo-27556847.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','3-4 hrs','Juicy calamansi limes — essential for drinks and sambal.',true),
('p-09','sup-5','Papaya','Fresh Fruits',3.5,'kg',90,10,'https://images.pexels.com/photos/14397947/pexels-photo-14397947.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','5-6 hrs','Sweet ripe papaya, hand-graded for hotels and juice bars.',true),
('p-10','sup-3','Whole Chicken','Chicken',12.5,'kg',150,6,'https://images.pexels.com/photos/13524831/pexels-photo-13524831.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','3-5 hrs','Farm-fresh whole chickens, halal-certified, dressed same morning.',true),
('p-11','sup-3','Chicken Breast','Chicken',16.9,'kg',110,5,'https://images.pexels.com/photos/36713607/pexels-photo-36713607.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','3-5 hrs','Skinless boneless breast fillets, vacuum packed in 1kg portions.',true),
('p-12','sup-8','Chicken Wings','Chicken',11.2,'kg',200,10,'https://images.pexels.com/photos/20089278/pexels-photo-20089278.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','4-6 hrs','Party-cut wings, ideal for cafés, stalls and catering batches.',true),
('p-13','sup-4','Beef Cubes','Beef',38,'kg',45,5,'https://images.pexels.com/photos/36319682/pexels-photo-36319682.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','3-4 hrs','Lean stewing beef cubes, cut fresh daily from chilled hindquarter.',true),
('p-14','sup-4','Sliced Beef (Hotpot)','Beef',45,'kg',40,3,'https://images.pexels.com/photos/36319690/pexels-photo-36319690.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','3-4 hrs','Paper-thin sliced beef for hotpot, sukiyaki and stir-fry.',true),
('p-15','sup-4','Marbled Steak Cut','Beef',62,'kg',28,3,'https://images.pexels.com/photos/36319691/pexels-photo-36319691.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','3-4 hrs','Grain-finished marbled beef, portioned for steaks and hotplate dishes.',true),
('p-16','sup-2','Fresh Mackerel (Kembung)','Seafood',14,'kg',80,5,'https://images.pexels.com/photos/20121107/pexels-photo-20121107.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','4-6 hrs','Same-day mackerel from the KK Central Market auction, iced on arrival.',true),
('p-17','sup-2','Fresh Prawns','Seafood',36,'kg',60,5,'https://images.pexels.com/photos/5273798/pexels-photo-5273798.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','4-6 hrs','Live-tank prawns, iced immediately — sized 31/40 per kg.',true),
('p-18','sup-2','Squid','Seafood',18,'kg',55,5,'https://images.pexels.com/photos/2714384/pexels-photo-2714384.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','4-6 hrs','Fresh cleaned squid, tube and tentacle, landed this morning.',true),
('p-19','sup-5','Reef Fish Mix','Seafood',22,'kg',50,6,'https://images.pexels.com/photos/8351650/pexels-photo-8351650.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','5-6 hrs','Assorted reef fish, gilled and gutted on request.',true),
('p-20','sup-5','White Pomfret','Seafood',38,'kg',30,4,'https://images.pexels.com/photos/8351649/pexels-photo-8351649.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','5-6 hrs','Premium white pomfret for steamboat and Cantonese-style steaming.',true),
('p-21','sup-3','Farm Eggs Grade A','Eggs',15.5,'tray of 30',260,5,'https://images.pexels.com/photos/31558751/pexels-photo-31558751.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','3-5 hrs','Grade A farm eggs in stackable trays, candled and graded.',true),
('p-22','sup-8','Salted Eggs','Eggs',1.6,'pc',500,50,'https://images.pexels.com/photos/33982117/pexels-photo-33982117.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','4-6 hrs','Traditional brine-cured salted eggs, sold per piece.',true),
('p-23','sup-6','Fresh Milk 1L','Dairy Products',6.5,'litre',180,12,'https://images.pexels.com/photos/248412/pexels-photo-248412.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','4-6 hrs','Pasteurised full-cream milk, chilled at 4°C through delivery.',true),
('p-24','sup-6','Butter Block 250g','Dairy Products',12.9,'pack',120,10,'https://images.pexels.com/photos/40193376/pexels-photo-40193376.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','4-6 hrs','Salted butter blocks for baking, pastry and hotplate cooking.',true),
('p-25','sup-6','Shredded Cheddar 1kg','Dairy Products',28,'pack',60,5,'https://images.pexels.com/photos/7966347/pexels-photo-7966347.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','4-6 hrs','Ready-shredded cheddar for pizzas, burgers and sauces.',true),
('p-26','sup-7','Ginger','Herbs & Spices',9.8,'kg',70,3,'https://images.pexels.com/photos/4871339/pexels-photo-4871339.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','5-6 hrs','Fresh highland ginger, firm and aromatic — washed before packing.',true),
('p-27','sup-1','Garlic','Herbs & Spices',8.5,'kg',90,3,'https://images.pexels.com/photos/4871154/pexels-photo-4871154.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','3-4 hrs','Plump garlic bulbs, cured and ready for the kitchen line.',true),
('p-28','sup-7','Spring Onion','Herbs & Spices',2.5,'kg',100,2,'https://images.pexels.com/photos/33214226/pexels-photo-33214226.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','5-6 hrs','Freshly cut spring onion, bunched and misted for freshness.',true),
('p-29','sup-1','Coriander','Herbs & Spices',3.2,'kg',80,2,'https://images.pexels.com/photos/38383098/pexels-photo-38383098.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','3-4 hrs','Fragrant coriander bunches, picked daily for garnish and salsas.',true),
('p-30','sup-2','Frozen Prawns 31/40','Frozen Foods',32,'kg',85,5,'https://images.pexels.com/photos/2714384/pexels-photo-2714384.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','4-6 hrs','IQF prawns sized 31/40, blast-frozen within hours of catch.',true),
('p-31','sup-6','Ice Cubes 2kg','Frozen Foods',4.5,'pack',300,10,'https://images.pexels.com/photos/38289057/pexels-photo-38289057.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','4-6 hrs','Food-grade ice cubes for beverage service and seafood display.',true),
('p-32','sup-4','Frozen French Fries 2.5kg','Frozen Foods',18,'pack',90,4,'https://images.pexels.com/photos/5498226/pexels-photo-5498226.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','3-4 hrs','Thick-cut fries, kept at -18°C through the whole delivery run.',true),
('p-33','sup-5','Disposable Food Containers','Packaging Supplies',0.6,'pc',5000,100,'https://images.pexels.com/photos/17260157/pexels-photo-17260157.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','5-6 hrs','Leak-resistant 750ml food containers, food-grade certified.',true),
('p-34','sup-5','Plastic Cups','Packaging Supplies',0.3,'pc',8000,200,'https://images.pexels.com/photos/17260157/pexels-photo-17260157.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','5-6 hrs','Clear 16oz cold cups with lids available, sold per piece.',true),
('p-35','sup-6','Corrugated Delivery Cartons','Packaging Supplies',2.1,'pc',1200,50,'https://images.pexels.com/photos/6169055/pexels-photo-6169055.jpeg?auto=compress&cs=tinysrgb&h=650&w=940','4-6 hrs','Heavy-duty double-wall cartons for bulk delivery runs.',true)
on conflict (id) do nothing;
