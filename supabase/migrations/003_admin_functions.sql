-- =====================================================================
-- Wetravels admin platform · MIGRATION 003 · functions (RPC)
-- Every function checks permissions inside the database (SECURITY DEFINER +
-- has_permission). Hiding a menu item in the UI is never the only protection.
-- Run AFTER 002_admin_schema.sql. Idempotent.
-- =====================================================================

-- Staff -----------------------------------------------------------------
create or replace function public.staff_directory() returns table(id uuid, full_name text, role text)
language sql stable security definer set search_path = public as $$
  select s.id, s.full_name, s.role from public.staff_profiles s where s.active and public.is_staff() order by s.full_name
$$;

create or replace function public.list_staff() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.has_permission('staff.manage') then raise exception 'forbidden'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'full_name', s.full_name, 'role', s.role, 'active', s.active,
      'phone', s.phone, 'job_title', s.job_title, 'email', u.email, 'last_sign_in_at', u.last_sign_in_at, 'created_at', s.created_at) order by s.full_name), '[]'::jsonb)
    from public.staff_profiles s left join auth.users u on u.id = s.id);
end $$;

create or replace function public.update_my_profile(p_name text, p_phone text default null, p_title text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'forbidden'; end if;
  if char_length(coalesce(btrim(p_name), '')) < 2 then raise exception 'invalid_name'; end if;
  update public.staff_profiles set full_name = public.clean_text(p_name, 120), phone = nullif(public.clean_text(p_phone, 24), ''), job_title = nullif(public.clean_text(p_title, 80), '')
   where id = auth.uid();
end $$;

-- Audit -----------------------------------------------------------------
create or replace function public.log_staff_event(p_action text, p_entity text default null, p_entity_id text default null, p_details jsonb default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then return; end if;
  if p_action not in ('sign_in','document_view','document_download','report_export','record_export') then raise exception 'invalid_action'; end if;
  insert into public.audit_logs(actor, action, entity, entity_id, details) values (auth.uid(), p_action, coalesce(p_entity, 'session'), p_entity_id, p_details);
end $$;

create or replace function public.list_audit(p_search text default null, p_entity text default null, p_action text default null, p_actor uuid default null,
  p_from date default null, p_to date default null, p_limit int default 25, p_offset int default 0) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_total int; v_rows jsonb;
begin
  if not public.has_permission('audit.view') then raise exception 'forbidden'; end if;
  select count(*) into v_total from public.audit_logs a left join public.staff_profiles s on s.id = a.actor
   where (p_entity is null or p_entity = '' or a.entity = p_entity) and (p_action is null or p_action = '' or a.action = p_action) and (p_actor is null or a.actor = p_actor)
     and (p_from is null or a.created_at >= p_from::timestamptz) and (p_to is null or a.created_at < (p_to + 1)::timestamptz)
     and (p_search is null or p_search = '' or a.entity_id ilike '%' || p_search || '%' or a.entity ilike '%' || p_search || '%' or a.action ilike '%' || p_search || '%' or s.full_name ilike '%' || p_search || '%' or a.details::text ilike '%' || p_search || '%');
  select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) into v_rows from (
    select a.id, a.created_at, a.actor, s.full_name as actor_name, a.action, a.entity, a.entity_id, a.details
      from public.audit_logs a left join public.staff_profiles s on s.id = a.actor
     where (p_entity is null or p_entity = '' or a.entity = p_entity) and (p_action is null or p_action = '' or a.action = p_action) and (p_actor is null or a.actor = p_actor)
       and (p_from is null or a.created_at >= p_from::timestamptz) and (p_to is null or a.created_at < (p_to + 1)::timestamptz)
       and (p_search is null or p_search = '' or a.entity_id ilike '%' || p_search || '%' or a.entity ilike '%' || p_search || '%' or a.action ilike '%' || p_search || '%' or s.full_name ilike '%' || p_search || '%' or a.details::text ilike '%' || p_search || '%')
     order by a.created_at desc limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0)) x;
  return jsonb_build_object('total', v_total, 'rows', v_rows);
end $$;

-- Bookings --------------------------------------------------------------
create or replace function public.admin_bookings(p_search text default null, p_status text default null, p_package uuid default null, p_payment text default null,
  p_from date default null, p_to date default null, p_assigned uuid default null, p_limit int default 20, p_offset int default 0) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_pay boolean := public.has_permission('payments.view'); v_total int; v_rows jsonb;
