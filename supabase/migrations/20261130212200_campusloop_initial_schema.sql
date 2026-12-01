-- CampusLoop initial schema for Supabase.
-- Rental amounts and deposits are INR. Deposits are stored separately and are never commission revenue.
-- Do not store passwords, card numbers, UPI PINs, identity documents, or plaintext OTPs in these tables.

create extension if not exists btree_gist;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null check (char_length(btrim(full_name)) between 2 and 120),
  university text not null default 'UPES Dehradun',
  avatar_path text,
  role text not null default 'student' check (role in ('student', 'admin')),
  verification_status text not null default 'pending' check (verification_status in ('pending', 'verified', 'rejected')),
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.platform_settings (
  id boolean primary key default true check (id),
  commission_percent numeric(4, 2) not null default 5.00 check (commission_percent between 3.00 and 5.00),
  currency text not null default 'INR' check (currency = 'INR'),
  updated_at timestamptz not null default now()
);

insert into public.platform_settings (id, commission_percent, currency)
values (true, 5.00, 'INR')
on conflict (id) do nothing;

create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete restrict,
  name text not null check (char_length(btrim(name)) between 2 and 120),
  category text not null check (category in ('tech', 'music', 'apparel', 'outdoor')),
  description text not null check (char_length(btrim(description)) between 2 and 3000),
  condition text not null,
  image_path text not null,
  hourly_price numeric(12, 2) check (hourly_price is null or hourly_price > 0),
  daily_price numeric(12, 2) not null check (daily_price > 0),
  weekly_price numeric(12, 2) check (weekly_price is null or weekly_price > 0),
  security_deposit numeric(12, 2) not null default 0 check (security_deposit >= 0),
  availability_start date,
  availability_end date,
  pickup_location text not null,
  rental_rules text[] not null default '{}',
  listing_status text not null default 'active' check (listing_status in ('active', 'paused', 'removed')),
  moderation_status text not null default 'pending' check (moderation_status in ('pending', 'approved', 'rejected')),
  moderation_note text,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (availability_end is null or availability_start is null or availability_end >= availability_start)
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  request_key text not null,
  listing_id uuid not null references public.listings (id) on delete restrict,
  renter_id uuid not null references public.profiles (id) on delete restrict,
  owner_id uuid not null references public.profiles (id) on delete restrict,
  listing_name_snapshot text not null,
  listing_image_path_snapshot text not null,
  plan text not null check (plan in ('hourly', 'daily', 'weekly')),
  duration_count integer not null check (duration_count > 0),
  duration_label text not null,
  start_at timestamptz not null,
  end_at timestamptz not null,
  pickup_location text not null,
  rate numeric(12, 2) not null check (rate > 0),
  rental_charge numeric(12, 2) not null check (rental_charge > 0),
  security_deposit numeric(12, 2) not null check (security_deposit >= 0),
  total_payable numeric(12, 2) not null,
  commission_percent numeric(4, 2) not null check (commission_percent between 3.00 and 5.00),
  commission_amount numeric(12, 2) not null check (commission_amount >= 0),
  lender_earnings numeric(12, 2) not null check (lender_earnings >= 0),
  currency text not null default 'INR' check (currency = 'INR'),
  status text not null default 'pending_payment'
    check (status in ('pending_payment', 'pending_approval', 'confirmed', 'ready_for_pickup', 'active_rental', 'return_requested', 'completed', 'cancelled', 'rejected', 'disputed', 'expired')),
  payment_status text not null default 'unpaid'
    check (payment_status in ('unpaid', 'paid', 'held_dispute', 'refunded', 'settled_and_refunded')),
  payment_method text check (payment_method is null or payment_method in ('upi', 'debit_card', 'credit_card')),
  expires_at timestamptz not null,
  handover_otp_hash text,
  return_otp_hash text,
  return_condition text,
  dispute_reason text,
  dispute_raised_by uuid references public.profiles (id) on delete set null,
  dispute_created_at timestamptz,
  dispute_resolved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (renter_id, request_key),
  check (renter_id <> owner_id),
  check (start_at < end_at),
  check (total_payable = rental_charge + security_deposit),
  check (lender_earnings = rental_charge - commission_amount)
);

