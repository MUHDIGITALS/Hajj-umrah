-- =====================================================================
-- Wetravels admin platform · MIGRATION 002 · schema, policies, seeds
-- Additive and non-destructive: no table is dropped, no row is deleted.
-- Safe to re-run (idempotent). Run in the Supabase SQL editor BEFORE 003.
-- Existing structures this extends are documented in docs/ADMIN_AUDIT.md
-- =====================================================================

-- 1. Permissions --------------------------------------------------------
with g(role, perms) as (values
 ('super_admin',     array['pilgrims.view','pilgrims.manage','pilgrims.sensitive','visas.view','visas.manage','refunds.view','refunds.manage','refunds.approve','followups.manage','communications.manage','notifications.view','settings.view','settings.manage','legal.approve']),
 ('administrator',   array['pilgrims.view','pilgrims.manage','pilgrims.sensitive','visas.view','visas.manage','refunds.view','refunds.manage','refunds.approve','followups.manage','communications.manage','notifications.view','settings.view','settings.manage','legal.approve']),
 ('booking_manager', array['pilgrims.view','pilgrims.manage','pilgrims.sensitive','visas.view','visas.manage','followups.manage','communications.manage','notifications.view']),
 ('customer_support',array['pilgrims.view','visas.view','followups.manage','communications.manage','notifications.view']),
 ('finance',         array['refunds.view','refunds.manage','notifications.view']),
 ('content_manager', array['notifications.view']))
insert into public.role_permissions(role, permission) select g.role, unnest(g.perms) from g on conflict do nothing;

-- 2. Staff profile extras -----------------------------------------------
alter table public.staff_profiles add column if not exists phone text, add column if not exists job_title text;

-- 2b. Package: visa arrangement description
alter table public.packages add column if not exists visa_arrangement text;

-- 3. Enquiries -> CRM ---------------------------------------------------
alter table public.enquiries
  add column if not exists priority text not null default 'normal',
  add column if not exists follow_up_date date,
  add column if not exists archived boolean not null default false,
  add column if not exists converted_booking_id uuid references public.bookings(id) on delete set null;
alter table public.enquiries drop constraint if exists enquiries_priority_check;
alter table public.enquiries add constraint enquiries_priority_check check (priority in ('low','normal','high','urgent'));
alter table public.enquiries drop constraint if exists enquiries_status_check;
alter table public.enquiries add constraint enquiries_status_check check (status in
  ('new','contacted','in_progress','follow_up_required','interested','awaiting_season_details','awaiting_customer','converted','resolved','closed'));
create index if not exists enquiries_kind_status_idx on public.enquiries(kind, status, created_at desc);
create index if not exists enquiries_followup_idx on public.enquiries(follow_up_date) where follow_up_date is not null;
create index if not exists enquiries_email_idx on public.enquiries(lower(email));
create index if not exists bookings_email_idx on public.bookings(lower(email));
create index if not exists bookings_created_idx on public.bookings(created_at desc);
create index if not exists payments_booking_idx on public.payments(booking_id, status);

-- 4. Pilgrims = booking_travellers (extended) + protected passport table --
alter table public.booking_travellers
  add column if not exists phone text, add column if not exists email text, add column if not exists nationality text,
  add column if not exists travel_group text, add column if not exists special_assistance text,
  add column if not exists emergency_name text, add column if not exists emergency_phone text,
  add column if not exists doc_status text not null default 'not_started',
  add column if not exists staff_notes text, add column if not exists is_lead boolean not null default false,
  add column if not exists created_at timestamptz not null default now(),
  add column if not exists updated_at timestamptz not null default now();