begin
  if not public.has_permission('bookings.view') then raise exception 'forbidden'; end if;
  drop table if exists _bk;
  create temp table _bk on commit drop as
    select * from (
      select b.id, b.reference, b.lead_name, b.email, b.phone, b.status, (b.adults + b.children + b.infants) as travellers, b.quoted_total, b.created_at,
             b.package_id, pk.name as package_name, d.depart_date, d.return_date, b.assigned_to, s.full_name as assigned_name,
             coalesce((select sum(p.amount) from public.payments p where p.booking_id = b.id and p.status = 'successful'), 0) as paid
        from public.bookings b join public.packages pk on pk.id = b.package_id
        left join public.package_departures d on d.id = b.departure_id left join public.staff_profiles s on s.id = b.assigned_to
       where (p_search is null or p_search = '' or b.reference ilike '%' || p_search || '%' or b.lead_name ilike '%' || p_search || '%' or b.email ilike '%' || p_search || '%' or b.phone ilike '%' || p_search || '%')
         and (p_status is null or p_status = '' or b.status = p_status) and (p_package is null or b.package_id = p_package)
         and (p_from is null or d.depart_date >= p_from) and (p_to is null or d.depart_date <= p_to) and (p_assigned is null or b.assigned_to = p_assigned)) q
     where (not v_pay or p_payment is null or p_payment = '' or p_payment =
        case when q.quoted_total is null then 'unquoted' when q.paid <= 0 then 'unpaid' when q.paid < q.quoted_total then 'part_paid' else 'paid' end);
  select count(*) into v_total from _bk;
  select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) into v_rows from (
    select id, reference, lead_name, email, phone, status, travellers, quoted_total, created_at, package_id, package_name, depart_date, return_date, assigned_to, assigned_name,
           case when v_pay then paid end as paid,
           case when not v_pay then null when quoted_total is null then 'unquoted' when paid <= 0 then 'unpaid' when paid < quoted_total then 'part_paid' else 'paid' end as payment_status
      from _bk order by created_at desc limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0)) x;
  return jsonb_build_object('total', v_total, 'rows', v_rows);
end $$;

create or replace function public.staff_create_booking(p jsonb) returns jsonb language plpgsql security definer set search_path = public as $$
declare pk public.packages; dep public.package_departures; v_ref text; v_id uuid; v_total numeric; pa numeric; pc numeric; pinf numeric;
  v_adults int; v_children int; v_infants int; v_left int; v_ages int[]; t jsonb; v_name text; v_email text; v_phone text; v_breakdown jsonb;
begin
  if not public.has_permission('bookings.manage') then raise exception 'forbidden'; end if;
  v_name := public.clean_text(p->>'lead_name', 120); v_email := lower(public.clean_text(p->>'email', 254));
  v_phone := regexp_replace(public.clean_text(p->>'phone', 24), '[^0-9+]', '', 'g');
  if char_length(v_name) < 2 then raise exception 'invalid_name'; end if;
  if v_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'invalid_email'; end if;
  if char_length(v_phone) < 7 then raise exception 'invalid_phone'; end if;
  if coalesce((p->>'consent_confirmed')::boolean, false) is not true then raise exception 'consent_required'; end if;
  if coalesce(p->>'adults', '') !~ '^\d{1,2}$' then raise exception 'invalid_pilgrims'; end if;
  v_adults := (p->>'adults')::int;
  v_children := case when coalesce(p->>'children', '') ~ '^\d{1,2}$' then (p->>'children')::int else 0 end;
  v_infants := case when coalesce(p->>'infants', '') ~ '^\d{1,2}$' then (p->>'infants')::int else 0 end;
  if v_adults < 1 or v_adults > 20 or v_children > 20 or v_infants > 10 then raise exception 'invalid_pilgrims'; end if;
  select coalesce(array_agg(x::int), '{}') into v_ages from jsonb_array_elements_text(coalesce(p->'children_ages', '[]'::jsonb)) x where x ~ '^\d{1,2}$' and x::int <= 17;
  if v_children > 0 and coalesce(array_length(v_ages, 1), 0) <> v_children then raise exception 'children_ages_required'; end if;
  select * into pk from public.packages where id = nullif(p->>'package_id', '')::uuid and status <> 'archived';
  if not found then raise exception 'package_unavailable'; end if;
  select * into dep from public.package_departures where id = nullif(p->>'departure_id', '')::uuid and package_id = pk.id and depart_date > current_date for update;
  if not found then raise exception 'departure_required'; end if;
  v_left := public.seats_left(dep.id);
  if v_left is not null and v_adults + v_children > v_left then raise exception 'not_enough_seats'; end if;
  if pk.price_approved then
    pa := coalesce(dep.price_adult, pk.price_adult); pc := coalesce(dep.price_child, pk.price_child); pinf := coalesce(dep.price_infant, pk.price_infant);
    if pa is not null and (v_children = 0 or pc is not null) and (v_infants = 0 or pinf is not null) then
      v_total := v_adults * pa + v_children * coalesce(pc, 0) + v_infants * coalesce(pinf, 0);
      v_breakdown := jsonb_build_object('adults', v_adults, 'adult_price', pa, 'children', v_children, 'child_price', pc, 'infants', v_infants, 'infant_price', pinf, 'currency', 'NGN');
    end if;
  end if;
  loop
    v_ref := 'WNS-' || to_char(now(), 'YYMM') || '-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
    exit when not exists (select 1 from public.bookings where reference = v_ref);
  end loop;
  insert into public.bookings (reference, package_id, departure_id, lead_name, email, phone, adults, children, infants, children_ages, room_preference, special_assistance, message,
      quoted_total, quote_breakdown, consent_terms, assigned_to)
  values (v_ref, pk.id, dep.id, v_name, v_email, v_phone, v_adults, v_children, v_infants, v_ages, nullif(public.clean_text(p->>'room_preference', 80), ''),
      nullif(public.clean_text(p->>'special_assistance', 500), ''), nullif(public.clean_text(p->>'message', 1000), ''), v_total, v_breakdown, true, auth.uid())
  returning id into v_id;
  if coalesce((p->>'add_lead_as_traveller')::boolean, false) then
    insert into public.booking_travellers(booking_id, full_name, traveller_type, is_lead, phone, email) values (v_id, v_name, 'adult', true, v_phone, v_email);
  end if;
  for t in select * from jsonb_array_elements(coalesce(p->'travellers', '[]'::jsonb)) loop
    if char_length(public.clean_text(t->>'full_name', 120)) >= 2 and (t->>'type') in ('adult', 'child', 'infant') then
      insert into public.booking_travellers(booking_id, full_name, traveller_type, age)
      values (v_id, public.clean_text(t->>'full_name', 120), t->>'type', case when coalesce(t->>'age', '') ~ '^\d{1,3}$' then (t->>'age')::int end);
    end if;
  end loop;
  insert into public.booking_status_history(booking_id, from_status, to_status, note, changed_by) values (v_id, null, 'new', 'Created by staff', auth.uid());
  insert into public.notifications(type, title, body, entity, entity_id, required_permission) values ('booking_created', 'Booking created by staff: ' || v_ref, v_name, 'bookings', v_id, 'bookings.view');
  if nullif(p->>'enquiry_id', '') is not null then
    update public.enquiries set converted_booking_id = v_id, status = 'converted' where id = (p->>'enquiry_id')::uuid;
  end if;
  return jsonb_build_object('id', v_id, 'reference', v_ref, 'quoted_total', v_total);
