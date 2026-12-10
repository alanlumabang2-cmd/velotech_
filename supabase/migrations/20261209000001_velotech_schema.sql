-- ============================================================================
-- VeloTech Multi-Organization Bicycle Management System — Supabase Schema
-- Migration: 20261209000001_velotech_schema.sql
-- ============================================================================

-- 1. Private schema for internal security helpers (not exposed via Data API)
create schema if not exists private;

-- 2. User Roles / Profiles (linked 1:1 with auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Helper function in non-exposed private schema (includes auth.uid() check)
create or replace function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null and exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke all on function private.is_admin() from public;
grant usage on schema private to anon, authenticated;
grant execute on function private.is_admin() to anon, authenticated;

-- 3. Organizations (4 core VeloTech product divisions)
create table if not exists public.organizations (
  id text primary key check (id in ('mountain-bikes', 'bmx-bikes', 'bike-parts', 'cycling-accessories')),
  name text not null,
  short_name text not null,
  tagline text not null,
  accent_color text not null,
  badge_bg text not null,
  badge_text text not null,
  categories text[] not null default '{}',
  created_at timestamptz not null default now()
);

alter table public.organizations enable row level security;

-- 4. Suppliers
create table if not exists public.suppliers (
  id text primary key,
  name text not null,
  contact_person text not null,
  email text not null,
  phone text not null,
  address text not null,
  organizations text[] not null default '{}',
  lead_time_days integer not null default 5 check (lead_time_days >= 0),
  payment_terms text not null default 'Net 30',
  status text not null default 'Active' check (status in ('Active', 'Inactive')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.suppliers enable row level security;

-- 5. Products
create table if not exists public.products (
  id text primary key,
  sku text not null unique,
  name text not null,
  brand text not null,
  model text not null,
  organization text not null references public.organizations(id) on update cascade,
  category text not null,
  supplier_id text not null references public.suppliers(id) on update cascade,
  supplier_name text not null,
  description text not null default '',
  price numeric(12,2) not null check (price >= 0),
  stock integer not null default 0 check (stock >= 0),
  sold_quantity integer not null default 0 check (sold_quantity >= 0),
  restock_level integer not null default 5 check (restock_level >= 0),
  image text not null default '/images/mtb-hardtail.jpg',
  specifications jsonb not null default '{}'::jsonb,
  sizes text[] not null default '{}',
  colors text[] not null default '{}',
  status text not null default 'Active' check (status in ('Active', 'Inactive')),
  featured boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.products enable row level security;

-- 6. Customers
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id) on delete set null,
  legacy_code text unique,
  name text not null,
  email text not null unique,
  phone text not null default '',
  address text not null default '',
  total_orders integer not null default 0 check (total_orders >= 0),
  total_purchases numeric(12,2) not null default 0 check (total_purchases >= 0),
  status text not null default 'Active' check (status in ('Active', 'Inactive')),
  joined_date date not null default current_date,
  favorite_organization text not null default 'mountain-bikes' references public.organizations(id),
  avatar_url text,
  preferred_payment text check (preferred_payment in ('GCash / E-Wallet', 'Cash on Delivery')),
  delivery_notes text,
  rider_profile text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.customers enable row level security;

-- 7. Product Reviews
create table if not exists public.product_reviews (
  id uuid primary key default gen_random_uuid(),
  product_id text not null references public.products(id) on delete cascade,
  customer_id uuid references public.customers(id) on delete set null,
  author text not null,
  rating smallint not null check (rating between 1 and 5),
  comment text not null,
  review_date date not null default current_date,
  created_at timestamptz not null default now()
);

alter table public.product_reviews enable row level security;

-- 8. Shopping Cart Items (per authenticated customer)
create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references public.customers(id) on delete cascade,
  product_id text not null references public.products(id) on delete cascade,
  quantity integer not null check (quantity > 0),
  selected_size text not null default 'Standard',
  selected_color text not null default 'Default',
  created_at timestamptz not null default now(),
  unique (customer_id, product_id, selected_size, selected_color)
);

alter table public.cart_items enable row level security;

-- 9. Orders
create table if not exists public.orders (
  id text primary key,
  customer_id uuid not null references public.customers(id) on delete restrict,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  delivery_address text not null,
  subtotal numeric(12,2) not null check (subtotal >= 0),
  shipping_fee numeric(12,2) not null check (shipping_fee >= 0),
  total numeric(12,2) not null check (total >= 0),
  payment_method text not null check (payment_method in ('GCash / E-Wallet', 'Cash on Delivery')),
  payment_status text not null check (payment_status in ('Paid', 'Pending', 'Refunded')),
  order_status text not null check (order_status in ('Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled')),
  order_date date not null default current_date,
  created_at timestamptz not null default now()
);

alter table public.orders enable row level security;

-- 10. Order Line Items
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id text not null references public.orders(id) on delete cascade,
  product_id text not null references public.products(id) on delete restrict,
  product_name text not null,
  sku text not null,
  organization text not null references public.organizations(id),
  category text not null,
  image text not null,
  quantity integer not null check (quantity > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0),
  selected_size text not null default 'Standard',
  selected_color text not null default 'Default'
);

alter table public.order_items enable row level security;

-- 11. Transactions (Financial & BI Ledger)
create table if not exists public.transactions (
  id text primary key,
  order_id text not null unique references public.orders(id) on delete cascade,
  customer_id uuid not null references public.customers(id) on delete restrict,
  customer_name text not null,
  organizations text[] not null default '{}',
  product_summary text not null,
  total_quantity integer not null check (total_quantity > 0),
  amount numeric(12,2) not null check (amount >= 0),
  payment_method text not null check (payment_method in ('GCash / E-Wallet', 'Cash on Delivery')),
  txn_date date not null default current_date,
  status text not null check (status in ('Completed', 'Pending', 'Refunded')),
  created_at timestamptz not null default now()
);

alter table public.transactions enable row level security;

-- 12. Admin Settings (Singleton configuration row)
create table if not exists public.admin_settings (
  id smallint primary key default 1 check (id = 1),
  staff_name text not null default 'Lumabang, Alan',
  role_title text not null default 'System Administrator & Lead Operations Manager',
  email text not null default 'alan.lumabang@velotech.com',
  phone text not null default '+63 917 555 0100',
  low_stock_notifications boolean not null default true,
  new_order_alerts boolean not null default true,
  daily_bi_digest boolean not null default true,
  currency text not null default 'PHP' check (currency in ('USD', 'PHP')),
  default_organization text not null default 'all',
  compact_tables boolean not null default false,
  updated_at timestamptz not null default now()
);

alter table public.admin_settings enable row level security;

-- ============================================================================
-- Performance Indexes
-- ============================================================================
create index if not exists idx_products_org_status on public.products (organization, status);
create index if not exists idx_products_supplier on public.products (supplier_id);
create index if not exists idx_products_low_stock on public.products (stock) where stock <= 10;
create index if not exists idx_reviews_product on public.product_reviews (product_id, created_at desc);
create index if not exists idx_customers_auth_user on public.customers (auth_user_id);
create index if not exists idx_cart_customer on public.cart_items (customer_id);
create index if not exists idx_orders_customer_date on public.orders (customer_id, order_date desc);
create index if not exists idx_order_items_order on public.order_items (order_id);
create index if not exists idx_order_items_product on public.order_items (product_id);
create index if not exists idx_transactions_customer on public.transactions (customer_id);
create index if not exists idx_transactions_date on public.transactions (txn_date desc);

-- ============================================================================
-- Updated-At Trigger
-- ============================================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_suppliers_updated_at on public.suppliers;
create trigger trg_suppliers_updated_at
before update on public.suppliers
for each row execute function public.set_updated_at();

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
before update on public.products
for each row execute function public.set_updated_at();

drop trigger if exists trg_customers_updated_at on public.customers;
create trigger trg_customers_updated_at
before update on public.customers
for each row execute function public.set_updated_at();

drop trigger if exists trg_admin_settings_updated_at on public.admin_settings;
create trigger trg_admin_settings_updated_at
before update on public.admin_settings
for each row execute function public.set_updated_at();

-- ============================================================================
-- Row-Level Security (RLS) Policies
-- ============================================================================

-- PROFILES
create policy "profiles_select_own"
on public.profiles for select
to authenticated
using ((select auth.uid()) = id or private.is_admin());

create policy "profiles_update_admin_only"
on public.profiles for update
to authenticated
using (private.is_admin())
with check (private.is_admin());

-- ORGANIZATIONS (Public read, Admin write)
create policy "organizations_public_read"
on public.organizations for select
to anon, authenticated
using (true);

create policy "organizations_admin_insert"
on public.organizations for insert
to authenticated
with check (private.is_admin());

create policy "organizations_admin_update"
on public.organizations for update
to authenticated
using (private.is_admin())
with check (private.is_admin());

-- SUPPLIERS (Admin full access; public/auth read active suppliers for catalog)
create policy "suppliers_read_active_or_admin"
on public.suppliers for select
to anon, authenticated
using (status = 'Active' or private.is_admin());

create policy "suppliers_admin_insert"
on public.suppliers for insert
to authenticated
with check (private.is_admin());

create policy "suppliers_admin_update"
on public.suppliers for update
to authenticated
using (private.is_admin())
with check (private.is_admin());

create policy "suppliers_admin_delete"
on public.suppliers for delete
to authenticated
using (private.is_admin());

-- PRODUCTS (Public read active; Admin full access)
create policy "products_read_active_or_admin"
on public.products for select
to anon, authenticated
using (status = 'Active' or private.is_admin());

create policy "products_admin_insert"
on public.products for insert
to authenticated
with check (private.is_admin());

create policy "products_admin_update"
on public.products for update
to authenticated
using (private.is_admin())
with check (private.is_admin());

create policy "products_admin_delete"
on public.products for delete
to authenticated
using (private.is_admin());

-- PRODUCT REVIEWS (Public read; authenticated customer insert own)
create policy "reviews_public_read"
on public.product_reviews for select
to anon, authenticated
using (true);

create policy "reviews_customer_insert"
on public.product_reviews for insert
to authenticated
with check (
  customer_id is null
  or customer_id in (
    select id from public.customers where auth_user_id = (select auth.uid())
  )
);

create policy "reviews_admin_delete"
on public.product_reviews for delete
to authenticated
using (private.is_admin());

-- CUSTOMERS (Owner read/update own; Admin read/update all)
create policy "customers_select_own_or_admin"
on public.customers for select
to authenticated
using (auth_user_id = (select auth.uid()) or private.is_admin());

create policy "customers_insert_own_or_admin"
on public.customers for insert
to authenticated
with check (auth_user_id = (select auth.uid()) or private.is_admin());

create policy "customers_update_own_or_admin"
on public.customers for update
to authenticated
using (auth_user_id = (select auth.uid()) or private.is_admin())
with check (auth_user_id = (select auth.uid()) or private.is_admin());

-- CART ITEMS (Owner CRUD)
create policy "cart_select_own"
on public.cart_items for select
to authenticated
using (
  customer_id in (
    select id from public.customers where auth_user_id = (select auth.uid())
  )
);

create policy "cart_insert_own"
on public.cart_items for insert
to authenticated
with check (
  customer_id in (
    select id from public.customers where auth_user_id = (select auth.uid())
  )
);

create policy "cart_update_own"
on public.cart_items for update
to authenticated
using (
  customer_id in (
    select id from public.customers where auth_user_id = (select auth.uid())
  )
)
with check (
  customer_id in (
    select id from public.customers where auth_user_id = (select auth.uid())
  )
);

create policy "cart_delete_own"
on public.cart_items for delete
to authenticated
using (
  customer_id in (
    select id from public.customers where auth_user_id = (select auth.uid())
  )
);

-- ORDERS (Owner read; Admin read/update)
create policy "orders_select_own_or_admin"
on public.orders for select
to authenticated
using (
  private.is_admin()
  or customer_id in (
    select id from public.customers where auth_user_id = (select auth.uid())
  )
);

create policy "orders_admin_update"
on public.orders for update
to authenticated
using (private.is_admin())
with check (private.is_admin());

-- ORDER ITEMS (Owner read via order; Admin read)
create policy "order_items_select_own_or_admin"
on public.order_items for select
to authenticated
using (
  private.is_admin()
  or order_id in (
    select o.id
    from public.orders o
    join public.customers c on c.id = o.customer_id
    where c.auth_user_id = (select auth.uid())
  )
);

-- TRANSACTIONS (Owner read; Admin read/update)
create policy "transactions_select_own_or_admin"
on public.transactions for select
to authenticated
using (
  private.is_admin()
  or customer_id in (
    select id from public.customers where auth_user_id = (select auth.uid())
  )
);

create policy "transactions_admin_update"
on public.transactions for update
to authenticated
using (private.is_admin())
with check (private.is_admin());

-- ADMIN SETTINGS (Admin read/update only)
create policy "admin_settings_admin_select"
on public.admin_settings for select
to authenticated
using (private.is_admin());

create policy "admin_settings_admin_update"
on public.admin_settings for update
to authenticated
using (private.is_admin())
with check (private.is_admin());

-- ============================================================================
-- Data API Role Grants (RLS enforces row-level access)
-- ============================================================================
grant usage on schema public to anon, authenticated;

grant select on public.organizations to anon, authenticated;
grant insert, update on public.organizations to authenticated;

grant select on public.suppliers to anon, authenticated;
grant insert, update, delete on public.suppliers to authenticated;

grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;

grant select on public.product_reviews to anon, authenticated;
grant insert, delete on public.product_reviews to authenticated;

grant select, update on public.profiles to authenticated;
grant select, insert, update on public.customers to authenticated;
grant select, insert, update, delete on public.cart_items to authenticated;
grant select, update on public.orders to authenticated;
grant select on public.order_items to authenticated;
grant select, update on public.transactions to authenticated;
grant select, update on public.admin_settings to authenticated;

-- ============================================================================
-- Auth Onboarding Trigger: Auto-create Profile & Customer Row
-- ============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
  v_phone text;
  v_address text;
  v_fav_org text;
begin
  insert into public.profiles (id, role)
  values (
    new.id,
    case when lower(new.email) = 'alan.lumabang@velotech.com' then 'admin' else 'customer' end
  )
  on conflict (id) do nothing;

  v_name := coalesce(nullif(trim(new.raw_user_meta_data ->> 'name'), ''), split_part(new.email, '@', 1));
  v_phone := coalesce(trim(new.raw_user_meta_data ->> 'phone'), '');
  v_address := coalesce(trim(new.raw_user_meta_data ->> 'address'), '');
  v_fav_org := coalesce(nullif(trim(new.raw_user_meta_data ->> 'favorite_organization'), ''), 'mountain-bikes');

  if v_fav_org not in ('mountain-bikes', 'bmx-bikes', 'bike-parts', 'cycling-accessories') then
    v_fav_org := 'mountain-bikes';
  end if;

  -- Link existing seeded customer by email if present, otherwise insert new row
  update public.customers
  set auth_user_id = new.id
  where lower(email) = lower(new.email)
    and auth_user_id is null;

  if not found then
    insert into public.customers (
      auth_user_id,
      name,
      email,
      phone,
      address,
      favorite_organization
    )
    values (
      new.id,
      v_name,
      new.email,
      v_phone,
      v_address,
      v_fav_org
    )
    on conflict (email) do update
      set auth_user_id = excluded.auth_user_id;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ============================================================================
-- Atomic Checkout & Inventory RPCs
-- ============================================================================
create or replace function public.place_order(
  p_customer_name text,
  p_customer_email text,
  p_customer_phone text,
  p_delivery_address text,
  p_payment_method text
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid;
  v_customer_id uuid;
  v_subtotal numeric(12,2) := 0;
  v_shipping_fee numeric(12,2);
  v_total numeric(12,2);
  v_order_id text;
  v_txn_id text;
  v_payment_status text;
  v_order_status text;
  v_txn_status text;
  v_orgs text[];
  v_first_name text;
  v_item_count integer := 0;
  v_total_qty integer := 0;
  v_summary text;
  rec record;
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'Authentication required to place an order.';
  end if;

  if p_payment_method not in ('GCash / E-Wallet', 'Cash on Delivery') then
    raise exception 'Unsupported payment method: %', p_payment_method;
  end if;

  select id into v_customer_id
  from public.customers
  where auth_user_id = v_uid
  limit 1;

  if v_customer_id is null then
    raise exception 'Customer profile not found for current user.';
  end if;

  -- Validate cart and lock product rows
  for rec in
    select
      ci.product_id,
      ci.quantity,
      ci.selected_size,
      ci.selected_color,
      p.name,
      p.sku,
      p.organization,
      p.category,
      p.image,
      p.price,
      p.stock,
      p.status
    from public.cart_items ci
    join public.products p on p.id = ci.product_id
    where ci.customer_id = v_customer_id
    order by ci.created_at asc
    for update of p
  loop
    if rec.status <> 'Active' then
      raise exception 'Product "%" is currently inactive.', rec.name;
    end if;
    if rec.stock < rec.quantity then
      raise exception 'Insufficient stock for "%" (available: %, requested: %).', rec.name, rec.stock, rec.quantity;
    end if;

    v_subtotal := v_subtotal + (rec.price * rec.quantity);
    v_total_qty := v_total_qty + rec.quantity;
    v_item_count := v_item_count + 1;
    if v_first_name is null then
      v_first_name := rec.name;
    end if;
  end loop;

  if v_item_count = 0 then
    raise exception 'Cannot place order with an empty cart.';
  end if;

  v_shipping_fee := case when v_subtotal >= 15000 then 0 else 250 end;
  v_total := v_subtotal + v_shipping_fee;
  v_order_id := 'ORD-' || to_char(now(), 'YYYY') || '-' || lpad((floor(random() * 900000 + 100000))::text, 6, '0');
  v_txn_id := 'TXN-' || lpad((floor(random() * 900000 + 100000))::text, 6, '0');

  if p_payment_method = 'Cash on Delivery' then
    v_payment_status := 'Pending';
    v_order_status := 'Pending';
    v_txn_status := 'Pending';
  else
    v_payment_status := 'Paid';
    v_order_status := 'Processing';
    v_txn_status := 'Completed';
  end if;

  select array_agg(distinct p.organization)
  into v_orgs
  from public.cart_items ci
  join public.products p on p.id = ci.product_id
  where ci.customer_id = v_customer_id;

  v_summary := case
    when v_item_count = 1 then v_first_name
    else v_first_name || ' (+' || (v_item_count - 1)::text || ' more)'
  end;

  insert into public.orders (
    id, customer_id, customer_name, customer_email, customer_phone,
    delivery_address, subtotal, shipping_fee, total,
    payment_method, payment_status, order_status, order_date
  ) values (
    v_order_id, v_customer_id, p_customer_name, p_customer_email, p_customer_phone,
    p_delivery_address, v_subtotal, v_shipping_fee, v_total,
    p_payment_method, v_payment_status, v_order_status, current_date
  );

  insert into public.order_items (
    order_id, product_id, product_name, sku, organization,
    category, image, quantity, unit_price, selected_size, selected_color
  )
  select
    v_order_id, p.id, p.name, p.sku, p.organization,
    p.category, p.image, ci.quantity, p.price, ci.selected_size, ci.selected_color
  from public.cart_items ci
  join public.products p on p.id = ci.product_id
  where ci.customer_id = v_customer_id;

  insert into public.transactions (
    id, order_id, customer_id, customer_name, organizations,
    product_summary, total_quantity, amount, payment_method, txn_date, status
  ) values (
    v_txn_id, v_order_id, v_customer_id, p_customer_name, coalesce(v_orgs, '{}'),
    v_summary, v_total_qty, v_total, p_payment_method, current_date, v_txn_status
  );

  -- Deduct inventory & increment sold_quantity
  update public.products p
  set
    stock = p.stock - agg.qty,
    sold_quantity = p.sold_quantity + agg.qty
  from (
    select product_id, sum(quantity)::integer as qty
    from public.cart_items
    where customer_id = v_customer_id
    group by product_id
  ) agg
  where p.id = agg.product_id;

  -- Update customer profile & totals
  update public.customers
  set
    name = p_customer_name,
    email = p_customer_email,
    phone = p_customer_phone,
    address = p_delivery_address,
    total_orders = total_orders + 1,
    total_purchases = total_purchases + v_total
  where id = v_customer_id;

  delete from public.cart_items where customer_id = v_customer_id;

  return v_order_id;
end;
$$;

revoke all on function public.place_order(text, text, text, text, text) from public;
grant execute on function public.place_order(text, text, text, text, text) to authenticated;

create or replace function public.restock_product(
  p_product_id text,
  p_amount integer
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_new_stock integer;
begin
  if not private.is_admin() then
    raise exception 'Admin privileges required to restock products.';
  end if;

  if p_amount is null or p_amount <= 0 then
    raise exception 'Restock amount must be greater than zero.';
  end if;

  update public.products
  set stock = stock + p_amount
  where id = p_product_id
  returning stock into v_new_stock;

  if v_new_stock is null then
    raise exception 'Product % not found.', p_product_id;
  end if;

  return v_new_stock;
end;
$$;

revoke all on function public.restock_product(text, integer) from public;
grant execute on function public.restock_product(text, integer) to authenticated;

-- ============================================================================
-- Storage Bucket for Customer Profile Avatars
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

create policy "avatars_public_read"
on storage.objects for select
to anon, authenticated
using (bucket_id = 'avatars');

create policy "avatars_owner_insert"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "avatars_owner_update"
on storage.objects for update
to authenticated
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
)
with check (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

create policy "avatars_owner_delete"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'avatars'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);
