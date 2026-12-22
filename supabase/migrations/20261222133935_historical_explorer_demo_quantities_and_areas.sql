-- Additional fictional attributes for historical analysis only.
alter table public.bi_historical_transactions
  add column if not exists quantity integer,
  add column if not exists demo_area text;
with completed as (
  select t.id, s.units_sold, t.amount,
    count(*) over(partition by t.organization,date_trunc('month',t.transaction_date)) as n,
    sum(t.amount) over(partition by t.organization,date_trunc('month',t.transaction_date)) as month_revenue,
    row_number() over(partition by t.organization,date_trunc('month',t.transaction_date) order by t.id) as rn,
    t.organization, date_trunc('month',t.transaction_date) as month_start
  from public.bi_historical_transactions t
  join public.bi_historical_sales s on s.organization=t.organization and s.month_start=date_trunc('month',t.transaction_date)::date
  where t.status='Completed' and s.dataset_source='synthetic_demo'
), allocation as (
  select *, 1 + floor((units_sold-n)*amount/nullif(month_revenue,0))::integer as base
  from completed
), final as (
  select id, (base + case when rn=1 then units_sold-sum(base) over(partition by organization,month_start) else 0 end)::integer as units
  from allocation
)
update public.bi_historical_transactions t set quantity=final.units from final where t.id=final.id;
update public.bi_historical_transactions
set quantity=1+mod(right(id,2)::integer+right(customer_code,3)::integer,5)
where status='Cancelled';
update public.bi_historical_transactions
set demo_area=(array['Negros Occidental','Iloilo','Cebu','Metro Manila','Laguna','Cavite','Bohol','Davao del Sur','Negros Oriental','Aklan','Capiz','Leyte'])[1+mod(right(customer_code,3)::integer*7,12)];
alter table public.bi_historical_transactions alter column quantity set not null, alter column demo_area set not null;
alter table public.bi_historical_transactions add constraint bi_historical_transactions_quantity_positive check (quantity>0);
comment on column public.bi_historical_transactions.quantity is 'Synthetic quantity; completed monthly organization totals reconcile to bi_historical_sales.units_sold.';
comment on column public.bi_historical_transactions.demo_area is 'Fictional province or area, not a verified customer address.';