end $$;

-- Pilgrims and protected passport data ----------------------------------
create or replace function public.admin_pilgrims(p_search text default null, p_departure uuid default null, p_group text default null, p_booking uuid default null,
  p_doc_status text default null, p_limit int default 20, p_offset int default 0) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_sens boolean := public.has_permission('pilgrims.sensitive'); v_total int; v_rows jsonb;
begin
  if not (public.has_permission('pilgrims.view') or public.has_permission('bookings.view')) then raise exception 'forbidden'; end if;
  drop table if exists _pg;
  create temp table _pg on commit drop as
    select t.id, t.full_name, t.traveller_type, t.age, t.phone, t.email, t.nationality, t.travel_group, t.doc_status, t.special_assistance, t.emergency_name, t.emergency_phone,
           t.staff_notes, t.is_lead, t.booking_id, b.reference, b.lead_name, pk.name as package_name, b.departure_id, d.depart_date, t.created_at
      from public.booking_travellers t join public.bookings b on b.id = t.booking_id join public.packages pk on pk.id = b.package_id left join public.package_departures d on d.id = b.departure_id
     where (p_search is null or p_search = '' or t.full_name ilike '%' || p_search || '%' or b.reference ilike '%' || p_search || '%' or t.phone ilike '%' || p_search || '%' or t.email ilike '%' || p_search || '%')
       and (p_departure is null or b.departure_id = p_departure) and (p_booking is null or t.booking_id = p_booking)
       and (p_group is null or p_group = '' or t.travel_group = p_group) and (p_doc_status is null or p_doc_status = '' or t.doc_status = p_doc_status);
  select count(*) into v_total from _pg;
  select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) into v_rows from (
    select g.*, case when v_sens then exists (select 1 from public.traveller_passports pp where pp.traveller_id = g.id and pp.passport_number is not null) end as has_passport
      from _pg g order by g.depart_date nulls last, g.reference, g.full_name limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0)) x;
  return jsonb_build_object('total', v_total, 'rows', v_rows);
end $$;

create or replace function public.get_passport(p_traveller uuid) returns jsonb language plpgsql security definer set search_path = public as $$
declare r public.traveller_passports; v_found boolean;
begin
  if not public.has_permission('pilgrims.sensitive') then raise exception 'forbidden'; end if;
  select * into r from public.traveller_passports where traveller_id = p_traveller;
  v_found := found;
  insert into public.audit_logs(actor, action, entity, entity_id, details) values (auth.uid(), 'passport_view', 'traveller_passports', p_traveller::text, null);
  if not v_found then return null; end if;
  return jsonb_build_object('passport_number', r.passport_number, 'passport_expiry', r.passport_expiry, 'issuing_country', r.issuing_country, 'date_of_birth', r.date_of_birth);
end $$;

