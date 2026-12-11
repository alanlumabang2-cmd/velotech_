-- Customer order cancellation notifications and per-size/color inventory.
alter table public.products
  add column if not exists variant_stock jsonb not null default '{}'::jsonb;

-- Split legacy aggregate stock across configured variants as an initial editable allocation.
with combos as (
  select p.id, p.stock, s.size, c.color,
    row_number() over (partition by p.id order by s.size, c.color) as rn,
    count(*) over (partition by p.id) as combo_count
  from public.products p
  cross join lateral unnest(case when cardinality(p.sizes) > 0 then p.sizes else array['Standard']::text[] end) as s(size)
  cross join lateral unnest(case when cardinality(p.colors) > 0 then p.colors else array['Default']::text[] end) as c(color)
  where p.variant_stock = '{}'::jsonb
), grouped as (
  select id, jsonb_object_agg(
    size || '::' || color,
    to_jsonb((stock / combo_count) + case when rn <= mod(stock, combo_count) then 1 else 0 end)
  ) as variant_stock
  from combos group by id
)
update public.products p set variant_stock = grouped.variant_stock
from grouped where p.id = grouped.id;

create table if not exists public.admin_notifications (
  id uuid primary key default gen_random_uuid(),
  type text not null default 'order_cancellation',
  title text not null,
  message text not null,
  order_id text references public.orders(id) on delete cascade,
  customer_id uuid references public.customers(id) on delete set null,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.admin_notifications enable row level security;
drop policy if exists "admin_notifications_admin_select" on public.admin_notifications;
create policy "admin_notifications_admin_select" on public.admin_notifications
  for select to authenticated using (private.is_admin());
drop policy if exists "admin_notifications_admin_update" on public.admin_notifications;
create policy "admin_notifications_admin_update" on public.admin_notifications
  for update to authenticated using (private.is_admin()) with check (private.is_admin());
grant select, update on public.admin_notifications to authenticated;
create index if not exists idx_admin_notifications_created_at on public.admin_notifications (created_at desc);
create index if not exists idx_admin_notifications_customer_id on public.admin_notifications (customer_id);

create or replace function public.place_order(
  p_customer_name text, p_customer_email text, p_customer_phone text,
  p_delivery_address text, p_payment_method text
)
returns text language plpgsql security definer set search_path = ''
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
  v_variant_key text;
  v_available integer;
begin
  v_uid := auth.uid();
  if v_uid is null then raise exception 'Authentication required to place an order.'; end if;
  if p_payment_method not in ('GCash', 'PayMaya', 'Cash On Delivery', 'Go-Tyme', 'GCash / E-Wallet', 'Cash on Delivery') then
    raise exception 'Unsupported payment method: %', p_payment_method;
  end if;
  select id into v_customer_id from public.customers where auth_user_id = v_uid limit 1;
  if v_customer_id is null then raise exception 'Customer profile not found for current user.'; end if;

  for rec in
    select ci.product_id, ci.quantity, ci.selected_size, ci.selected_color,
      p.name, p.sku, p.organization, p.category, p.image, p.price, p.stock,
      p.variant_stock, p.status
    from public.cart_items ci join public.products p on p.id = ci.product_id
    where ci.customer_id = v_customer_id order by ci.created_at asc for update of p
  loop
    if rec.status <> 'Active' then raise exception 'Product "%" is currently inactive.', rec.name; end if;
    v_variant_key := rec.selected_size || '::' || rec.selected_color;
    if rec.variant_stock ? v_variant_key then
      v_available := (rec.variant_stock ->> v_variant_key)::integer;
    else
      v_available := rec.stock;
    end if;
    if v_available < rec.quantity then
      raise exception 'Insufficient stock for "%" (size %, color %; available: %, requested: %).',
        rec.name, rec.selected_size, rec.selected_color, v_available, rec.quantity;
    end if;
    v_subtotal := v_subtotal + (rec.price * rec.quantity);
    v_total_qty := v_total_qty + rec.quantity;
    v_item_count := v_item_count + 1;
    if v_first_name is null then v_first_name := rec.name; end if;
  end loop;

  if v_item_count = 0 then raise exception 'Cannot place order with an empty cart.'; end if;
  v_shipping_fee := case when v_subtotal >= 15000 then 0 else 250 end;
  v_total := v_subtotal + v_shipping_fee;
  v_order_id := 'ORD-' || to_char(now(), 'YYYY') || '-' || lpad((floor(random() * 900000 + 100000))::text, 6, '0');
  v_txn_id := 'TXN-' || lpad((floor(random() * 900000 + 100000))::text, 6, '0');
  if p_payment_method in ('Cash On Delivery', 'Cash on Delivery') then
    v_payment_status := 'Pending'; v_order_status := 'Pending'; v_txn_status := 'Pending';
  else
    v_payment_status := 'Paid'; v_order_status := 'Processing'; v_txn_status := 'Completed';
  end if;

  select array_agg(distinct p.organization) into v_orgs
  from public.cart_items ci join public.products p on p.id = ci.product_id
  where ci.customer_id = v_customer_id;
  v_summary := case when v_item_count = 1 then v_first_name
    else v_first_name || ' (+' || (v_item_count - 1)::text || ' more)' end;

  insert into public.orders (
    id, customer_id, customer_name, customer_email, customer_phone,
    delivery_address, subtotal, shipping_fee, total, payment_method,
    payment_status, order_status, order_date
  ) values (
    v_order_id, v_customer_id, p_customer_name, p_customer_email, p_customer_phone,
    p_delivery_address, v_subtotal, v_shipping_fee, v_total, p_payment_method,
    v_payment_status, v_order_status, current_date
  );

  insert into public.order_items (
    order_id, product_id, product_name, sku, organization, category,
    image, quantity, unit_price, selected_size, selected_color
  )
  select v_order_id, p.id, p.name, p.sku, p.organization, p.category,
    p.image, ci.quantity, p.price, ci.selected_size, ci.selected_color
  from public.cart_items ci join public.products p on p.id = ci.product_id
  where ci.customer_id = v_customer_id;

  insert into public.transactions (
    id, order_id, customer_id, customer_name, organizations,
    product_summary, total_quantity, amount, payment_method, txn_date, status
  ) values (
    v_txn_id, v_order_id, v_customer_id, p_customer_name, coalesce(v_orgs, '{}'),
    v_summary, v_total_qty, v_total, p_payment_method, current_date, v_txn_status
  );

  for rec in
    select product_id, selected_size, selected_color, sum(quantity)::integer as qty
    from public.cart_items where customer_id = v_customer_id
    group by product_id, selected_size, selected_color
  loop
    v_variant_key := rec.selected_size || '::' || rec.selected_color;
    update public.products p set
      stock = greatest(0, p.stock - rec.qty),
      sold_quantity = p.sold_quantity + rec.qty,
      variant_stock = case when p.variant_stock ? v_variant_key
        then jsonb_set(p.variant_stock, array[v_variant_key],
          to_jsonb(greatest(0, (p.variant_stock ->> v_variant_key)::integer - rec.qty)), true)
        else p.variant_stock end
    where p.id = rec.product_id;
  end loop;

  update public.customers set
    name = p_customer_name, email = p_customer_email, phone = p_customer_phone,
    address = p_delivery_address, total_orders = total_orders + 1,
    total_purchases = total_purchases + v_total
  where id = v_customer_id;
  delete from public.cart_items where customer_id = v_customer_id;
  return v_order_id;
end;
$$;
revoke all on function public.place_order(text, text, text, text, text) from public;
grant execute on function public.place_order(text, text, text, text, text) to authenticated;

create or replace function public.cancel_customer_order(p_order_id text)
returns void language plpgsql security definer set search_path = ''
as $$
declare
  v_uid uuid;
  v_customer_id uuid;
  v_order public.orders%rowtype;
  rec record;
  v_variant_key text;
begin
  v_uid := auth.uid();
  if v_uid is null then raise exception 'Authentication required.'; end if;
  select id into v_customer_id from public.customers where auth_user_id = v_uid limit 1;
  if v_customer_id is null then raise exception 'Customer profile not found.'; end if;
  select * into v_order from public.orders
  where id = p_order_id and customer_id = v_customer_id for update;
  if not found then raise exception 'Order not found for this customer.'; end if;
  if v_order.order_status not in ('Pending', 'Processing') then
    raise exception 'This order can no longer be cancelled. Please contact the store for assistance.';
  end if;
  update public.orders set order_status = 'Cancelled' where id = p_order_id;

  for rec in
    select product_id, selected_size, selected_color, sum(quantity)::integer as qty
    from public.order_items where order_id = p_order_id
    group by product_id, selected_size, selected_color
  loop
    v_variant_key := rec.selected_size || '::' || rec.selected_color;
    update public.products p set
      stock = p.stock + rec.qty,
      variant_stock = case when p.variant_stock ? v_variant_key
        then jsonb_set(p.variant_stock, array[v_variant_key],
          to_jsonb((p.variant_stock ->> v_variant_key)::integer + rec.qty), true)
        else p.variant_stock end
    where p.id = rec.product_id;
  end loop;

  insert into public.admin_notifications(type, title, message, order_id, customer_id)
  values ('order_cancellation', 'Customer cancellation request',
    v_order.customer_name || ' cancelled order ' || p_order_id || '. Review the order details.',
    p_order_id, v_customer_id);
end;
$$;
revoke all on function public.cancel_customer_order(text) from public;
grant execute on function public.cancel_customer_order(text) to authenticated;

create or replace function public.restock_product(
  p_product_id text, p_amount integer, p_size text default null, p_color text default null
)
returns integer language plpgsql security definer set search_path = ''
as $$
declare
  v_new_stock integer;
  v_key text;
begin
  if not private.is_admin() then raise exception 'Admin privileges required to restock products.'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'Restock amount must be greater than zero.'; end if;
  if p_size is not null and p_color is not null then
    v_key := p_size || '::' || p_color;
    update public.products set stock = stock + p_amount,
      variant_stock = jsonb_set(variant_stock, array[v_key],
        to_jsonb(coalesce((variant_stock ->> v_key)::integer, 0) + p_amount), true)
    where id = p_product_id returning stock into v_new_stock;
  else
    update public.products set stock = stock + p_amount
    where id = p_product_id returning stock into v_new_stock;
  end if;
  if v_new_stock is null then raise exception 'Product % not found.', p_product_id; end if;
  return v_new_stock;
end;
$$;
revoke all on function public.restock_product(text, integer, text, text) from public;
grant execute on function public.restock_product(text, integer, text, text) to authenticated;
drop function if exists public.restock_product(text, integer);
