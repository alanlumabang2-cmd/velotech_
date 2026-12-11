-- Five-year synthetic BI history for reporting and academic demonstration.
-- This dataset is separate from live orders and must not be treated as actual sales.

create table if not exists public.bi_historical_sales (
  month_start date not null,
  organization text not null references public.organizations(id) on update cascade on delete restrict,
  revenue numeric(14,2) not null check (revenue >= 0),
  units_sold integer not null check (units_sold >= 0),
  order_count integer not null check (order_count >= 0),
  target_revenue numeric(14,2) not null check (target_revenue >= 0),
  dataset_source text not null default 'synthetic_demo' check (dataset_source in ('synthetic_demo')),
  created_at timestamptz not null default now(),
  primary key (month_start, organization)
);

alter table public.bi_historical_sales enable row level security;

drop policy if exists "bi_historical_sales_admin_select" on public.bi_historical_sales;
create policy "bi_historical_sales_admin_select"
  on public.bi_historical_sales for select to authenticated
  using (private.is_admin());

grant select on public.bi_historical_sales to authenticated;
create index if not exists idx_bi_historical_sales_org_month
  on public.bi_historical_sales (organization, month_start);

insert into public.bi_historical_sales
  (month_start, organization, revenue, units_sold, order_count, target_revenue, dataset_source)
with months as (
  select generate_series(date '2022-01-01', date '2026-12-01', interval '1 month')::date as month_start
),
orgs as (
  select * from (values
    ('mountain-bikes'::text, 1120000::numeric, 18500::numeric, 1.00::numeric),
    ('bmx-bikes'::text, 510000::numeric, 11200::numeric, 0.96::numeric),
    ('bike-parts'::text, 690000::numeric, 2350::numeric, 1.08::numeric),
    ('cycling-accessories'::text, 365000::numeric, 1250::numeric, 1.04::numeric)
  ) as o(organization, base_revenue, average_unit_price, growth_factor)
),
calculated as (
  select m.month_start, o.organization,
    (o.base_revenue
      * power(1.105::numeric, ((extract(year from m.month_start)::int - 2022) * 12 + extract(month from m.month_start)::int - 1)::numeric / 12)
      * case extract(month from m.month_start)::int
          when 1 then 0.82 when 2 then 0.86 when 3 then 0.94
          when 4 then 0.98 when 5 then 1.02 when 6 then 0.97
          when 7 then 1.00 when 8 then 1.03 when 9 then 1.05
          when 10 then 1.12 when 11 then 1.20 when 12 then 1.34
        end
      * o.growth_factor
      * (1 + sin((extract(month from m.month_start)::numeric * 0.9)
          + (extract(year from m.month_start)::numeric * 0.37)) * 0.055))::numeric as revenue,
    o.average_unit_price
  from months m cross join orgs o
)
select month_start, organization,
  round(revenue, 2),
  greatest(0, round(revenue / average_unit_price)::int),
  greatest(0, round(revenue / (average_unit_price * 3.2))::int),
  round(revenue * 1.08, 2),
  'synthetic_demo'
from calculated
on conflict (month_start, organization) do update set
  revenue = excluded.revenue,
  units_sold = excluded.units_sold,
  order_count = excluded.order_count,
  target_revenue = excluded.target_revenue,
  dataset_source = excluded.dataset_source;