create or replace function public.set_passport(p_traveller uuid, p_number text, p_expiry date, p_country text, p_dob date) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.has_permission('pilgrims.sensitive') then raise exception 'forbidden'; end if;
  if not exists (select 1 from public.booking_travellers where id = p_traveller) then raise exception 'not_found'; end if;
  if p_number is not null and btrim(p_number) <> '' and upper(btrim(p_number)) !~ '^[A-Z0-9]{5,20}$' then raise exception 'invalid_passport'; end if;
  insert into public.traveller_passports(traveller_id, passport_number, passport_expiry, issuing_country, date_of_birth, updated_by, updated_at)
  values (p_traveller, nullif(upper(btrim(p_number)), ''), p_expiry, nullif(public.clean_text(p_country, 60), ''), p_dob, auth.uid(), now())
  on conflict (traveller_id) do update set passport_number = excluded.passport_number, passport_expiry = excluded.passport_expiry,
    issuing_country = excluded.issuing_country, date_of_birth = excluded.date_of_birth, updated_by = auth.uid(), updated_at = now();
  insert into public.audit_logs(actor, action, entity, entity_id, details) values (auth.uid(), 'passport_update', 'traveller_passports', p_traveller::text, jsonb_build_object('note', 'values not logged'));
end $$;

-- Payments and refunds ---------------------------------------------------
create or replace function public.record_payment(p_booking uuid, p_amount numeric, p_reference text, p_paid_at timestamptz default now(), p_verified boolean default true, p_notes text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare b public.bookings; v_id uuid; paid numeric;
begin
  if not public.has_permission('payments.record') then raise exception 'forbidden'; end if;
  if p_amount is null or p_amount <= 0 then raise exception 'invalid_amount'; end if;
  if char_length(coalesce(btrim(p_reference), '')) < 4 then raise exception 'reference_required'; end if;
  select * into b from public.bookings where id = p_booking;
  if not found then raise exception 'not_found'; end if;
  insert into public.payments(booking_id, amount, method, status, reference_note, notes, recorded_by, paid_at, verified_by, verified_at)
  values (p_booking, p_amount, 'bank_transfer', case when p_verified then 'successful' else 'pending' end, public.clean_text(p_reference, 300), nullif(public.clean_text(p_notes, 1000), ''), auth.uid(),
          least(coalesce(p_paid_at, now()), now()), case when p_verified then auth.uid() end, case when p_verified then now() end)
  returning id into v_id;
  select coalesce(sum(amount), 0) into paid from public.payments where booking_id = p_booking and status = 'successful';
  insert into public.notifications(type, title, body, entity, entity_id, required_permission)
  values ('payment_recorded', 'Payment ' || case when p_verified then 'recorded' else 'awaiting verification' end || ' for ' || b.reference, 'NGN ' || p_amount::text, 'bookings', p_booking, 'payments.view');
  return jsonb_build_object('payment_id', v_id, 'total_paid', paid, 'quoted_total', b.quoted_total);
end $$;

create or replace function public.verify_payment(p_id uuid, p_status text, p_note text default null) returns void language plpgsql security definer set search_path = public as $$
declare r public.payments;
begin
  if not public.has_permission('payments.record') then raise exception 'forbidden'; end if;
  if p_status not in ('successful', 'failed') then raise exception 'invalid_status'; end if;
  select * into r from public.payments where id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  if r.status <> 'pending' then raise exception 'terminal_status'; end if;
  if p_status = 'failed' and char_length(coalesce(btrim(p_note), '')) < 3 then raise exception 'reason_required'; end if;
  if r.recorded_by = auth.uid() and not public.has_permission('refunds.approve') then raise exception 'second_person_required'; end if;
  update public.payments set status = p_status, verified_by = auth.uid(), verified_at = now(), notes = coalesce(nullif(public.clean_text(p_note, 1000), ''), notes) where id = p_id;
end $$;

-- Refund workflow. 'processed' only RECORDS that staff paid the customer outside this system.
create or replace function public.decide_refund(p_id uuid, p_status text, p_note text default null, p_reference text default null) returns void
language plpgsql security definer set search_path = public as $$
declare r public.refunds;
begin
  select * into r from public.refunds where id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  if p_status = 'under_review' then
    if not public.has_permission('refunds.manage') then raise exception 'forbidden'; end if;
    if r.status <> 'requested' then raise exception 'invalid_transition'; end if;
  elsif p_status in ('approved', 'rejected') then
    if not public.has_permission('refunds.approve') then raise exception 'forbidden'; end if;
    if r.status not in ('requested', 'under_review') then raise exception 'invalid_transition'; end if;
    if r.requested_by = auth.uid() and not exists (select 1 from public.staff_profiles where id = auth.uid() and role = 'super_admin') then raise exception 'second_person_required'; end if;
    if char_length(coalesce(btrim(p_note), '')) < 3 then raise exception 'reason_required'; end if;
  elsif p_status = 'processed' then
    if not public.has_permission('refunds.approve') then raise exception 'forbidden'; end if;
    if r.status <> 'approved' then raise exception 'invalid_transition'; end if;
    if char_length(coalesce(btrim(p_reference), '')) < 4 then raise exception 'reference_required'; end if;
  else raise exception 'invalid_status'; end if;
  update public.refunds set status = p_status,
    decided_by = case when p_status in ('approved', 'rejected') then auth.uid() else decided_by end,
    decided_at = case when p_status in ('approved', 'rejected') then now() else decided_at end,
    decision_note = coalesce(nullif(public.clean_text(p_note, 1000), ''), decision_note),
    processed_at = case when p_status = 'processed' then now() else processed_at end,
    processed_reference = case when p_status = 'processed' then public.clean_text(p_reference, 300) else processed_reference end
  where id = p_id;
end $$;

-- Departures --------------------------------------------------------------
create or replace function public.admin_departures(p_search text default null, p_season text default null, p_when text default 'upcoming', p_limit int default 20, p_offset int default 0) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_total int; v_rows jsonb;
begin
  if not public.has_permission('packages.view') then raise exception 'forbidden'; end if;
  drop table if exists _dp;
  create temp table _dp on commit drop as
    select d.id, d.package_id, pk.name as package_name, pk.status as package_status, d.season, d.depart_date, d.return_date, d.duration_nights, d.airline, d.flight_info, d.capacity, d.published,
           public.seats_left(d.id) as seats_left,
           coalesce((select sum(b.adults + b.children) from public.bookings b where b.departure_id = d.id and b.status <> 'cancelled'), 0) as booked,
           coalesce((select count(*) from public.bookings b where b.departure_id = d.id and b.status <> 'cancelled'), 0) as bookings,
           (select string_agg(a.city || ': ' || a.hotel_name, ' · ' order by a.sort_order) from public.package_accommodations a where a.package_id = d.package_id) as hotels
      from public.package_departures d join public.packages pk on pk.id = d.package_id
     where (p_search is null or p_search = '' or pk.name ilike '%' || p_search || '%' or d.airline ilike '%' || p_search || '%')
       and (p_season is null or p_season = '' or d.season = p_season)
       and (coalesce(p_when, 'upcoming') = 'all' or (p_when = 'upcoming' and d.depart_date >= current_date) or (p_when = 'past' and d.depart_date < current_date));
  select count(*) into v_total from _dp;
  select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) into v_rows from (select * from _dp order by depart_date limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0)) x;
  return jsonb_build_object('total', v_total, 'rows', v_rows);