alter table public.bookings
  drop constraint if exists bookings_no_overlapping_reservations;

alter table public.bookings
  add constraint bookings_no_overlapping_reservations
  exclude using gist (
    listing_id with =,
    tstzrange(start_at, end_at, '[)') with &&
  )
  where (status in ('pending_payment', 'pending_approval', 'confirmed', 'ready_for_pickup', 'active_rental', 'return_requested', 'disputed'));

create table if not exists public.booking_events (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  actor_role text not null check (actor_role in ('renter', 'owner', 'admin', 'system')),
  status text not null,
  message text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings (id) on delete restrict,
  idempotency_key text not null unique,
  transaction_type text not null check (transaction_type in ('payment', 'refund', 'settlement')),
  refund_type text check (refund_type is null or refund_type in ('full', 'deposit')),
  status text not null check (status in ('pending', 'succeeded', 'failed', 'refunded', 'settled', 'simulated_success', 'simulated_refund', 'simulated_settlement')),
  payment_provider text not null default 'simulated',
  provider_reference text,
  payment_method text check (payment_method is null or payment_method in ('upi', 'debit_card', 'credit_card')),
  amount numeric(12, 2) not null check (amount >= 0),
  rental_charge numeric(12, 2) not null check (rental_charge >= 0),
  security_deposit numeric(12, 2) not null check (security_deposit >= 0),
  deposit_refunded numeric(12, 2) not null default 0 check (deposit_refunded between 0 and security_deposit),
  commission_amount numeric(12, 2) not null default 0 check (commission_amount between 0 and rental_charge),
  lender_earnings numeric(12, 2) not null default 0 check (lender_earnings between 0 and rental_charge),
  currency text not null default 'INR' check (currency = 'INR'),
  created_at timestamptz not null default now(),
  check (transaction_type <> 'refund' or refund_type is not null)
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid references public.bookings (id) on delete cascade,
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  notification_type text not null
    check (notification_type in ('booking_requested', 'booking_accepted', 'booking_rejected', 'pickup_reminder', 'return_reminder', 'rental_completed', 'deposit_refunded', 'booking_cancelled', 'payment_refunded', 'return_otp', 'dispute_raised', 'dispute_resolved')),
  message text not null,
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create table if not exists public.wishlists (
  user_id uuid not null references public.profiles (id) on delete cascade,
  listing_id uuid not null references public.listings (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, listing_id)
);

create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete restrict,
  participant_one_id uuid not null references public.profiles (id) on delete restrict,
  participant_two_id uuid not null references public.profiles (id) on delete restrict,
  created_by uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  check (participant_one_id < participant_two_id),
  check (created_by = participant_one_id or created_by = participant_two_id),
  unique (listing_id, participant_one_id, participant_two_id)
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete restrict,
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create table if not exists public.conversation_blocks (
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  blocker_id uuid not null references public.profiles (id) on delete cascade,
  blocked_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (conversation_id, blocker_id),
  check (blocker_id <> blocked_id)
);

create table if not exists public.conversation_reports (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  reported_by uuid not null references public.profiles (id) on delete restrict,
  reason text not null check (char_length(btrim(reason)) between 5 and 500),
  status text not null default 'open' check (status in ('open', 'reviewed')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles (id) on delete set null
);

create index if not exists listings_owner_idx on public.listings (owner_id);
create index if not exists listings_discovery_idx on public.listings (moderation_status, listing_status, category, created_at desc);
create index if not exists bookings_renter_idx on public.bookings (renter_id, created_at desc);
create index if not exists bookings_owner_idx on public.bookings (owner_id, created_at desc);
create index if not exists bookings_listing_status_idx on public.bookings (listing_id, status);
create index if not exists booking_events_booking_idx on public.booking_events (booking_id, created_at);
create index if not exists transactions_booking_idx on public.transactions (booking_id, created_at);
create index if not exists notifications_recipient_idx on public.notifications (recipient_id, created_at desc);
create index if not exists conversations_participant_one_idx on public.conversations (participant_one_id, created_at desc);
create index if not exists conversations_participant_two_idx on public.conversations (participant_two_id, created_at desc);
create index if not exists messages_conversation_idx on public.messages (conversation_id, created_at);
create index if not exists conversation_reports_status_idx on public.conversation_reports (status, created_at desc);

create or replace function public.is_campusloop_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
      and verification_status = 'verified'
  );
$$;

revoke all on function public.is_campusloop_admin() from public;
grant execute on function public.is_campusloop_admin() to authenticated;

create or replace function public.is_campusloop_student()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles p
    join auth.users u on u.id = p.id
    where p.id = auth.uid()
      and p.role = 'student'
      and p.verification_status = 'verified'
      and u.email ~* '^[^@[:space:]]+@stu\.upes\.ac\.in$'
  );
