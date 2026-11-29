-- =====================================================================
-- Wetravels · MIGRATION 005 · Hajj as a package category (already applied to the live project)
-- Hajj packages are enquiry-only, like visa assistance: no online reservation.
-- Idempotent. Run AFTER 004.
-- =====================================================================
alter table public.packages drop constraint if exists packages_category_check;
alter table public.packages add constraint packages_category_check check (category in ('standard','premium','vvip','visa_assistance','hajj'));

do $$
declare d text;
begin
  select pg_get_functiondef('public.create_booking(jsonb)'::regprocedure) into d;
  d := replace(d, $q$pk.category = 'visa_assistance'$q$, $q$pk.category in ('visa_assistance','hajj')$q$);
  execute d;

  select pg_get_functiondef('public.search_packages(text,text,integer)'::regprocedure) into d;
  d := replace(d, $q$pk.category = 'visa_assistance'$q$, $q$pk.category in ('visa_assistance','hajj')$q$);
  execute d;
end $$;

insert into public.packages (name, slug, category, summary, status, price_approved, sort_order)
select v.name, v.slug, 'hajj', v.summary, 'published', false, v.sort_order
from (values
  ('Hajj Programme - Standard', 'hajj-standard', 'A well organised Hajj programme with clear guidance and arrangements. Register your interest and our team will contact you.', 50),
  ('Hajj Programme - Comfort',  'hajj-comfort',  'A Hajj programme with added comfort and dedicated assistance. Register your interest and our team will contact you.', 60)
) as v(name, slug, summary, sort_order)
where not exists (select 1 from public.packages p where p.slug = v.slug);