end $$;

-- Customer profile and global search ---------------------------------------
create or replace function public.customer_profile(p_email text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_b boolean := public.has_permission('bookings.view'); v_e boolean := public.has_permission('enquiries.manage');
begin
  if not (v_b or v_e) then raise exception 'forbidden'; end if;
  return jsonb_build_object(
    'bookings', case when v_b then (select coalesce(jsonb_agg(x order by x.created_at desc), '[]'::jsonb) from (
        select b.id, b.reference, b.status, pk.name as package_name, b.created_at from public.bookings b join public.packages pk on pk.id = b.package_id where lower(b.email) = lower(p_email)) x) end,
    'enquiries', case when v_e then (select coalesce(jsonb_agg(x order by x.created_at desc), '[]'::jsonb) from (
        select e.id, e.kind, e.status, e.subject, e.created_at from public.enquiries e where lower(e.email) = lower(p_email)) x) end);
end $$;

create or replace function public.admin_search(p_q text) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare q text := '%' || coalesce(btrim(p_q), '') || '%';
begin
  if not public.is_staff() or char_length(coalesce(btrim(p_q), '')) < 2 then return '{}'::jsonb; end if;
  return jsonb_build_object(
    'bookings', case when public.has_permission('bookings.view') then (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
        select id, reference as title, lead_name as sub from public.bookings where reference ilike q or lead_name ilike q or email ilike q order by created_at desc limit 5) x) end,
    'pilgrims', case when public.has_permission('pilgrims.view') then (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
        select id, full_name as title, booking_id::text as sub from public.booking_travellers where full_name ilike q order by created_at desc limit 5) x) end,
    'enquiries', case when public.has_permission('enquiries.manage') then (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
        select id, full_name as title, kind as sub from public.enquiries where full_name ilike q or email ilike q or subject ilike q order by created_at desc limit 5) x) end);
end $$;

-- Dashboard analytics (real aggregates only; deltas are null when there is no earlier period to compare) --
create or replace function public.dashboard_analytics(p_from date, p_to date) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  f timestamptz := p_from::timestamptz; t timestamptz := (p_to + 1)::timestamptz; span int := greatest(p_to - p_from + 1, 1);
  pf timestamptz := (p_from - span)::timestamptz;
  vb boolean := public.has_permission('bookings.view'); vp boolean := public.has_permission('payments.view'); ve boolean := public.has_permission('enquiries.manage');
  vv boolean := public.has_permission('visas.view'); vk boolean := public.has_permission('packages.view'); va boolean := public.has_permission('audit.view');
  vr boolean := public.has_permission('refunds.view'); vf boolean := public.has_permission('followups.manage'); vc boolean := public.has_permission('content.manage');
  nb int; nbp int; pay numeric; payp numeric; alerts jsonb := '[]'::jsonb; n int;