alter table public.booking_travellers drop constraint if exists booking_travellers_doc_status_check;
alter table public.booking_travellers add constraint booking_travellers_doc_status_check check (doc_status in ('not_started','requested','received','verified','issue'));
create index if not exists travellers_booking_idx on public.booking_travellers(booking_id);
drop policy if exists trv_select on public.booking_travellers;
drop policy if exists trv_write on public.booking_travellers;
create policy trv_select on public.booking_travellers for select using (public.has_permission('bookings.view') or public.has_permission('pilgrims.view'));
create policy trv_write on public.booking_travellers for all
  using (public.has_permission('bookings.manage') or public.has_permission('pilgrims.manage'))
  with check (public.has_permission('bookings.manage') or public.has_permission('pilgrims.manage'));
drop trigger if exists travellers_updated on public.booking_travellers;
create trigger travellers_updated before update on public.booking_travellers for each row execute function public.set_updated_at();
drop trigger if exists audit_travellers on public.booking_travellers;
create trigger audit_travellers after insert or update or delete on public.booking_travellers for each row execute function public.audit_row();

create table if not exists public.traveller_passports (
  traveller_id uuid primary key references public.booking_travellers(id) on delete cascade,
  passport_number text, passport_expiry date, issuing_country text, date_of_birth date,
  updated_by uuid references auth.users(id), updated_at timestamptz not null default now());
alter table public.traveller_passports enable row level security;
comment on table public.traveller_passports is 'No RLS policies on purpose: only get_passport()/set_passport() touch it. They require pilgrims.sensitive and log access without copying values.';

