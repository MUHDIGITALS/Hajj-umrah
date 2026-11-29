-- =====================================================================
-- Wetravels · MIGRATION 006 · Live enquiry chat (website visitor <-> staff)
-- Run AFTER 003. Idempotent: safe to run more than once.
--
-- Security model
--  * Visitors have no accounts. Each browser holds a random secret token; only its
--    SHA-256 hash is stored. Visitors never touch the tables: every visitor action
--    is a SECURITY DEFINER function that checks the token.
--  * Staff need the new permission 'chat.manage' (granted below to super_admin,
--    administrator, booking_manager and customer_support). Checked inside every
--    staff function and by RLS.
--  * Internal staff notes (internal = true) are never returned to visitors.
-- =====================================================================

create extension if not exists pgcrypto with schema extensions;

-- 1. Permission ---------------------------------------------------------
with g(role, perms) as (values
 ('super_admin',      array['chat.manage']),
 ('administrator',    array['chat.manage']),
 ('booking_manager',  array['chat.manage']),
 ('customer_support', array['chat.manage']))
insert into public.role_permissions(role, permission) select g.role, unnest(g.perms) from g on conflict do nothing;

-- 2. Tables -------------------------------------------------------------
create table if not exists public.chat_conversations (
  id uuid primary key default gen_random_uuid(),
  token_hash text not null,
  full_name text not null,
  email text not null,
  phone text,
  topic text,
  page_path text,
  status text not null default 'open' check (status in ('open','pending','closed')),
  assigned_to uuid references public.staff_profiles(id) on delete set null,
  enquiry_id uuid,
  guest_unread int not null default 0,
  staff_unread int not null default 0,
  last_message_at timestamptz not null default now(),
  last_message_preview text,
  guest_seen_at timestamptz,
  guest_typing_at timestamptz,
  staff_typing_at timestamptz,
  rating smallint check (rating between 1 and 5),
  rating_note text,
  closed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists chat_conv_token_idx on public.chat_conversations(token_hash, created_at desc);
create index if not exists chat_conv_status_idx on public.chat_conversations(status, last_message_at desc);
create index if not exists chat_conv_assigned_idx on public.chat_conversations(assigned_to) where assigned_to is not null;

create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.chat_conversations(id) on delete cascade,
  sender text not null check (sender in ('guest','staff','system')),
  staff_id uuid references public.staff_profiles(id) on delete set null,
  body text not null check (char_length(body) between 1 and 2000),
  internal boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists chat_msg_conv_idx on public.chat_messages(conversation_id, created_at);

create table if not exists public.chat_quick_replies (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 60),
  body text not null check (char_length(body) between 1 and 1000),
  sort_order int not null default 0,
  created_by uuid references public.staff_profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.chat_presence (
  staff_id uuid primary key references public.staff_profiles(id) on delete cascade,
  last_seen timestamptz not null default now()
);

-- 3. Row level security: staff only, visitors go through functions ------
alter table public.chat_conversations enable row level security;
alter table public.chat_messages enable row level security;
alter table public.chat_quick_replies enable row level security;
alter table public.chat_presence enable row level security;

drop policy if exists chat_conv_staff on public.chat_conversations;
create policy chat_conv_staff on public.chat_conversations for select using (public.has_permission('chat.manage'));
drop policy if exists chat_msg_staff on public.chat_messages;
create policy chat_msg_staff on public.chat_messages for select using (public.has_permission('chat.manage'));
drop policy if exists chat_qr_select on public.chat_quick_replies;
create policy chat_qr_select on public.chat_quick_replies for select using (public.has_permission('chat.manage'));
drop policy if exists chat_qr_insert on public.chat_quick_replies;
create policy chat_qr_insert on public.chat_quick_replies for insert with check (public.has_permission('chat.manage') and created_by = auth.uid());
drop policy if exists chat_qr_delete on public.chat_quick_replies;
create policy chat_qr_delete on public.chat_quick_replies for delete using (public.has_permission('chat.manage'));

insert into public.chat_quick_replies(title, body, sort_order)
select * from (values
  ('Greeting', 'Assalamu alaikum, thank you for contacting Wetravels Nusuk Services. How can we help you today?', 1),
  ('Travel details', 'Could you tell us the month you would like to travel and how many people will be going?', 2),
  ('Packages', 'You can see our Umrah and Hajj packages on our Packages page. Prices are given on request, and we will gladly guide you.', 3),
  ('Hajj interest', 'Hajj is currently by registration of interest. You can register on our Hajj page and our team will contact you.', 4),
  ('Call or WhatsApp', 'Would you prefer we continue by phone call or WhatsApp? Please share the best number to reach you.', 5),
  ('Anything else?', 'Is there anything else we can help you with? If not, thank you for contacting Wetravels Nusuk Services.', 6)
) v(title, body, sort_order)
where not exists (select 1 from public.chat_quick_replies);

-- 4. Helpers ------------------------------------------------------------
create or replace function public.chat_clean(p text, p_max int) returns text
language sql immutable set search_path = public as $$
  select left(btrim(regexp_replace(coalesce(p, ''), '[\x01-\x08\x0B\x0C\x0E-\x1F\x7F]', '', 'g')), p_max)
$$;

create or replace function public.chat_hash(p_token text) returns text
language plpgsql immutable set search_path = public, extensions as $$
begin
  if p_token is null or char_length(p_token) < 16 or char_length(p_token) > 100 then raise exception 'forbidden'; end if;
  return encode(extensions.digest(p_token, 'sha256'), 'hex');
end $$;

create or replace function public.chat_need_staff() returns void
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.has_permission('chat.manage') then raise exception 'forbidden'; end if;
end $$;

-- 5. Visitor functions --------------------------------------------------
create or replace function public.chat_public_config() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v jsonb;
begin
  select value into v from public.app_settings where key = 'live_chat';
  return jsonb_build_object(
    'enabled', coalesce((v->>'enabled')::boolean, true),
    'greeting', nullif(v->>'greeting', ''),
    'online', exists (select 1 from public.chat_presence where last_seen > now() - interval '2 minutes'));
end $$;

create or replace function public.chat_start(p jsonb) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare
  v_hash text := public.chat_hash(p->>'token');
  v_name text := public.chat_clean(p->>'full_name', 120);
  v_email text := lower(public.chat_clean(p->>'email', 200));
  v_phone text := nullif(public.chat_clean(p->>'phone', 24), '');
  v_topic text := nullif(public.chat_clean(p->>'topic', 80), '');
  v_page text := nullif(public.chat_clean(p->>'page', 200), '');
  v_msg text := public.chat_clean(p->>'message', 2000);
  v_id uuid; v_enq jsonb; v_cfg jsonb;
begin
  select value into v_cfg from public.app_settings where key = 'live_chat';
  if not coalesce((v_cfg->>'enabled')::boolean, true) then raise exception 'chat_disabled'; end if;
  if char_length(v_name) < 2 then raise exception 'invalid_name'; end if;
  if v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]{2,}$' then raise exception 'invalid_email'; end if;
  if v_phone is not null and v_phone !~ '^\+?[0-9()[:space:]-]{7,24}$' then raise exception 'invalid_phone'; end if;
  if coalesce(p->>'consent', 'false') <> 'true' then raise exception 'consent_required'; end if;
  if char_length(v_msg) < 1 then raise exception 'message_required'; end if;

  select id into v_id from public.chat_conversations where token_hash = v_hash and status <> 'closed' order by created_at desc limit 1;
  if v_id is not null then return jsonb_build_object('id', v_id, 'existing', true); end if;

  if (select count(*) from public.chat_conversations where created_at > now() - interval '1 hour' and (token_hash = v_hash or lower(email) = v_email)) >= 5 then
    raise exception 'rate_limited';
  end if;

  insert into public.chat_conversations(token_hash, full_name, email, phone, topic, page_path, staff_unread, last_message_preview)
  values (v_hash, v_name, v_email, v_phone, v_topic, v_page, 1, left(v_msg, 140)) returning id into v_id;
  insert into public.chat_messages(conversation_id, sender, body) values (v_id, 'guest', v_msg);
  insert into public.chat_messages(conversation_id, sender, body)
  values (v_id, 'system', 'Thank you for contacting Wetravels Nusuk Services. A member of our team will reply here shortly.');

  -- also file it as a normal enquiry so it shows in Customer Enquiries (never blocks the chat)
  begin
    v_enq := public.submit_enquiry(jsonb_build_object('kind', 'contact', 'full_name', v_name, 'email', v_email, 'phone', v_phone,
      'subject', 'Live chat' || coalesce(': ' || v_topic, ''), 'message', v_msg,
      'details', jsonb_build_object('source', 'live_chat', 'conversation_id', v_id), 'consent_contact', true));
    update public.chat_conversations set enquiry_id = (v_enq->>'id')::uuid where id = v_id;
  exception when others then null;
  end;
  begin
    insert into public.notifications(type, title, body, entity, entity_id, required_permission)
    values ('chat_new', 'New live chat: ' || v_name, left(v_msg, 140), 'chat_conversations', v_id, 'chat.manage');
  exception when others then null;
  end;
  return jsonb_build_object('id', v_id, 'existing', false);