begin
  if not public.is_staff() then raise exception 'forbidden'; end if;
  select count(*) into nb from public.bookings where created_at >= f and created_at < t;
  select count(*) into nbp from public.bookings where created_at >= pf and created_at < f;
  select coalesce(sum(amount), 0) into pay from public.payments where status = 'successful' and paid_at >= f and paid_at < t;
  select coalesce(sum(amount), 0) into payp from public.payments where status = 'successful' and paid_at >= pf and paid_at < f;

  if vf then select count(*) into n from public.followups where status = 'open' and due_date < current_date;
    if n > 0 then alerts := alerts || jsonb_build_object('level', 'warn', 'text', n || ' follow-up(s) overdue', 'to', '/admin/followups'); end if; end if;
  if ve then select count(*) into n from public.enquiries where status = 'new' and assigned_to is null and not archived and created_at < now() - interval '48 hours';
    if n > 0 then alerts := alerts || jsonb_build_object('level', 'warn', 'text', n || ' enquiry(ies) unassigned for over 48 hours', 'to', '/admin/enquiries'); end if; end if;
  if vp then select count(*) into n from public.payments where status = 'pending';
    if n > 0 then alerts := alerts || jsonb_build_object('level', 'info', 'text', n || ' payment(s) awaiting verification', 'to', '/admin/payments'); end if; end if;
  if vr then select count(*) into n from public.refunds where status in ('requested', 'under_review');
    if n > 0 then alerts := alerts || jsonb_build_object('level', 'info', 'text', n || ' refund request(s) awaiting a decision', 'to', '/admin/refunds'); end if; end if;
  if vc then select count(*) into n from public.site_content where key like 'legal\_%' and status <> 'published';
    if n > 0 then alerts := alerts || jsonb_build_object('level', 'info', 'text', n || ' legal page(s) not yet approved for publication', 'to', '/admin/pages'); end if; end if;

  return jsonb_build_object(
    'kpis', jsonb_build_object(
      'total_bookings', case when vb then (select count(*) from public.bookings) end,
      'new_bookings', case when vb then nb end,
      'new_bookings_delta', case when vb and nbp > 0 then round((nb - nbp) * 100.0 / nbp, 1) end,
      'pending_bookings', case when vb then (select count(*) from public.bookings where status in ('new', 'pending_review', 'awaiting_payment')) end,
      'confirmed_bookings', case when vb then (select count(*) from public.bookings where status = 'confirmed') end,
      'total_pilgrims', case when vb then (select coalesce(sum(adults + children + infants), 0) from public.bookings where status <> 'cancelled') end,
      'active_packages', (select count(*) from public.packages where status = 'published'),
      'new_enquiries', case when ve then (select count(*) from public.enquiries where status = 'new' and not archived) end,
      'visas_in_progress', case when vv then (select count(*) from public.visa_applications where status in ('documents_required', 'documents_received', 'under_review', 'submitted', 'processing')) end,
      'payments_received', case when vp then pay end,
      'payments_delta', case when vp and payp > 0 then round((pay - payp) * 100.0 / payp, 1) end,
      'payments_total', case when vp then (select coalesce(sum(amount), 0) from public.payments where status = 'successful') end,
      'outstanding_payments', case when vp then (select coalesce(sum(greatest(b.quoted_total - coalesce(pp.paid, 0), 0)), 0) from public.bookings b
          left join (select booking_id, sum(amount) as paid from public.payments where status = 'successful' group by 1) pp on pp.booking_id = b.id
          where b.status <> 'cancelled' and b.quoted_total is not null) end),
    'bookings_trend', case when vb then (select coalesce(jsonb_agg(x order by x.day), '[]'::jsonb) from (
        select created_at::date as day, count(*) as bookings, count(*) filter (where status in ('confirmed', 'completed')) as confirmed from public.bookings where created_at >= f and created_at < t group by 1) x) end,
    'revenue_trend', case when vp then (select coalesce(jsonb_agg(x order by x.day), '[]'::jsonb) from (
        select paid_at::date as day, sum(amount) as amount from public.payments where status = 'successful' and paid_at >= f and paid_at < t group by 1) x) end,
    'status_distribution', case when vb then (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
        select status, count(*) as bookings from public.bookings where created_at >= f and created_at < t group by 1 order by 2 desc) x) end,
    'package_popularity', case when vb then (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
        select pk.name, count(b.id) as bookings, coalesce(sum(b.adults + b.children + b.infants), 0) as travellers from public.bookings b join public.packages pk on pk.id = b.package_id
         where b.created_at >= f and b.created_at < t and b.status <> 'cancelled' group by pk.name order by 2 desc limit 8) x) end,
    'enquiry_conversion', case when ve then jsonb_build_object(
        'enquiries', (select count(*) from public.enquiries where created_at >= f and created_at < t),
        'converted', (select count(*) from public.enquiries where created_at >= f and created_at < t and (status = 'converted' or converted_booking_id is not null)),
        'bookings', nb) end,
    'monthly_activity', case when vb then (select coalesce(jsonb_agg(x order by x.month), '[]'::jsonb) from (
        select to_char(created_at, 'YYYY-MM') as month, count(*) as bookings, coalesce(sum(adults + children + infants), 0) as travellers
          from public.bookings where created_at >= f and created_at < t group by 1) x) end,
    'recent_bookings', case when vb then (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
        select b.id, b.reference, b.lead_name, b.status, b.quoted_total, b.created_at, pk.name as package_name, d.depart_date
          from public.bookings b join public.packages pk on pk.id = b.package_id left join public.package_departures d on d.id = b.departure_id order by b.created_at desc limit 5) x) end,
    'recent_enquiries', case when ve then (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
        select id, kind, full_name, subject, status, created_at from public.enquiries where not archived order by created_at desc limit 5) x) end,
    'recent_payments', case when vp then (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
        select p.id, p.amount, p.status, p.paid_at, b.reference, b.lead_name from public.payments p join public.bookings b on b.id = p.booking_id order by p.created_at desc limit 5) x) end,
    'upcoming_departures', case when vk then (select coalesce(jsonb_agg(x order by x.depart_date), '[]'::jsonb) from (
        select d.id, pk.name as package_name, d.season, d.depart_date, d.capacity, public.seats_left(d.id) as seats_left from public.package_departures d join public.packages pk on pk.id = d.package_id
         where d.depart_date >= current_date and pk.status <> 'archived' order by d.depart_date limit 5) x) end,
    'outstanding_actions', jsonb_build_object(
      'unassigned_enquiries', case when ve then (select count(*) from public.enquiries where status = 'new' and assigned_to is null and not archived) end,
      'overdue_followups', case when vf then (select count(*) from public.followups where status = 'open' and due_date < current_date) end,
      'pending_payments', case when vp then (select count(*) from public.payments where status = 'pending') end,
      'refund_requests', case when vr then (select count(*) from public.refunds where status in ('requested', 'under_review')) end,
      'visas_need_documents', case when vv then (select count(*) from public.visa_applications where status = 'documents_required') end,
      'documents_unverified', case when public.has_permission('documents.view') then (select count(*) from public.documents where status = 'pending') end,
      'articles_in_review', case when vc then (select count(*) from public.articles where status = 'in_review') end),
    'latest_activity', case when va then (select coalesce(jsonb_agg(x), '[]'::jsonb) from (
        select a.id, a.created_at, s.full_name as actor_name, a.action, a.entity from public.audit_logs a left join public.staff_profiles s on s.id = a.actor order by a.created_at desc limit 6) x) end,
    'alerts', alerts);