$$;

revoke all on function public.is_campusloop_student() from public;
grant execute on function public.is_campusloop_student() to authenticated;

create or replace function public.enforce_upes_student_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email is null or new.email !~* '^[^@[:space:]]+@stu\.upes\.ac\.in$' then
    raise exception 'Use a valid UPES student email ending with @stu.upes.ac.in.'
      using errcode = '23514';
  end if;
  return new;
end;
$$;

drop trigger if exists campusloop_validate_student_email_insert on auth.users;
create trigger campusloop_validate_student_email_insert
before insert on auth.users
for each row execute function public.enforce_upes_student_email();

drop trigger if exists campusloop_validate_student_email_update on auth.users;
create trigger campusloop_validate_student_email_update
before update of email on auth.users
for each row execute function public.enforce_upes_student_email();

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  profile_name text;
begin
  profile_name := coalesce(
    nullif(btrim(new.raw_user_meta_data ->> 'full_name'), ''),
    split_part(new.email, '@', 1)
  );

  insert into public.profiles (id, full_name, university, role, verification_status)
  values (new.id, profile_name, 'UPES Dehradun', 'student', 'pending')
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists campusloop_create_profile on auth.users;
create trigger campusloop_create_profile
after insert on auth.users
for each row execute function public.handle_new_auth_user();

create or replace function public.protect_profile_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is not null and not public.is_campusloop_admin() then
    if new.id is distinct from old.id
      or new.role is distinct from old.role
      or new.verification_status is distinct from old.verification_status
      or new.verified_at is distinct from old.verified_at then
      raise exception 'Only an administrator can change profile role or verification fields.'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.protect_listing_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if auth.uid() is not null and new.owner_id <> auth.uid() then
      raise exception 'A student can only create their own listing.'
        using errcode = '42501';
    end if;
    new.moderation_status := 'pending';
    new.moderation_note := null;
    new.approved_at := null;
  elsif auth.uid() is not null and not public.is_campusloop_admin() then
    if new.owner_id is distinct from old.owner_id
      or new.moderation_status is distinct from old.moderation_status
      or new.moderation_note is distinct from old.moderation_note
      or new.approved_at is distinct from old.approved_at then
      raise exception 'Only an administrator can change listing moderation fields.'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

create or replace function public.prepare_booking()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  listing_row public.listings%rowtype;
  commission_rate numeric(4, 2);
  hours_rented numeric;