end $$;

create or replace function public.chat_guest_get(p_token text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare c public.chat_conversations; v_staff public.staff_profiles;
begin
  select * into c from public.chat_conversations where token_hash = public.chat_hash(p_token) order by created_at desc limit 1;
  if not found then return jsonb_build_object('conversation', null, 'messages', '[]'::jsonb); end if;
  if c.guest_unread > 0 or c.guest_seen_at is null or c.guest_seen_at < now() - interval '20 seconds' then
    update public.chat_conversations set guest_unread = 0, guest_seen_at = now() where id = c.id;
  end if;
  if c.assigned_to is not null then select * into v_staff from public.staff_profiles where id = c.assigned_to; end if;
  return jsonb_build_object(
    'conversation', jsonb_build_object('id', c.id, 'status', c.status, 'topic', c.topic, 'rating', c.rating,
      'assigned_name', split_part(coalesce(v_staff.full_name, ''), ' ', 1), 'assigned_title', v_staff.job_title,
      'staff_typing', coalesce(c.staff_typing_at > now() - interval '5 seconds', false)),
    'messages', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'sender', m.sender, 'body', m.body, 'created_at', m.created_at,
        'staff_name', case when m.sender = 'staff' then split_part(coalesce(s.full_name, ''), ' ', 1) end) order by m.created_at), '[]'::jsonb)
      from public.chat_messages m left join public.staff_profiles s on s.id = m.staff_id
      where m.conversation_id = c.id and not m.internal));
