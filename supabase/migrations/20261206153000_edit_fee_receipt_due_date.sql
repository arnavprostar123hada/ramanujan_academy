create or replace function public.update_fee_payment_receipt_due_date(
  p_payment_id uuid,
  p_next_installment_due_date date,
  p_reason text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public, auth
as $function$
declare
  v_actor uuid := auth.uid();
  v_payment public.fee_payments%rowtype;
  v_before jsonb;
begin
  if v_actor is null or not public.is_admin_or_owner() then
    raise exception 'Only an authenticated owner/admin may edit a saved receipt' using errcode = '42501';
  end if;

  if p_payment_id is null then
    raise exception 'Payment receipt is required' using errcode = '22023';
  end if;

  select * into v_payment
  from public.fee_payments
  where id = p_payment_id
  for update;

  if not found then
    raise exception 'Payment receipt not found' using errcode = 'P0002';
  end if;

  v_before := jsonb_build_object(
    'receipt_number', v_payment.receipt_number,
    'payment_date', v_payment.payment_date,
    'amount', v_payment.amount,
    'next_installment_due_date', v_payment.next_installment_due_date
  );

  update public.fee_payments
  set next_installment_due_date = p_next_installment_due_date
  where id = p_payment_id
  returning * into v_payment;

  insert into public.finance_audit_log (
    actor_user_id, action, entity_type, entity_id, before_data, after_data, reason
  ) values (
    v_actor,
    'edit_fee_receipt_due_date',
    'fee_payments',
    v_payment.id,
    v_before,
    jsonb_build_object(
      'receipt_number', v_payment.receipt_number,
      'payment_date', v_payment.payment_date,
      'amount', v_payment.amount,
      'next_installment_due_date', v_payment.next_installment_due_date
    ),
    coalesce(nullif(btrim(p_reason), ''), 'Updated next instalment due date on saved receipt')
  );

  return jsonb_build_object(
    'success', true,
    'payment_id', v_payment.id,
    'receipt_number', v_payment.receipt_number,
    'next_installment_due_date', v_payment.next_installment_due_date
  );
end;
$function$;

revoke all on function public.update_fee_payment_receipt_due_date(uuid, date, text) from public;
grant execute on function public.update_fee_payment_receipt_due_date(uuid, date, text) to authenticated;