begin
  if auth.uid() is not null and new.renter_id <> auth.uid() then
    raise exception 'A student can only create a booking for themselves.'
      using errcode = '42501';
  end if;

  select * into listing_row
  from public.listings
  where id = new.listing_id
    and listing_status = 'active'
    and moderation_status = 'approved'
  for share;

  if not found then
    raise exception 'This listing is not available for booking.'
      using errcode = '23514';
  end if;

  if listing_row.owner_id = new.renter_id then
    raise exception 'You cannot rent your own listing.'
      using errcode = '23514';
  end if;

  if new.start_at is null or new.end_at is null or new.start_at >= new.end_at then
    raise exception 'Choose valid rental start and end times.'
      using errcode = '23514';
  end if;

  if listing_row.availability_start is not null and new.start_at::date < listing_row.availability_start then
    raise exception 'The requested rental starts before listing availability.'
      using errcode = '23514';
  end if;
  if listing_row.availability_end is not null and new.end_at::date > listing_row.availability_end then
    raise exception 'The requested rental ends after listing availability.'
      using errcode = '23514';
  end if;

  hours_rented := extract(epoch from (new.end_at - new.start_at)) / 3600;
  new.duration_count := greatest(1, ceil(hours_rented / case new.plan
    when 'hourly' then 1
    when 'daily' then 24
    when 'weekly' then 168
  end)::integer);

  new.rate := case new.plan
    when 'hourly' then listing_row.hourly_price
    when 'daily' then listing_row.daily_price
    when 'weekly' then listing_row.weekly_price
  end;
  if new.rate is null or new.rate <= 0 then
    raise exception 'The selected rental plan is not available.'
      using errcode = '23514';
  end if;

  update public.bookings
  set status = 'expired', updated_at = now()
  where listing_id = new.listing_id
    and status = 'pending_payment'
    and expires_at <= now();

  select commission_percent into commission_rate
  from public.platform_settings
  where id = true;
  commission_rate := coalesce(commission_rate, 5.00);

  new.owner_id := listing_row.owner_id;
  new.listing_name_snapshot := listing_row.name;
  new.listing_image_path_snapshot := listing_row.image_path;
  new.pickup_location := coalesce(nullif(btrim(new.pickup_location), ''), listing_row.pickup_location);
  new.security_deposit := listing_row.security_deposit;
  new.rental_charge := round(new.rate * new.duration_count, 2);
  new.commission_percent := commission_rate;
  new.commission_amount := round(new.rental_charge * commission_rate / 100, 2);
  new.lender_earnings := new.rental_charge - new.commission_amount;
  new.total_payable := new.rental_charge + new.security_deposit;
  new.currency := 'INR';
  new.status := 'pending_payment';
  new.payment_status := 'unpaid';
  new.payment_method := null;
  new.created_at := now();
  new.expires_at := now() + interval '15 minutes';
  new.handover_otp_hash := null;
  new.return_otp_hash := null;
  return new;
end;
$$;

create or replace function public.prevent_message_content_edits()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is not null and not public.is_campusloop_admin() and (
    new.id is distinct from old.id
    or new.conversation_id is distinct from old.conversation_id
    or new.sender_id is distinct from old.sender_id
    or new.body is distinct from old.body
    or new.created_at is distinct from old.created_at
  ) then
    raise exception 'Messages cannot be edited in this version.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create or replace function public.protect_notification_content()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is not null and not public.is_campusloop_admin() and (
    new.id is distinct from old.id
    or new.booking_id is distinct from old.booking_id
    or new.recipient_id is distinct from old.recipient_id
    or new.notification_type is distinct from old.notification_type
    or new.message is distinct from old.message
    or new.created_at is distinct from old.created_at
  ) then
    raise exception 'Students can only mark their own notifications as read.'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists profiles_protect_fields on public.profiles;
create trigger profiles_protect_fields before update on public.profiles
for each row execute function public.protect_profile_fields();

drop trigger if exists listings_protect_fields on public.listings;
create trigger listings_protect_fields before insert or update on public.listings
for each row execute function public.protect_listing_fields();