end $$;

-- Reports ---------------------------------------------------------------
create or replace function public.report_data(p_kind text, p_from date, p_to date) returns jsonb language plpgsql stable security definer set search_path = public as $$
declare f timestamptz := p_from::timestamptz; t timestamptz := (p_to + 1)::timestamptz; r jsonb;
begin
  if not public.has_permission('reports.view') then raise exception 'forbidden'; end if;
  if p_kind in ('bookings', 'packages') and not public.has_permission('bookings.view') then raise exception 'forbidden'; end if;
  if p_kind in ('revenue', 'payments', 'outstanding') and not public.has_permission('payments.view') then raise exception 'forbidden'; end if;
  if p_kind in ('enquiries', 'hajj') and not public.has_permission('enquiries.manage') then raise exception 'forbidden'; end if;
  if p_kind = 'visas' and not public.has_permission('visas.view') then raise exception 'forbidden'; end if;
  if p_kind = 'pilgrims' and not (public.has_permission('pilgrims.view') or public.has_permission('bookings.view')) then raise exception 'forbidden'; end if;
  if p_kind = 'staff_activity' and not public.has_permission('audit.view') then raise exception 'forbidden'; end if;

  if p_kind = 'bookings' then
    select coalesce(jsonb_agg(to_jsonb(x)), '[]') into r from (select b.reference, b.created_at::date as created, b.lead_name, pk.name as package, d.depart_date, (b.adults + b.children + b.infants) as travellers, b.status,
      case when public.has_permission('payments.view') then b.quoted_total end as quoted_total
      from public.bookings b join public.packages pk on pk.id = b.package_id left join public.package_departures d on d.id = b.departure_id where b.created_at >= f and b.created_at < t order by b.created_at) x;
  elsif p_kind = 'revenue' then
    select coalesce(jsonb_agg(to_jsonb(x)), '[]') into r from (select to_char(paid_at, 'YYYY-MM') as month, count(*) as payments, sum(amount) as collected from public.payments where status = 'successful' and paid_at >= f and paid_at < t group by 1 order by 1) x;
  elsif p_kind = 'payments' then
    select coalesce(jsonb_agg(to_jsonb(x)), '[]') into r from (select p.paid_at::date as paid_on, p.reference_note as reference, b.reference as booking, b.lead_name, p.amount, p.method, p.status
      from public.payments p join public.bookings b on b.id = p.booking_id where p.paid_at >= f and p.paid_at < t order by p.paid_at) x;
  elsif p_kind = 'outstanding' then
    select coalesce(jsonb_agg(to_jsonb(x)), '[]') into r from (select b.reference, b.lead_name, pk.name as package, b.status, b.quoted_total as quoted, coalesce(pp.paid, 0) as paid, b.quoted_total - coalesce(pp.paid, 0) as balance
      from public.bookings b join public.packages pk on pk.id = b.package_id left join (select booking_id, sum(amount) as paid from public.payments where status = 'successful' group by 1) pp on pp.booking_id = b.id
      where b.status <> 'cancelled' and b.quoted_total is not null and b.quoted_total > coalesce(pp.paid, 0) and b.created_at >= f and b.created_at < t order by balance desc) x;
  elsif p_kind = 'packages' then
    select coalesce(jsonb_agg(to_jsonb(x)), '[]') into r from (select pk.name as package, count(b.id) as bookings, coalesce(sum(b.adults + b.children + b.infants), 0) as travellers,
      count(b.id) filter (where b.status in ('confirmed', 'completed')) as confirmed from public.packages pk left join public.bookings b on b.package_id = pk.id and b.status <> 'cancelled' and b.created_at >= f and b.created_at < t
      group by pk.name order by bookings desc) x;
  elsif p_kind = 'pilgrims' then
    select coalesce(jsonb_agg(to_jsonb(x)), '[]') into r from (select pk.name as package, d.depart_date, count(*) filter (where tr.traveller_type = 'adult') as adults,
      count(*) filter (where tr.traveller_type = 'child') as children, count(*) filter (where tr.traveller_type = 'infant') as infants, count(*) as total
      from public.booking_travellers tr join public.bookings b on b.id = tr.booking_id and b.status <> 'cancelled' join public.packages pk on pk.id = b.package_id left join public.package_departures d on d.id = b.departure_id
      where b.created_at >= f and b.created_at < t group by pk.name, d.depart_date order by d.depart_date nulls last) x;
  elsif p_kind = 'enquiries' then
    select coalesce(jsonb_agg(to_jsonb(x)), '[]') into r from (select kind, status, count(*) as enquiries from public.enquiries where created_at >= f and created_at < t group by 1, 2 order by 1, 2) x;
  elsif p_kind = 'hajj' then
    select coalesce(jsonb_agg(to_jsonb(x)), '[]') into r from (select e.created_at::date as received, e.full_name, e.pilgrims, e.preferred_contact, e.status, s.full_name as assigned_to, e.follow_up_date
      from public.enquiries e left join public.staff_profiles s on s.id = e.assigned_to where e.kind = 'hajj_interest' and e.created_at >= f and e.created_at < t order by e.created_at) x;
  elsif p_kind = 'visas' then
    select coalesce(jsonb_agg(to_jsonb(x)), '[]') into r from (select status, count(*) as applications from public.visa_applications where created_at >= f and created_at < t group by 1 order by 2 desc) x;
  elsif p_kind = 'staff_activity' then
    select coalesce(jsonb_agg(to_jsonb(x)), '[]') into r from (select coalesce(s.full_name, 'System') as staff, a.entity, a.action, count(*) as events
      from public.audit_logs a left join public.staff_profiles s on s.id = a.actor where a.created_at >= f and a.created_at < t group by 1, 2, 3 order by 1, 4 desc) x;
  else raise exception 'invalid_kind'; end if;
  return r;
