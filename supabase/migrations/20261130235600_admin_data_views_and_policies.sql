-- Admin-only operational views and privacy-preserving profile access.
-- Adds fields/tables without removing or rewriting existing records.

alter table public.profiles
  add column if not exists account_status text not null default 'active'
  check (account_status in ('active', 'suspended'));

alter table public.listings
  add column if not exists report_count integer not null default 0
  check (report_count >= 0);

create table if not exists public.listing_reports (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid not null references public.listings (id) on delete restrict,
  reported_by uuid not null references public.profiles (id) on delete restrict,
  reason text not null check (char_length(btrim(reason)) between 5 and 500),
  status text not null default 'open' check (status in ('open', 'reviewed')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles (id) on delete set null
);

create index if not exists listing_reports_status_idx on public.listing_reports (status, created_at desc);
alter table public.listing_reports enable row level security;

drop policy if exists listing_reports_create_verified_student on public.listing_reports;
create policy listing_reports_create_verified_student on public.listing_reports
for insert to authenticated with check (
  reported_by = auth.uid()
  and public.is_campusloop_student()
  and exists (
    select 1 from public.listings l
    where l.id = listing_id and l.listing_status = 'active' and l.moderation_status = 'approved'
  )
);

drop policy if exists listing_reports_read_reporter_or_admin on public.listing_reports;
create policy listing_reports_read_reporter_or_admin on public.listing_reports
for select to authenticated using (reported_by = auth.uid() or public.is_campusloop_admin());

drop policy if exists listing_reports_admin_update on public.listing_reports;
create policy listing_reports_admin_update on public.listing_reports
for update to authenticated using (public.is_campusloop_admin())
with check (public.is_campusloop_admin());

grant select, insert, update on public.listing_reports to authenticated;

drop policy if exists profiles_read_authenticated on public.profiles;
create policy profiles_read_authenticated on public.profiles
for select to authenticated using (
  id = auth.uid()
  or public.is_campusloop_admin()
  or exists (
    select 1 from public.bookings b
    where auth.uid() in (b.renter_id, b.owner_id)
      and public.profiles.id in (b.renter_id, b.owner_id)
  )
  or exists (
    select 1 from public.conversations c
    where auth.uid() in (c.participant_one_id, c.participant_two_id)
      and public.profiles.id in (c.participant_one_id, c.participant_two_id)
  )
);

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
      and p.account_status = 'active'
      and u.email ~* '^[^@[:space:]]+@stu\.upes\.ac\.in$'
  );
$$;

create or replace function public.is_campusloop_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid()
      and p.role = 'admin'
      and p.account_status = 'active'
  );
$$;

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
      or new.verified_at is distinct from old.verified_at
      or new.account_status is distinct from old.account_status then
      raise exception 'Only an administrator can change profile role, verification, or account status.'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

create or replace view public.admin_user_profiles
with (security_barrier = true)
as
select
  p.id,
  p.full_name,
  u.email,
  p.university,
  p.role,
  p.verification_status,
  p.account_status,
  p.created_at,
  p.updated_at
from public.profiles p
join auth.users u on u.id = p.id
where public.is_campusloop_admin();

grant select on public.admin_user_profiles to authenticated;

create or replace function public.get_admin_dashboard_stats()
returns table (
  registered_students bigint,
  verified_students bigint,
  active_listings bigint,
  active_rentals bigint,
  completed_rentals bigint,
  gross_merchandise_value numeric,
  platform_commission_revenue numeric,
  lender_earnings numeric,
  outstanding_refundable_deposits numeric,
  average_rating numeric,
  total_reviews bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_campusloop_admin() then
    raise exception 'Administrator access required.' using errcode = '42501';
  end if;

  return query
  select
    (select count(*) from public.profiles p where p.role = 'student'),
    (select count(*) from public.profiles p where p.role = 'student' and p.verification_status = 'verified'),
    (select count(*) from public.listings l where l.listing_status = 'active' and l.moderation_status = 'approved'),
    (select count(*) from public.bookings b where b.status in ('confirmed', 'ready_for_pickup', 'active_rental', 'return_requested')),
    (select count(*) from public.bookings b where b.status = 'completed'),
    coalesce((select sum(t.rental_charge) from public.transactions t where t.transaction_type = 'settlement' and t.status in ('settled', 'simulated_settlement')), 0),
    coalesce((select sum(t.commission_amount) from public.transactions t where t.transaction_type = 'settlement' and t.status in ('settled', 'simulated_settlement')), 0),
    coalesce((select sum(t.lender_earnings) from public.transactions t where t.transaction_type = 'settlement' and t.status in ('settled', 'simulated_settlement')), 0),
    greatest(
      0,
      coalesce((select sum(t.security_deposit) from public.transactions t where t.transaction_type = 'payment' and t.status in ('succeeded', 'simulated_success')), 0)
      - coalesce((select sum(t.deposit_refunded) from public.transactions t where t.transaction_type = 'refund' and t.status in ('refunded', 'simulated_refund')), 0)
    ),
    (select avg(r.rating)::numeric(3, 2) from public.reviews r),
    (select count(*) from public.reviews);
end;
$$;

revoke all on function public.get_admin_dashboard_stats() from public;
grant execute on function public.get_admin_dashboard_stats() to authenticated;
