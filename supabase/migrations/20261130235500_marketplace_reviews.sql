-- Public marketplace projection and customer reviews.
-- This migration is additive and does not remove or rewrite existing records.

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references public.bookings (id) on delete restrict,
  listing_id uuid not null references public.listings (id) on delete restrict,
  reviewer_id uuid not null references public.profiles (id) on delete restrict,
  reviewee_id uuid not null references public.profiles (id) on delete restrict,
  rating smallint not null check (rating between 1 and 5),
  body text not null check (char_length(btrim(body)) between 1 and 1000),
  created_at timestamptz not null default now(),
  check (reviewer_id <> reviewee_id)
);

create index if not exists reviews_listing_idx on public.reviews (listing_id, created_at desc);
create index if not exists reviews_reviewee_idx on public.reviews (reviewee_id, created_at desc);

alter table public.reviews enable row level security;

drop policy if exists reviews_read_public on public.reviews;
create policy reviews_read_public on public.reviews
for select to anon, authenticated using (true);

drop policy if exists reviews_create_completed_rental on public.reviews;
create policy reviews_create_completed_rental on public.reviews
for insert to authenticated with check (
  reviewer_id = auth.uid()
  and exists (
    select 1
    from public.bookings b
    where b.id = booking_id
      and b.listing_id = listing_id
      and b.renter_id = auth.uid()
      and b.owner_id = reviewee_id
      and b.status = 'completed'
  )
);

drop policy if exists reviews_admin_all on public.reviews;
create policy reviews_admin_all on public.reviews
for all to authenticated using (public.is_campusloop_admin())
with check (public.is_campusloop_admin());

grant select on public.reviews to anon, authenticated;
grant insert, update, delete on public.reviews to authenticated;

create or replace view public.marketplace_listings
with (security_barrier = true)
as
select
  l.id,
  l.owner_id,
  l.name,
  l.category,
  l.description,
  l.condition,
  l.image_path,
  l.hourly_price,
  l.daily_price,
  l.weekly_price,
  l.security_deposit,
  l.availability_start,
  l.availability_end,
  l.pickup_location,
  l.rental_rules,
  l.listing_status,
  l.created_at,
  l.updated_at,
  p.full_name as owner_full_name,
  p.avatar_path as owner_avatar_path,
  (p.verification_status = 'verified') as owner_verified,
  review_stats.average_rating,
  coalesce(review_stats.review_count, 0)::integer as review_count
from public.listings l
join public.profiles p on p.id = l.owner_id
left join lateral (
  select avg(r.rating)::numeric(3, 2) as average_rating, count(*)::integer as review_count
  from public.reviews r
  where r.listing_id = l.id
) review_stats on true
where l.listing_status = 'active'
  and l.moderation_status = 'approved';

grant select on public.marketplace_listings to anon, authenticated;

drop policy if exists platform_settings_read_public on public.platform_settings;
create policy platform_settings_read_public on public.platform_settings
for select to anon, authenticated using (true);

grant select on public.platform_settings to anon;

drop policy if exists listings_read_conversation_participants on public.listings;
create policy listings_read_conversation_participants on public.listings
for select to authenticated using (
  exists (
    select 1
    from public.conversations c
    where c.listing_id = id
      and auth.uid() in (c.participant_one_id, c.participant_two_id)
  )
);

create or replace function public.get_marketplace_stats()
returns table (active_listings bigint, completed_rentals bigint, total_reviews bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select
    (select count(*) from public.listings where listing_status = 'active' and moderation_status = 'approved'),
    (select count(*) from public.bookings where status = 'completed'),
    (select count(*) from public.reviews);
$$;

revoke all on function public.get_marketplace_stats() from public;
grant execute on function public.get_marketplace_stats() to anon, authenticated;