end $$;

-- CMS and journal --------------------------------------------------------
create or replace function public.publish_site_content(p_key text) returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.has_permission('content.manage') then raise exception 'forbidden'; end if;
  if p_key like 'legal\_%' and not public.has_permission('legal.approve') then raise exception 'approval_required'; end if;
  update public.site_content set value = coalesce(draft_value, value), draft_value = null, status = 'published', published_at = now() where key = p_key;
  if not found then raise exception 'not_found'; end if;
end $$;

-- Scheduled articles go live when due. Called when the public journal loads and from the admin dashboard.
create or replace function public.publish_due_articles() returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  update public.articles set status = 'published' where status = 'scheduled' and scheduled_at <= now();
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function public.mark_all_notifications_read() returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff() then raise exception 'forbidden'; end if;
  update public.notifications n set read_by = array_append(n.read_by, auth.uid()) where public.has_permission(n.required_permission) and not (auth.uid() = any(n.read_by));
end $$;

-- Lock function execution to signed-in users (publish_due_articles stays public: it only releases already-approved posts)
do $$ declare r record; begin
  for r in select p.oid::regprocedure as sig from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname = any(array[
    'staff_directory','list_staff','update_my_profile','log_staff_event','list_audit','admin_bookings','staff_create_booking','admin_pilgrims','get_passport','set_passport',
    'record_payment','verify_payment','decide_refund','admin_departures','customer_profile','admin_search','dashboard_analytics','report_data','publish_site_content','mark_all_notifications_read'])
  loop
    execute format('revoke execute on function %s from public, anon', r.sig);
    execute format('grant execute on function %s to authenticated', r.sig);
  end loop;
end $$;
grant execute on function public.publish_due_articles() to anon, authenticated;
