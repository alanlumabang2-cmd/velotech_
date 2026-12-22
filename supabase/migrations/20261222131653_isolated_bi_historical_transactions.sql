-- Read-only synthetic analytics; never insert into operational tables.
create table if not exists public.bi_historical_transactions (
 id text primary key,
 transaction_date date not null check (transaction_date between '2022-01-01' and '2026-12-31'),
 organization text not null,
 customer_label text not null,
 product_label text not null,
 amount numeric(14,2) not null check (amount >= 0),
 payment_method text not null,
 status text not null check (status in ('Completed','Cancelled')),
 dataset_source text not null default 'synthetic_demo' check (dataset_source='synthetic_demo')
);
alter table public.bi_historical_transactions enable row level security;
revoke all on public.bi_historical_transactions from public, anon, authenticated;
grant select on public.bi_historical_transactions to authenticated;
create policy bi_historical_transactions_admin_select on public.bi_historical_transactions
 for select to authenticated using ((select private.is_admin()));
create index if not exists bi_historical_transactions_date_id_idx on public.bi_historical_transactions(transaction_date,id);
comment on table public.bi_historical_transactions is 'Synthetic demonstration transactions only. Completed amounts reconcile to bi_historical_sales; never combine the two datasets.';
with groups as (
 select month_start, organization, round(revenue*100)::bigint as cents,
 row_number() over(order by month_start,organization) as g
 from public.bi_historical_sales where dataset_source='synthetic_demo'
 and month_start between '2022-01-01' and '2026-12-31'
), candidates as (
 select groups.*, n, (g % 2=0 and n=10) as cancelled,
 (50 + mod(abs(hashtextextended(g::text || ':' || n::text, 42)::numeric),101))::bigint as weight
 from groups cross join generate_series(1,10) n
), allocations as (
 select *, sum(weight) filter(where not cancelled) over(partition by g) as total_weight
 from candidates
), amounts as (
 select *, floor(cents*weight/total_weight)::bigint as base
 from allocations
)
insert into public.bi_historical_transactions(id,transaction_date,organization,customer_label,product_label,amount,payment_method,status)
select 'DEMO-'||lpad(g::text,3,'0')||'-'||lpad(n::text,2,'0'),
 month_start + ((g*17+n*7)%22)::int, organization,
 'Demo customer '||lpad(((g*13+n*11)%350+1)::text,3,'0'),
 'Demo '||replace(organization,'-',' ')||' / Model '||chr(65+((g+n)%4)::int),
 (case when cancelled then base when n=1 then base+cents-sum(base) filter(where not cancelled) over(partition by g) else base end)/100.0,
 (array['GCash','PayMaya','Cash On Delivery','Go-Tyme'])[1+((g+n*3)%4)::int],
 case when cancelled then 'Cancelled' else 'Completed' end
from amounts on conflict(id) do nothing;