drop trigger if exists bookings_prepare_insert on public.bookings;
create trigger bookings_prepare_insert before insert on public.bookings
for each row execute function public.prepare_booking();

drop trigger if exists messages_protect_content on public.messages;
create trigger messages_protect_content before update on public.messages
for each row execute function public.prevent_message_content_edits();

drop trigger if exists notifications_protect_content on public.notifications;
create trigger notifications_protect_content before update on public.notifications
for each row execute function public.protect_notification_content();

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists listings_set_updated_at on public.listings;
create trigger listings_set_updated_at before update on public.listings
for each row execute function public.set_updated_at();

drop trigger if exists platform_settings_set_updated_at on public.platform_settings;
create trigger platform_settings_set_updated_at before update on public.platform_settings
for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.platform_settings enable row level security;
alter table public.listings enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_events enable row level security;
alter table public.transactions enable row level security;
alter table public.notifications enable row level security;
alter table public.wishlists enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;
alter table public.conversation_blocks enable row level security;
alter table public.conversation_reports enable row level security;

drop policy if exists profiles_read_authenticated on public.profiles;
create policy profiles_read_authenticated on public.profiles
for select to authenticated using (auth.uid() is not null);

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles
for update to authenticated using (id = auth.uid())
with check (id = auth.uid() and role = 'student');

drop policy if exists profiles_admin_all on public.profiles;
create policy profiles_admin_all on public.profiles
for all to authenticated using (public.is_campusloop_admin())
with check (public.is_campusloop_admin());

drop policy if exists platform_settings_read_authenticated on public.platform_settings;
create policy platform_settings_read_authenticated on public.platform_settings
for select to authenticated using (true);

drop policy if exists platform_settings_admin_write on public.platform_settings;
create policy platform_settings_admin_write on public.platform_settings
for all to authenticated using (public.is_campusloop_admin())
with check (public.is_campusloop_admin());

drop policy if exists listings_read_available_or_owned on public.listings;
create policy listings_read_available_or_owned on public.listings
for select to authenticated using (
  owner_id = auth.uid()
  or (listing_status = 'active' and moderation_status = 'approved')
  or public.is_campusloop_admin()
);

drop policy if exists listings_insert_owner on public.listings;
create policy listings_insert_owner on public.listings
for insert to authenticated with check (
  owner_id = auth.uid()
  and moderation_status = 'pending'
  and public.is_campusloop_student()
);

drop policy if exists listings_update_owner on public.listings;
create policy listings_update_owner on public.listings
for update to authenticated using (owner_id = auth.uid())
with check (owner_id = auth.uid());

drop policy if exists listings_admin_all on public.listings;
create policy listings_admin_all on public.listings
for all to authenticated using (public.is_campusloop_admin())
with check (public.is_campusloop_admin());

drop policy if exists bookings_read_parties on public.bookings;
create policy bookings_read_parties on public.bookings
for select to authenticated using (
  renter_id = auth.uid() or owner_id = auth.uid() or public.is_campusloop_admin()
);

drop policy if exists bookings_insert_renter on public.bookings;
create policy bookings_insert_renter on public.bookings
for insert to authenticated with check (
  renter_id = auth.uid()
  and status = 'pending_payment'
  and payment_status = 'unpaid'
  and public.is_campusloop_student()
);

drop policy if exists bookings_admin_all on public.bookings;
create policy bookings_admin_all on public.bookings
for all to authenticated using (public.is_campusloop_admin())
with check (public.is_campusloop_admin());

drop policy if exists booking_events_read_parties on public.booking_events;
create policy booking_events_read_parties on public.booking_events
for select to authenticated using (
  public.is_campusloop_admin()
  or exists (
    select 1 from public.bookings b
    where b.id = booking_id and (b.renter_id = auth.uid() or b.owner_id = auth.uid())
  )
);

drop policy if exists booking_events_admin_all on public.booking_events;
create policy booking_events_admin_all on public.booking_events
for all to authenticated using (public.is_campusloop_admin())
with check (public.is_campusloop_admin());

