-- =====================================================================
-- Wetravels · MIGRATION 004 · starter Umrah packages (editable by admin)
-- Idempotent: inserts a package only if its slug does not exist yet.
-- No prices are set. Prices stay hidden until approved in the admin panel.
-- Run in the Supabase SQL editor AFTER 002 and 003.
-- =====================================================================
insert into public.packages (name, slug, category, summary, status, price_approved, sort_order)
select v.name, v.slug, v.category, v.summary, 'published', false, v.sort_order
from (values
  ('Umrah Package - Standard',  'umrah-standard',  'standard',        'A well organised Umrah programme with clear arrangements from departure to return.', 10),
  ('Umrah Package - Premium',   'umrah-premium',   'premium',         'An Umrah programme with added comfort, closer accommodation and dedicated assistance.', 20),
  ('Umrah Package - VVIP',      'umrah-vvip',      'vvip',            'Our most personal Umrah arrangement, planned around your needs and preferences.', 30),
  ('Umrah Visa Assistance',     'umrah-visa',      'visa_assistance', 'Fast, dependable Umrah visa assistance, guided step by step.', 40)
) as v(name, slug, category, summary, sort_order)
where not exists (select 1 from public.packages p where p.slug = v.slug);
