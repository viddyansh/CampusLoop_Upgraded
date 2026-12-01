create or replace function public.resolve_booking_dispute(
  p_booking_id uuid,
  p_decision text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  booking_row public.bookings%rowtype;
  resolution_time timestamptz := now();
begin
  if not public.is_campusloop_admin() then
    raise exception 'Administrator access required.' using errcode = '42501';
  end if;
  if p_decision is null or p_decision not in ('complete', 'refund') then
    raise exception 'Unsupported dispute decision.' using errcode = '22023';
  end if;

  select * into booking_row
  from public.bookings
  where id = p_booking_id
  for update;

  if not found or booking_row.status <> 'disputed' then
    raise exception 'The booking is not awaiting dispute resolution.' using errcode = 'P0002';
  end if;

  if p_decision = 'complete' then
    insert into public.transactions (
      booking_id, idempotency_key, transaction_type, status, payment_provider,
      amount, rental_charge, security_deposit, commission_amount, lender_earnings
    ) values (
      booking_row.id, booking_row.id::text || ':dispute:settlement',
      'settlement', 'simulated_settlement', 'simulated',
      booking_row.lender_earnings, booking_row.rental_charge,
      booking_row.security_deposit, booking_row.commission_amount,
      booking_row.lender_earnings
    ) on conflict (idempotency_key) do nothing;

    if booking_row.security_deposit > 0 then
      insert into public.transactions (
        booking_id, idempotency_key, transaction_type, refund_type, status,
        payment_provider, amount, rental_charge, security_deposit,
        deposit_refunded, commission_amount, lender_earnings
      ) values (
        booking_row.id, booking_row.id::text || ':dispute:deposit-refund',
        'refund', 'deposit', 'simulated_refund', 'simulated',
        booking_row.security_deposit, 0, booking_row.security_deposit,
        booking_row.security_deposit, 0, 0
      ) on conflict (idempotency_key) do nothing;
    end if;

    update public.bookings
    set status = 'completed',
        payment_status = 'settled_and_refunded',
        dispute_resolved_at = resolution_time,
        updated_at = resolution_time
    where id = booking_row.id;

    insert into public.booking_events (booking_id, actor_id, actor_role, status, message)
    values (booking_row.id, auth.uid(), 'admin', 'completed', 'Administrator resolved dispute; simulated lender settlement and deposit refund recorded.');

    insert into public.notifications (booking_id, recipient_id, notification_type, message)
    values
      (booking_row.id, booking_row.renter_id, 'dispute_resolved', 'The dispute was resolved. The rental was completed and the refundable deposit was recorded as returned.'),
      (booking_row.id, booking_row.owner_id, 'dispute_resolved', 'The dispute was resolved. Simulated lender earnings were recorded.');
  else
    insert into public.transactions (
      booking_id, idempotency_key, transaction_type, refund_type, status,
      payment_provider, amount, rental_charge, security_deposit,
      deposit_refunded, commission_amount, lender_earnings
    ) values (
      booking_row.id, booking_row.id::text || ':dispute:full-refund',
      'refund', 'full', 'simulated_refund', 'simulated',
      booking_row.total_payable, booking_row.rental_charge,
      booking_row.security_deposit, booking_row.security_deposit, 0, 0
    ) on conflict (idempotency_key) do nothing;

    update public.bookings
    set status = 'cancelled',
        payment_status = 'refunded',
        dispute_resolved_at = resolution_time,
        updated_at = resolution_time
    where id = booking_row.id;

    insert into public.booking_events (booking_id, actor_id, actor_role, status, message)
    values (booking_row.id, auth.uid(), 'admin', 'cancelled', 'Administrator resolved dispute with a simulated full refund.');

    insert into public.notifications (booking_id, recipient_id, notification_type, message)
    values
      (booking_row.id, booking_row.renter_id, 'dispute_resolved', 'The dispute was resolved with a simulated full refund.'),
      (booking_row.id, booking_row.owner_id, 'dispute_resolved', 'The dispute was resolved with a simulated full refund.');
  end if;
end;
$$;

revoke all on function public.resolve_booking_dispute(uuid, text) from public;
grant execute on function public.resolve_booking_dispute(uuid, text) to authenticated;