drop policy if exists transactions_read_parties on public.transactions;
create policy transactions_read_parties on public.transactions
for select to authenticated using (
  public.is_campusloop_admin()
  or exists (
    select 1 from public.bookings b
    where b.id = booking_id and (b.renter_id = auth.uid() or b.owner_id = auth.uid())
  )
);

drop policy if exists transactions_admin_all on public.transactions;
create policy transactions_admin_all on public.transactions
for all to authenticated using (public.is_campusloop_admin())
with check (public.is_campusloop_admin());

drop policy if exists notifications_read_recipient on public.notifications;
create policy notifications_read_recipient on public.notifications
for select to authenticated using (recipient_id = auth.uid() or public.is_campusloop_admin());

drop policy if exists notifications_update_recipient on public.notifications;
create policy notifications_update_recipient on public.notifications
for update to authenticated using (recipient_id = auth.uid())
with check (recipient_id = auth.uid());

drop policy if exists notifications_admin_all on public.notifications;
create policy notifications_admin_all on public.notifications
for all to authenticated using (public.is_campusloop_admin())
with check (public.is_campusloop_admin());

drop policy if exists wishlists_manage_own on public.wishlists;
create policy wishlists_manage_own on public.wishlists
for all to authenticated using (user_id = auth.uid())
with check (user_id = auth.uid());

drop policy if exists wishlists_admin_all on public.wishlists;
create policy wishlists_admin_all on public.wishlists
for all to authenticated using (public.is_campusloop_admin())
with check (public.is_campusloop_admin());

drop policy if exists conversations_read_participants on public.conversations;
create policy conversations_read_participants on public.conversations
for select to authenticated using (
  participant_one_id = auth.uid()
  or participant_two_id = auth.uid()
  or public.is_campusloop_admin()
);

drop policy if exists conversations_create_participants on public.conversations;
create policy conversations_create_participants on public.conversations
for insert to authenticated with check (
  (participant_one_id = auth.uid() or participant_two_id = auth.uid())
  and exists (
    select 1 from public.listings l
    where l.id = listing_id
      and l.owner_id in (participant_one_id, participant_two_id)
      and l.listing_status = 'active'
      and l.moderation_status = 'approved'
  )
);

drop policy if exists conversations_admin_all on public.conversations;
create policy conversations_admin_all on public.conversations
for all to authenticated using (public.is_campusloop_admin())
with check (public.is_campusloop_admin());

drop policy if exists messages_read_participants on public.messages;
create policy messages_read_participants on public.messages
for select to authenticated using (
  public.is_campusloop_admin()
  or exists (
    select 1 from public.conversations c
    where c.id = conversation_id
      and auth.uid() in (c.participant_one_id, c.participant_two_id)
  )
);

drop policy if exists messages_send_unblocked_participant on public.messages;
create policy messages_send_unblocked_participant on public.messages
for insert to authenticated with check (
  sender_id = auth.uid()
  and exists (
    select 1 from public.conversations c
    where c.id = conversation_id
      and auth.uid() in (c.participant_one_id, c.participant_two_id)
      and not exists (
        select 1 from public.conversation_blocks cb
        where cb.conversation_id = c.id
      )
  )
);

drop policy if exists messages_mark_read_by_recipient on public.messages;
create policy messages_mark_read_by_recipient on public.messages
for update to authenticated using (
  exists (
    select 1 from public.conversations c
    where c.id = conversation_id
      and auth.uid() in (c.participant_one_id, c.participant_two_id)
      and sender_id <> auth.uid()
  )
)
with check (
  exists (
    select 1 from public.conversations c
    where c.id = conversation_id
      and auth.uid() in (c.participant_one_id, c.participant_two_id)
      and sender_id <> auth.uid()
  )
);