end $$;

create or replace function public.chat_guest_send(p_token text, p_body text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare c public.chat_conversations; v_body text := public.chat_clean(p_body, 2000); v_msg public.chat_messages;
begin
  select * into c from public.chat_conversations where token_hash = public.chat_hash(p_token) order by created_at desc limit 1;
  if not found then raise exception 'not_found'; end if;
  if c.status = 'closed' then raise exception 'chat_closed'; end if;
  if char_length(v_body) < 1 then raise exception 'message_required'; end if;
  if (select count(*) from public.chat_messages where conversation_id = c.id and sender = 'guest' and created_at > now() - interval '1 minute') >= 15 then
    raise exception 'rate_limited';
  end if;
  insert into public.chat_messages(conversation_id, sender, body) values (c.id, 'guest', v_body) returning * into v_msg;
  update public.chat_conversations set status = 'open', staff_unread = staff_unread + 1, last_message_at = now(),
    last_message_preview = left(v_body, 140), guest_typing_at = null, guest_seen_at = now() where id = c.id;
  return jsonb_build_object('id', v_msg.id, 'sender', 'guest', 'body', v_msg.body, 'created_at', v_msg.created_at);
end $$;

create or replace function public.chat_guest_typing(p_token text) returns void
language plpgsql security definer set search_path = public, extensions as $$
begin
  update public.chat_conversations set guest_typing_at = now()
   where id = (select id from public.chat_conversations where token_hash = public.chat_hash(p_token) and status <> 'closed' order by created_at desc limit 1);
end $$;

create or replace function public.chat_guest_end(p_token text, p_rating int default null, p_note text default null) returns void
language plpgsql security definer set search_path = public, extensions as $$
declare c public.chat_conversations;
begin
  select * into c from public.chat_conversations where token_hash = public.chat_hash(p_token) order by created_at desc limit 1;
  if not found then raise exception 'not_found'; end if;
  if p_rating is not null and (p_rating < 1 or p_rating > 5) then raise exception 'invalid_rating'; end if;
  if c.status <> 'closed' then
    insert into public.chat_messages(conversation_id, sender, body) values (c.id, 'system', 'The visitor ended this chat.');
    update public.chat_conversations set status = 'closed', closed_at = now(), last_message_at = now(), last_message_preview = 'Chat ended by visitor' where id = c.id;
  end if;
  if p_rating is not null and c.rating is null then
    update public.chat_conversations set rating = p_rating, rating_note = nullif(public.chat_clean(p_note, 500), '') where id = c.id;
  end if;
end $$;

-- 6. Staff functions ----------------------------------------------------
create or replace function public.chat_staff_heartbeat() returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.chat_need_staff();
  insert into public.chat_presence(staff_id, last_seen) values (auth.uid(), now())
  on conflict (staff_id) do update set last_seen = now();
end $$;

create or replace function public.chat_staff_unread() returns int
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.has_permission('chat.manage') then return 0; end if;
  return coalesce((select sum(staff_unread) from public.chat_conversations
    where status <> 'closed' and (assigned_to = auth.uid() or assigned_to is null)), 0)::int;
end $$;

create or replace function public.chat_staff_list(p_scope text default 'all', p_status text default 'active', p_q text default null) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_q text := nullif(btrim(coalesce(p_q, '')), ''); v_rows jsonb;
begin
  perform public.chat_need_staff();
  select coalesce(jsonb_agg(to_jsonb(x) order by x.last_message_at desc), '[]'::jsonb) into v_rows from (
    select c.id, c.full_name, c.email, c.topic, c.status, c.assigned_to, s.full_name as assigned_name, c.staff_unread,
           c.last_message_at, c.last_message_preview, c.created_at, c.rating,
           coalesce(c.guest_seen_at > now() - interval '15 seconds', false) as guest_online
      from public.chat_conversations c left join public.staff_profiles s on s.id = c.assigned_to
     where (p_scope = 'all' or (p_scope = 'mine' and c.assigned_to = auth.uid()) or (p_scope = 'unassigned' and c.assigned_to is null))
       and (p_status = 'all' or (p_status = 'active' and c.status <> 'closed') or (p_status = 'closed' and c.status = 'closed'))
       and (v_q is null or c.full_name ilike '%' || v_q || '%' or c.email ilike '%' || v_q || '%' or c.topic ilike '%' || v_q || '%' or c.last_message_preview ilike '%' || v_q || '%')
     order by c.last_message_at desc limit 100) x;
  return jsonb_build_object('rows', v_rows,
    'counts', jsonb_build_object(
      'mine', (select count(*) from public.chat_conversations where status <> 'closed' and assigned_to = auth.uid()),
      'unassigned', (select count(*) from public.chat_conversations where status <> 'closed' and assigned_to is null),
      'all', (select count(*) from public.chat_conversations where status <> 'closed')));
end $$;

create or replace function public.chat_staff_get(p_id uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c public.chat_conversations; v_name text;
begin
  perform public.chat_need_staff();
  select * into c from public.chat_conversations where id = p_id;
  if not found then raise exception 'not_found'; end if;
  if c.staff_unread > 0 then update public.chat_conversations set staff_unread = 0 where id = c.id; end if;
  select full_name into v_name from public.staff_profiles where id = c.assigned_to;
  return jsonb_build_object(
    'conversation', jsonb_build_object('id', c.id, 'full_name', c.full_name, 'email', c.email, 'phone', c.phone, 'topic', c.topic,
      'page_path', c.page_path, 'status', c.status, 'assigned_to', c.assigned_to, 'assigned_name', v_name, 'enquiry_id', c.enquiry_id,
      'rating', c.rating, 'rating_note', c.rating_note, 'created_at', c.created_at, 'closed_at', c.closed_at,
      'guest_typing', coalesce(c.guest_typing_at > now() - interval '5 seconds', false),
      'guest_online', coalesce(c.guest_seen_at > now() - interval '15 seconds', false)),
    'messages', (select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'sender', m.sender, 'body', m.body, 'internal', m.internal,
        'created_at', m.created_at, 'staff_name', s.full_name) order by m.created_at), '[]'::jsonb)
      from public.chat_messages m left join public.staff_profiles s on s.id = m.staff_id where m.conversation_id = c.id));