-- 5. Visa applications --------------------------------------------------
create sequence if not exists public.visa_ref_seq;
create table if not exists public.visa_applications (
  id uuid primary key default gen_random_uuid(),
  reference text not null unique default ('WVA-' || to_char(now(),'YYMM') || '-' || lpad(nextval('public.visa_ref_seq')::text, 4, '0')),
  booking_id uuid references public.bookings(id) on delete set null,
  traveller_id uuid references public.booking_travellers(id) on delete set null,
  applicant_name text not null check (char_length(applicant_name) between 2 and 120),
  status text not null default 'not_started' check (status in ('not_started','documents_required','documents_received','under_review','submitted','processing','approved','rejected','completed')),
  submitted_at date,
  required_docs jsonb not null default '[]'::jsonb,
  docs_verified boolean not null default false,
  assigned_to uuid references public.staff_profiles(id) on delete set null,
  notes text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index if not exists visas_status_idx on public.visa_applications(status, updated_at desc);
create index if not exists visas_booking_idx on public.visa_applications(booking_id);
alter table public.visa_applications enable row level security;
drop policy if exists visa_select on public.visa_applications;
drop policy if exists visa_insert on public.visa_applications;
drop policy if exists visa_update on public.visa_applications;
create policy visa_select on public.visa_applications for select using (public.has_permission('visas.view'));
create policy visa_insert on public.visa_applications for insert with check (public.has_permission('visas.manage'));
create policy visa_update on public.visa_applications for update using (public.has_permission('visas.manage')) with check (public.has_permission('visas.manage'));
create or replace function public.stamp_creator() returns trigger language plpgsql set search_path = public as $$
begin new.created_by := auth.uid(); return new; end $$;
drop trigger if exists visa_creator on public.visa_applications;
create trigger visa_creator before insert on public.visa_applications for each row execute function public.stamp_creator();
drop trigger if exists visa_updated on public.visa_applications;
create trigger visa_updated before update on public.visa_applications for each row execute function public.set_updated_at();
drop trigger if exists audit_visas on public.visa_applications;
create trigger audit_visas after insert or update or delete on public.visa_applications for each row execute function public.audit_row();

-- 6. Refunds: records + approval workflow only. This system moves no money.
create table if not exists public.refunds (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id),
  payment_id uuid references public.payments(id) on delete set null,
  amount numeric not null check (amount > 0),
  reason text not null check (char_length(reason) between 3 and 1000),
  status text not null default 'requested' check (status in ('requested','under_review','approved','rejected','processed')),
  requested_by uuid references auth.users(id),
  decided_by uuid references auth.users(id), decided_at timestamptz, decision_note text,
  processed_at timestamptz, processed_reference text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index if not exists refunds_booking_idx on public.refunds(booking_id);
alter table public.refunds enable row level security;
drop policy if exists refund_select on public.refunds;
drop policy if exists refund_insert on public.refunds;
create policy refund_select on public.refunds for select using (public.has_permission('refunds.view'));
create policy refund_insert on public.refunds for insert with check (public.has_permission('refunds.manage') and status = 'requested' and requested_by = auth.uid());
create or replace function public.refund_validate() returns trigger language plpgsql set search_path = public as $$
declare paid numeric; other numeric;
begin
  select coalesce(sum(amount),0) into paid from public.payments where booking_id = new.booking_id and status = 'successful';
  select coalesce(sum(amount),0) into other from public.refunds where booking_id = new.booking_id and status in ('requested','under_review','approved','processed') and id <> new.id;
  if new.amount > paid - other then raise exception 'refund_exceeds_paid'; end if;
  return new;
end $$;
drop trigger if exists refund_check on public.refunds;
create trigger refund_check before insert on public.refunds for each row execute function public.refund_validate();
drop trigger if exists refund_updated on public.refunds;
create trigger refund_updated before update on public.refunds for each row execute function public.set_updated_at();
drop trigger if exists audit_refunds on public.refunds;
create trigger audit_refunds after insert or update or delete on public.refunds for each row execute function public.audit_row();

-- 7. Payments: manual verification fields -------------------------------
alter table public.payments add column if not exists verified_by uuid references auth.users(id), add column if not exists verified_at timestamptz, add column if not exists notes text;

-- 8. Communications (append-only) and follow-ups ------------------------
create table if not exists public.communications (
  id uuid primary key default gen_random_uuid(),
  entity text not null check (entity in ('booking','enquiry','visa','pilgrim')),
  entity_id uuid not null,
  channel text not null check (channel in ('phone','whatsapp','email','sms','in_person','other')),
  direction text not null default 'outbound' check (direction in ('inbound','outbound')),
  summary text not null check (char_length(summary) between 2 and 2000),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now());
create index if not exists comms_entity_idx on public.communications(entity, entity_id, created_at desc);
alter table public.communications enable row level security;
drop policy if exists comm_select on public.communications;
drop policy if exists comm_insert on public.communications;
create policy comm_select on public.communications for select using (public.has_permission('communications.manage') or public.has_permission('bookings.view') or public.has_permission('enquiries.manage'));
create policy comm_insert on public.communications for insert with check (public.has_permission('communications.manage') and created_by = auth.uid());
drop trigger if exists audit_comms on public.communications;
create trigger audit_comms after insert on public.communications for each row execute function public.audit_row();

create table if not exists public.followups (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 200),
  entity text check (entity in ('booking','enquiry','visa','pilgrim')),
  entity_id uuid,
  due_date date not null,
  priority text not null default 'normal' check (priority in ('low','normal','high','urgent')),
  status text not null default 'open' check (status in ('open','done','cancelled')),
  assigned_to uuid references public.staff_profiles(id) on delete set null,
  notes text, completed_at timestamptz,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index if not exists followups_due_idx on public.followups(status, due_date);
alter table public.followups enable row level security;
drop policy if exists fu_select on public.followups;
drop policy if exists fu_write on public.followups;
create policy fu_select on public.followups for select using (public.has_permission('followups.manage'));
create policy fu_write on public.followups for all using (public.has_permission('followups.manage')) with check (public.has_permission('followups.manage'));
drop trigger if exists fu_creator on public.followups;
create trigger fu_creator before insert on public.followups for each row execute function public.stamp_creator();
drop trigger if exists fu_updated on public.followups;
create trigger fu_updated before update on public.followups for each row execute function public.set_updated_at();
drop trigger if exists audit_followups on public.followups;
create trigger audit_followups after insert or update or delete on public.followups for each row execute function public.audit_row();

-- 9. Travel documents: status, versions, insurance, stronger passport protection
alter table public.documents add column if not exists status text not null default 'pending', add column if not exists version int not null default 1,
  add column if not exists replaces_id uuid references public.documents(id) on delete set null, add column if not exists note text;
alter table public.documents drop constraint if exists documents_status_check;
alter table public.documents add constraint documents_status_check check (status in ('pending','verified','rejected','expired'));
alter table public.documents drop constraint if exists documents_doc_type_check;
alter table public.documents add constraint documents_doc_type_check check (doc_type in ('passport','visa','ticket','hotel_voucher','insurance','receipt','other'));
drop policy if exists doc_select on public.documents;
create policy doc_select on public.documents for select using (public.has_permission('documents.view') and (doc_type <> 'passport' or public.has_permission('pilgrims.sensitive')));
drop policy if exists doc_update on public.documents;
create policy doc_update on public.documents for update using (public.has_permission('documents.manage')) with check (public.has_permission('documents.manage'));
-- Storage convention: {booking_id}/{doc_type}/{uuid}-{filename}. Passport objects need pilgrims.sensitive.
drop policy if exists docs_read on storage.objects;
create policy docs_read on storage.objects for select to authenticated
  using (bucket_id = 'travel-documents' and public.has_permission('documents.view') and (name not like '%/passport/%' or public.has_permission('pilgrims.sensitive')));
update storage.buckets set allowed_mime_types = array['application/pdf','image/jpeg','image/png','image/webp'], file_size_limit = 10485760 where id = 'travel-documents';
create index if not exists documents_booking_idx on public.documents(booking_id);

-- 10. Journal: SEO, scheduling, archive ---------------------------------
alter table public.articles add column if not exists seo_title text, add column if not exists meta_description text, add column if not exists scheduled_at timestamptz;
alter table public.articles drop constraint if exists articles_status_check;
alter table public.articles add constraint articles_status_check check (status in ('draft','in_review','scheduled','published','archived'));
-- Review rule is kept: nothing goes live (or scheduled) without passing through in_review.
create or replace function public.guard_article_publish() returns trigger language plpgsql set search_path = public as $$
begin
  if new.status in ('published','scheduled') then
    if tg_op = 'INSERT' or old.status not in ('in_review','scheduled','published') then raise exception 'article_must_be_reviewed_first'; end if;
    if new.status = 'scheduled' and new.scheduled_at is null then raise exception 'schedule_date_required'; end if;
    if old.status = 'in_review' then new.reviewed_by := auth.uid(); new.reviewed_at := now(); end if;
    if new.status = 'published' then
      new.published_at := coalesce(new.published_at, case when old.status = 'scheduled' then old.scheduled_at end, now());
    else
      new.published_at := null;
    end if;
  else
    new.published_at := null; new.reviewed_by := null; new.reviewed_at := null;
  end if;
  return new;
end $$;

-- 11. Gallery and testimonials: consent enforced in the database --------
alter table public.gallery_assets add column if not exists album text, add column if not exists category text, add column if not exists archived boolean not null default false;
-- (gallery already enforces consent via asset_approved_needs_consent)
drop policy if exists gal_public on public.gallery_assets;
create policy gal_public on public.gallery_assets for select using (approved and not archived);
alter table public.testimonials add column if not exists image_path text, add column if not exists image_consent boolean not null default false, add column if not exists status text not null default 'pending';
alter table public.testimonials drop constraint if exists testimonials_status_check;
alter table public.testimonials add constraint testimonials_status_check check (status in ('pending','approved','rejected','unpublished'));
alter table public.testimonials drop constraint if exists testimonials_approved_needs_consent;
alter table public.testimonials add constraint testimonials_approved_needs_consent check (not approved or consent_confirmed);
alter table public.testimonials drop constraint if exists testimonials_image_needs_consent;
alter table public.testimonials add constraint testimonials_image_needs_consent check (image_path is null or image_consent);
create or replace function public.testimonial_sync() returns trigger language plpgsql set search_path = public as $$
begin new.approved := (new.status = 'approved'); return new; end $$;
drop trigger if exists a_testimonial_sync on public.testimonials;
create trigger a_testimonial_sync before insert or update on public.testimonials for each row execute function public.testimonial_sync();

-- 12. CMS draft/publish --------------------------------------------------
alter table public.site_content add column if not exists draft_value jsonb, add column if not exists published_at timestamptz;
insert into public.site_content(key, value, status) values
 ('home_hero','{}','draft'),('home_promo','{}','draft'),('home_services','{"items":[]}','draft'),('home_featured','{"slugs":[]}','draft'),
 ('mission','{}','draft'),('vision','{}','draft'),('umrah_page','{}','draft'),('guide_page','{}','draft'),('nav','{}','draft'),('footer','{}','draft')
on conflict (key) do nothing;

-- 13. Settings and notification preferences ------------------------------
create table if not exists public.app_settings (key text primary key, value jsonb not null default '{}'::jsonb, updated_by uuid references auth.users(id), updated_at timestamptz not null default now());
alter table public.app_settings enable row level security;
drop policy if exists set_select on public.app_settings;
drop policy if exists set_write on public.app_settings;
create policy set_select on public.app_settings for select using (public.has_permission('settings.view'));
create policy set_write on public.app_settings for all using (public.has_permission('settings.manage')) with check (public.has_permission('settings.manage'));
drop trigger if exists settings_stamp on public.app_settings;
create trigger settings_stamp before insert or update on public.app_settings for each row execute function public.stamp_site_content();
drop trigger if exists audit_settings on public.app_settings;
create trigger audit_settings after insert or update or delete on public.app_settings for each row execute function public.audit_row();
insert into public.app_settings(key, value) values
 ('company_profile', '{"name":"Wetravels Nusuk Services Limited","tagline":"Making Sacred Journeys Easier","registration_number":"","website":""}'),
 ('booking_settings', '{"reference_prefix":"WNS","default_currency":"NGN","staff_notes":""}'),
 ('notification_settings', '{"email_provider":"none","from_address":"","whatsapp_provider":"none"}'),
 ('security_settings', '{"notes":""}')
on conflict (key) do nothing;
create table if not exists public.notification_preferences (staff_id uuid primary key references auth.users(id) on delete cascade, email_enabled boolean not null default false, muted_types text[] not null default '{}', updated_at timestamptz not null default now());
alter table public.notification_preferences enable row level security;
drop policy if exists np_own on public.notification_preferences;
create policy np_own on public.notification_preferences for all using (staff_id = auth.uid() and public.is_staff()) with check (staff_id = auth.uid() and public.is_staff());

-- 14. Automatic in-app notifications for the new modules -----------------
create or replace function public.notify_visa() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'UPDATE' and new.status is distinct from old.status then
    insert into public.notifications(type, title, body, entity, entity_id, required_permission)
    values ('visa_status', 'Visa ' || new.reference || ' → ' || replace(new.status, '_', ' '), new.applicant_name, 'visa_applications', new.id, 'visas.view');
  end if;
  return null;
end $$;
drop trigger if exists visa_notify on public.visa_applications;
create trigger visa_notify after update on public.visa_applications for each row execute function public.notify_visa();
create or replace function public.notify_refund() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' or new.status is distinct from old.status then
    insert into public.notifications(type, title, body, entity, entity_id, required_permission)
    values ('refund_' || new.status, 'Refund ' || replace(new.status, '_', ' '), 'NGN ' || new.amount::text, 'refunds', new.id, 'refunds.view');
  end if;
  return null;
end $$;
drop trigger if exists refund_notify on public.refunds;
create trigger refund_notify after insert or update on public.refunds for each row execute function public.notify_refund();
create or replace function public.notify_document() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.notifications(type, title, body, entity, entity_id, required_permission)
  values ('document_uploaded', 'Document uploaded: ' || replace(new.doc_type, '_', ' '), new.file_name, 'documents', new.id, 'documents.view');
  return null;
end $$;
drop trigger if exists document_notify on public.documents;
create trigger document_notify after insert on public.documents for each row execute function public.notify_document();