drop policy if exists messages_admin_all on public.messages;
create policy messages_admin_all on public.messages
for all to authenticated using (public.is_campusloop_admin())
with check (public.is_campusloop_admin());

drop policy if exists conversation_blocks_read_participants on public.conversation_blocks;
create policy conversation_blocks_read_participants on public.conversation_blocks
for select to authenticated using (
  blocker_id = auth.uid()
  or blocked_id = auth.uid()
  or public.is_campusloop_admin()
);

drop policy if exists conversation_blocks_create_self on public.conversation_blocks;
create policy conversation_blocks_create_self on public.conversation_blocks
for insert to authenticated with check (
  blocker_id = auth.uid()
  and exists (
    select 1 from public.conversations c
    where c.id = conversation_id
      and auth.uid() in (c.participant_one_id, c.participant_two_id)
      and blocked_id in (c.participant_one_id, c.participant_two_id)
      and blocked_id <> auth.uid()
  )
);

drop policy if exists conversation_blocks_remove_self on public.conversation_blocks;
create policy conversation_blocks_remove_self on public.conversation_blocks
for delete to authenticated using (blocker_id = auth.uid());

drop policy if exists conversation_blocks_admin_all on public.conversation_blocks;
create policy conversation_blocks_admin_all on public.conversation_blocks
for all to authenticated using (public.is_campusloop_admin())
with check (public.is_campusloop_admin());

drop policy if exists conversation_reports_read_reporter_or_admin on public.conversation_reports;
create policy conversation_reports_read_reporter_or_admin on public.conversation_reports
for select to authenticated using (
  reported_by = auth.uid() or public.is_campusloop_admin()
);

drop policy if exists conversation_reports_create_participant on public.conversation_reports;
create policy conversation_reports_create_participant on public.conversation_reports
for insert to authenticated with check (
  reported_by = auth.uid()
  and exists (
    select 1 from public.conversations c
    where c.id = conversation_id
      and auth.uid() in (c.participant_one_id, c.participant_two_id)
  )
);

drop policy if exists conversation_reports_admin_all on public.conversation_reports;
create policy conversation_reports_admin_all on public.conversation_reports
for all to authenticated using (public.is_campusloop_admin())
with check (public.is_campusloop_admin());

grant select, insert, update, delete on
  public.profiles,
  public.platform_settings,
  public.listings,
  public.bookings,
  public.booking_events,
  public.transactions,
  public.notifications,
  public.wishlists,
  public.conversations,
  public.messages,
  public.conversation_blocks,
  public.conversation_reports
to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('listing-images', 'listing-images', true, 5242880, array['image/jpeg', 'image/png', 'image/webp']),
  ('profile-avatars', 'profile-avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists campusloop_images_read on storage.objects;
create policy campusloop_images_read on storage.objects
for select to authenticated using (bucket_id in ('listing-images', 'profile-avatars'));

drop policy if exists campusloop_images_upload_own_folder on storage.objects;
create policy campusloop_images_upload_own_folder on storage.objects
for insert to authenticated with check (
  bucket_id in ('listing-images', 'profile-avatars')
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists campusloop_images_update_own_folder on storage.objects;
create policy campusloop_images_update_own_folder on storage.objects
for update to authenticated using (
  bucket_id in ('listing-images', 'profile-avatars')
  and (storage.foldername(name))[1] = auth.uid()::text
)
with check (
  bucket_id in ('listing-images', 'profile-avatars')
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists campusloop_images_delete_own_folder on storage.objects;
create policy campusloop_images_delete_own_folder on storage.objects
for delete to authenticated using (
  bucket_id in ('listing-images', 'profile-avatars')
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- Create an approved UPES administrator account with Supabase Auth first, then run an
-- administrator-only statement like the one below in the Supabase SQL Editor:
-- update public.profiles
-- set role = 'admin', verification_status = 'verified', verified_at = now()
-- where id = (select id from auth.users where email = lower('admin@stu.upes.ac.in'));
