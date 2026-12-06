create or replace function public.update_student_next_due_date(
  p_fee_account_id uuid,
  p_due_date date,
  p_reason text default null
) returns jsonb
language plpgsql security definer set search_path = public, auth
as $function$
declare
  v_actor uuid := auth.uid();
  v_account public.fee_accounts%rowtype;
  v_installment public.fee_installments%rowtype;
  v_before jsonb;
  v_paid numeric(12,2) := 0;
  v_outstanding numeric(12,2) := 0;
begin
  if v_actor is null or not public.is_admin_or_owner() then
    raise exception 'Only an authenticated owner/admin may edit instalment due dates' using errcode = '42501';
  end if;
  if p_fee_account_id is null or p_due_date is null then
    raise exception 'Fee account and due date are required' using errcode = '22023';
  end if;
  select * into v_account from public.fee_accounts where id = p_fee_account_id for update;
  if not found then raise exception 'Fee account not found' using errcode = 'P0002'; end if;
  select coalesce(sum(amount),0) + coalesce(v_account.opening_collected,0)
    into v_paid from public.fee_payments where fee_account_id = p_fee_account_id;
  v_outstanding := greatest(0, coalesce(v_account.net_fee,0) - v_paid);
  if v_outstanding <= 0 then raise exception 'No outstanding fee remains to schedule' using errcode = '22023'; end if;

  select * into v_installment
  from public.fee_installments
  where fee_account_id = p_fee_account_id and paid_amount < amount
  order by due_date, created_at, id limit 1 for update;

  if found then
    v_before := to_jsonb(v_installment);
    update public.fee_installments set due_date = p_due_date, updated_at = now()
    where id = v_installment.id returning * into v_installment;
    insert into public.finance_audit_log(actor_user_id, action, entity_type, entity_id, before_data, after_data, reason)
    values (v_actor, 'edit_fee_instalment_due_date', 'fee_installments', v_installment.id, v_before, to_jsonb(v_installment),
      coalesce(nullif(btrim(p_reason),''), 'Updated next unpaid instalment due date'));
  else
    insert into public.fee_installments(fee_account_id, due_date, amount, paid_amount, status)
    values (p_fee_account_id, p_due_date, v_outstanding, 0, 'pending')
    returning * into v_installment;
    insert into public.finance_audit_log(actor_user_id, action, entity_type, entity_id, before_data, after_data, reason)
    values (v_actor, 'create_fee_instalment_due_date', 'fee_installments', v_installment.id, null, to_jsonb(v_installment),
      coalesce(nullif(btrim(p_reason),''), 'Created a single due date for the outstanding fee balance'));
  end if;
  return jsonb_build_object('success', true, 'fee_account_id', p_fee_account_id, 'installment_id', v_installment.id,
    'due_date', v_installment.due_date, 'outstanding', v_outstanding);
end;
$function$;
revoke all on function public.update_student_next_due_date(uuid,date,text) from public, anon;
grant execute on function public.update_student_next_due_date(uuid,date,text) to authenticated;