end $$;

create or replace function public.chat_staff_send(p_id uuid, p_body text, p_internal boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c public.chat_conversations; v_body text := public.chat_clean(p_body, 2000); v_me text; v_msg public.chat_messages;
begin
  perform public.chat_need_staff();
  select * into c from public.chat_conversations where id = p_id;
  if not found then raise exception 'not_found'; end if;
  if char_length(v_body) < 1 then raise exception 'message_required'; end if;
  if c.status = 'closed' and not p_internal then raise exception 'chat_closed'; end if;
  select full_name into v_me from public.staff_profiles where id = auth.uid();
  if p_internal then
    insert into public.chat_messages(conversation_id, sender, staff_id, body, internal) values (c.id, 'staff', auth.uid(), v_body, true) returning * into v_msg;
  else
    if c.assigned_to is null then
      update public.chat_conversations set assigned_to = auth.uid() where id = c.id;
      insert into public.chat_messages(conversation_id, sender, body) values (c.id, 'system', split_part(coalesce(v_me, 'A team member'), ' ', 1) || ' has joined the chat.');
    end if;
    insert into public.chat_messages(conversation_id, sender, staff_id, body) values (c.id, 'staff', auth.uid(), v_body) returning * into v_msg;
    update public.chat_conversations set status = 'pending', guest_unread = guest_unread + 1, staff_unread = 0, last_message_at = now(),
      last_message_preview = left(v_body, 140), staff_typing_at = null where id = c.id;
  end if;
  insert into public.chat_presence(staff_id, last_seen) values (auth.uid(), now()) on conflict (staff_id) do update set last_seen = now();
  return jsonb_build_object('id', v_msg.id);
end $$;

create or replace function public.chat_staff_assign(p_id uuid, p_staff uuid default null) returns void
language plpgsql security definer set search_path = public as $$
declare v_name text;
begin
  perform public.chat_need_staff();
  if p_staff is not null then
    select full_name into v_name from public.staff_profiles where id = p_staff and active;
    if v_name is null then raise exception 'user_not_found'; end if;
  end if;
  update public.chat_conversations set assigned_to = p_staff where id = p_id;
  if not found then raise exception 'not_found'; end if;
  if p_staff is not null then
    insert into public.chat_messages(conversation_id, sender, body) values (p_id, 'system', split_part(v_name, ' ', 1) || ' is now assisting you.');
  end if;
end $$;

create or replace function public.chat_staff_status(p_id uuid, p_status text) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.chat_need_staff();
  if p_status not in ('open', 'closed') then raise exception 'invalid_status'; end if;
  if p_status = 'closed' then
    update public.chat_conversations set status = 'closed', closed_at = now(), last_message_at = now(), last_message_preview = 'Chat closed by our team' where id = p_id and status <> 'closed';
    if found then insert into public.chat_messages(conversation_id, sender, body) values (p_id, 'system', 'This chat was closed by our team. Thank you for contacting Wetravels Nusuk Services.'); end if;
  else
    update public.chat_conversations set status = 'open', closed_at = null where id = p_id and status = 'closed';
    if found then insert into public.chat_messages(conversation_id, sender, body) values (p_id, 'system', 'This chat was reopened by our team.'); end if;
  end if;
end $$;

create or replace function public.chat_staff_typing(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.chat_need_staff();
  update public.chat_conversations set staff_typing_at = now() where id = p_id and status <> 'closed';
end $$;

create or replace function public.chat_staff_settings() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v jsonb;
begin
  perform public.chat_need_staff();
  select value into v from public.app_settings where key = 'live_chat';
  return jsonb_build_object('enabled', coalesce((v->>'enabled')::boolean, true), 'greeting', coalesce(v->>'greeting', ''));
end $$;

create or replace function public.chat_staff_set_settings(p_enabled boolean, p_greeting text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform public.chat_need_staff();
  insert into public.app_settings(key, value, updated_by, updated_at)
  values ('live_chat', jsonb_build_object('enabled', p_enabled, 'greeting', coalesce(public.chat_clean(p_greeting, 300), '')), auth.uid(), now())
  on conflict (key) do update set value = excluded.value, updated_by = excluded.updated_by, updated_at = now();
end $$;

-- 7. Grants -------------------------------------------------------------
revoke all on function public.chat_need_staff() from public, anon, authenticated;
grant execute on function public.chat_public_config() to anon, authenticated;
grant execute on function public.chat_start(jsonb) to anon, authenticated;
grant execute on function public.chat_guest_get(text) to anon, authenticated;
grant execute on function public.chat_guest_send(text, text) to anon, authenticated;
grant execute on function public.chat_guest_typing(text) to anon, authenticated;
grant execute on function public.chat_guest_end(text, int, text) to anon, authenticated;
grant execute on function public.chat_staff_heartbeat() to authenticated;
grant execute on function public.chat_staff_unread() to authenticated;
grant execute on function public.chat_staff_list(text, text, text) to authenticated;
grant execute on function public.chat_staff_get(uuid) to authenticated;
grant execute on function public.chat_staff_send(uuid, text, boolean) to authenticated;
grant execute on function public.chat_staff_assign(uuid, uuid) to authenticated;
grant execute on function public.chat_staff_status(uuid, text) to authenticated;
grant execute on function public.chat_staff_typing(uuid) to authenticated;
grant execute on function public.chat_staff_settings() to authenticated;
grant execute on function public.chat_staff_set_settings(boolean, text) to authenticated;
