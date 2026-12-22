-- Assign stable fictional display names only to the isolated mock dataset.
alter table public.bi_historical_transactions add column if not exists customer_code text;
with names as (
  select 'Demo customer ' || lpad(n::text,3,'0') as old_label,
         'MOCK-CUST-' || lpad(n::text,3,'0') as code,
         (array['Aldrin','Amara','Bianca','Caleb','Celina','Darius','Elara','Enzo','Faye','Gavin','Hana','Iñigo','Isla','Janelle','Kairo','Liana','Lucas','Mika','Nico','Opal','Paolo','Rhea','Santino','Tala','Zia'])[1+((n-1)*137%350)%25] || ' ' ||
         (array['Abella','Agustin','Alonzo','Bautista','Cabrera','Delos Reyes','Enriquez','Fernandez','Guevarra','Lazaro','Manalo','Navarro','Pascual','Villanueva'])[1+((n-1)*137%350)/25] as full_name
  from generate_series(1,350) n
)
update public.bi_historical_transactions t
set customer_code=names.code, customer_label=names.full_name
from names where t.customer_label=names.old_label and t.customer_code is null;
alter table public.bi_historical_transactions alter column customer_code set not null;
comment on column public.bi_historical_transactions.customer_code is 'Stable fictional customer code; not an authentication account or operational customer ID.';
