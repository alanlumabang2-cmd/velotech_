-- Add the four supported VeloTech checkout payment methods.
-- Keep legacy labels valid so existing customer/order/transaction records remain readable.
alter table public.customers
  drop constraint if exists customers_preferred_payment_check;
alter table public.customers
  add constraint customers_preferred_payment_check
  check (preferred_payment is null or preferred_payment in (
    'GCash', 'PayMaya', 'Cash On Delivery', 'Go-Tyme',
    'GCash / E-Wallet', 'Cash on Delivery'
  ));

alter table public.orders
  drop constraint if exists orders_payment_method_check;
alter table public.orders
  add constraint orders_payment_method_check
  check (payment_method in (
    'GCash', 'PayMaya', 'Cash On Delivery', 'Go-Tyme',
    'GCash / E-Wallet', 'Cash on Delivery'
  ));

alter table public.transactions
  drop constraint if exists transactions_payment_method_check;
alter table public.transactions
  add constraint transactions_payment_method_check
  check (payment_method in (
    'GCash', 'PayMaya', 'Cash On Delivery', 'Go-Tyme',
    'GCash / E-Wallet', 'Cash on Delivery'
  ));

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

  if p_payment_method not in ('GCash', 'PayMaya', 'Cash On Delivery', 'Go-Tyme', 'GCash / E-Wallet', 'Cash on Delivery') then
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

  if p_payment_method in ('Cash On Delivery', 'Cash on Delivery') then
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
